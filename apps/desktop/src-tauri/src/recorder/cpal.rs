//! Windows and Linux: the microphone ("Me") and whatever the computer plays
//! ("Them") through cpal. Windows records the default speakers or headphones
//! with WASAPI loopback. Linux records the default output's monitor in
//! PulseAudio, or in PipeWire's PulseAudio server, which modern desktops run.
//!
//! Neither stamps its buffers with a clock both streams share, so each buffer
//! is placed by when it arrived. Windows sends nothing while nothing plays;
//! the track fills that gap with silence when sound returns.

use std::sync::{Arc, Mutex, mpsc};
use std::thread::{self, JoinHandle};
use std::time::Instant;

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{Device, FromSample, Host, SampleFormat, SizedSample, Stream, SupportedStreamConfig};

use super::Track;

/// The running capture. cpal's streams can't move between threads on every
/// host, so one thread opens them and holds them until `stop`.
pub struct Capture {
    stop: mpsc::Sender<()>,
    thread: JoinHandle<()>,
}

impl Capture {
    pub fn start(me: Arc<Mutex<Track>>, them: Arc<Mutex<Track>>) -> Result<Self, String> {
        let (opened, is_open) = mpsc::channel();
        let (stop, stopped) = mpsc::channel::<()>();
        let thread = thread::spawn(move || match open(me, them) {
            Ok(streams) => {
                let _ = opened.send(Ok(()));
                // Until `stop` sends, or drops the sender.
                let _ = stopped.recv();
                drop(streams);
            }
            Err(error) => {
                let _ = opened.send(Err(error));
            }
        });
        is_open
            .recv()
            .map_err(|_| "Recording stopped before it started.".to_string())??;
        Ok(Self { stop, thread })
    }

    pub fn stop(self) {
        let _ = self.stop.send(());
        let _ = self.thread.join();
    }
}

fn open(me: Arc<Mutex<Track>>, them: Arc<Mutex<Track>>) -> Result<[Stream; 2], String> {
    let (host, sound, sound_config) = system_audio()?;
    let microphone = host
        .default_input_device()
        .ok_or("No microphone found. Connect one and try again.")?;
    let microphone_config = microphone
        .default_input_config()
        .map_err(|e| format!("Couldn't read the microphone's settings: {e}"))?;
    let origin = Instant::now();
    let streams = [
        record(&microphone, microphone_config, me, origin)?,
        record(&sound, sound_config, them, origin)?,
    ];
    for stream in &streams {
        stream
            .play()
            .map_err(|e| format!("Couldn't start recording: {e}"))?;
    }
    Ok(streams)
}

/// The default speakers or headphones, recorded through WASAPI loopback:
/// cpal turns it on for an output device opened for input.
#[cfg(target_os = "windows")]
fn system_audio() -> Result<(Host, Device, SupportedStreamConfig), String> {
    let host = cpal::default_host();
    let speakers = host
        .default_output_device()
        .ok_or("No speakers or headphones to record the meeting from.")?;
    let config = speakers
        .default_output_config()
        .map_err(|e| format!("Couldn't read the speakers' settings: {e}"))?;
    Ok((host, speakers, config))
}

/// The monitor of the default output: what it plays, as a source to record.
#[cfg(not(target_os = "windows"))]
fn system_audio() -> Result<(Host, Device, SupportedStreamConfig), String> {
    let host = cpal::host_from_id(cpal::HostId::PulseAudio).map_err(|e| {
        format!("Couldn't reach PulseAudio or PipeWire, which record the meeting's sound: {e}")
    })?;
    let output = host
        .default_output_device()
        .ok_or("No speakers or headphones to record the meeting from.")?;
    let output_id = output
        .id()
        .map_err(|e| format!("Couldn't read the sound output: {e}"))?;
    // PulseAudio and PipeWire name an output's monitor after the output.
    let monitor_id = format!("{}.monitor", output_id.id());
    let monitor = host
        .input_devices()
        .map_err(|e| format!("Couldn't list the sound devices: {e}"))?
        .find(|device| device.id().is_ok_and(|id| id.id() == monitor_id))
        .ok_or("Couldn't find the sound output's monitor to record.")?;
    let config = monitor
        .default_input_config()
        .map_err(|e| format!("Couldn't read the sound output's settings: {e}"))?;
    Ok((host, monitor, config))
}

fn record(
    device: &Device,
    config: SupportedStreamConfig,
    track: Arc<Mutex<Track>>,
    origin: Instant,
) -> Result<Stream, String> {
    match config.sample_format() {
        SampleFormat::F32 => build::<f32>(device, config, track, origin),
        SampleFormat::I16 => build::<i16>(device, config, track, origin),
        SampleFormat::I32 => build::<i32>(device, config, track, origin),
        other => Err(format!("Can't record audio in the {other} format.")),
    }
}

fn build<T>(
    device: &Device,
    config: SupportedStreamConfig,
    track: Arc<Mutex<Track>>,
    origin: Instant,
) -> Result<Stream, String>
where
    T: SizedSample,
    f32: FromSample<T>,
{
    let channels = usize::from(config.channels().max(1));
    let rate = config.sample_rate();
    device
        .build_input_stream::<T, _, _>(
            config.config(),
            move |data: &[T], _| {
                let mono: Vec<f32> = data
                    .chunks_exact(channels)
                    .map(|frame| {
                        frame
                            .iter()
                            .map(|&sample| sample.to_sample::<f32>())
                            .sum::<f32>()
                            / channels as f32
                    })
                    .collect();
                // The buffer's first frame was captured about its length ago.
                let offset = origin.elapsed().as_secs_f64() - mono.len() as f64 / f64::from(rate);
                let mut track = track.lock().unwrap_or_else(|e| e.into_inner());
                if let Err(error) = track.write(&mono, rate, offset) {
                    eprintln!("Writing {} failed: {error}", track.path.display());
                }
            },
            |error| eprintln!("Recording error: {error}"),
            None,
        )
        .map_err(|e| format!("Couldn't open {}: {e}", describe(device)))
}

fn describe(device: &Device) -> String {
    device
        .description()
        .map_or_else(|_| "the audio device".to_string(), |d| d.name().to_string())
}
