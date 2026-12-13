//! macOS: ScreenCaptureKit (macOS 15+) delivers the microphone ("Me") and the
//! system audio ("Them", whatever the meeting app plays, excluding Replay's
//! own sound) as two outputs of one stream, each stamped with its time.

use std::sync::{Arc, Mutex};

use screencapturekit::cm::AudioBufferList;
use screencapturekit::prelude::*;

use super::{SAMPLE_RATE, Track};

/// Feeds one ScreenCaptureKit output into its track.
struct TrackOutput {
    track: Arc<Mutex<Track>>,
    /// The first timestamp of either output: time zero for both tracks.
    origin: Arc<Mutex<Option<f64>>>,
}

impl SCStreamOutputTrait for TrackOutput {
    fn did_output_sample_buffer(&self, sample: CMSampleBuffer, _: SCStreamOutputType) {
        let Some(format) = sample.format_description() else {
            return;
        };
        let (Some(rate), Some(channels)) =
            (format.audio_sample_rate(), format.audio_channel_count())
        else {
            return;
        };
        if !format.audio_is_float() || channels == 0 {
            return;
        }
        let Some(start) = sample.presentation_timestamp().as_seconds() else {
            return;
        };
        let Ok(buffers) = sample.audio_buffer_list() else {
            return;
        };
        let mono = downmix(&buffers, channels as usize);
        let offset = {
            let mut origin = self.origin.lock().unwrap_or_else(|e| e.into_inner());
            start - *origin.get_or_insert(start)
        };
        let mut track = self.track.lock().unwrap_or_else(|e| e.into_inner());
        if let Err(error) = track.write(&mono, rate as u32, offset) {
            eprintln!("Writing {} failed: {error}", track.path.display());
        }
    }
}

/// Averages the channels of 32-bit float audio, interleaved in one buffer or
/// one buffer per channel.
fn downmix(buffers: &AudioBufferList, channels: usize) -> Vec<f32> {
    let read = |index: usize| -> Vec<f32> {
        buffers.get(index).map_or_else(Vec::new, |buffer| {
            buffer
                .data()
                .as_chunks::<4>()
                .0
                .iter()
                .map(|bytes| f32::from_ne_bytes(*bytes))
                .collect()
        })
    };
    if buffers.num_buffers() == 1 {
        return read(0)
            .chunks_exact(channels)
            .map(|frame| frame.iter().sum::<f32>() / channels as f32)
            .collect();
    }
    let planes: Vec<Vec<f32>> = (0..buffers.num_buffers()).map(read).collect();
    let frames = planes.iter().map(Vec::len).min().unwrap_or(0);
    (0..frames)
        .map(|i| planes.iter().map(|plane| plane[i]).sum::<f32>() / planes.len() as f32)
        .collect()
}

/// The running capture. Recording stops when it's stopped or dropped.
pub struct Capture(SCStream);

impl Capture {
    pub fn start(me: Arc<Mutex<Track>>, them: Arc<Mutex<Track>>) -> Result<Self, String> {
        let content = SCShareableContent::get()
            .map_err(|e| format!("Couldn't reach screen and system audio recording: {e}"))?;
        let display = content
            .displays()
            .into_iter()
            .next()
            .ok_or("No display to capture audio from.")?;
        let filter = SCContentFilter::create()
            .with_display(&display)
            .with_excluding_windows(&[])
            .build()
            .map_err(|e| format!("Couldn't set up audio capture: {e}"))?;
        // Audio only: the smallest frames, as rarely as possible.
        let config = SCStreamConfiguration::new()
            .with_width(2)
            .with_height(2)
            .with_minimum_frame_interval(&CMTime::new(1, 1))
            .with_captures_audio(true)
            .with_excludes_current_process_audio(true)
            .with_sample_rate(SAMPLE_RATE as i32)
            .with_channel_count(1)
            .with_captures_microphone(true)
            .map_err(|e| format!("Couldn't record the microphone: {e}"))?;

        let origin = Arc::new(Mutex::new(None));
        let mut stream = SCStream::new(&filter, &config)
            .map_err(|e| format!("Couldn't set up audio capture: {e}"))?;
        for (track, kind) in [
            (them, SCStreamOutputType::Audio),
            (me, SCStreamOutputType::Microphone),
        ] {
            let output = TrackOutput {
                track,
                origin: Arc::clone(&origin),
            };
            stream
                .add_output_handler(output, kind)
                .map_err(|e| format!("Couldn't set up audio capture: {e}"))?;
        }
        stream
            .start_capture()
            .map_err(|e| format!("Couldn't start recording: {e}"))?;
        Ok(Self(stream))
    }

    pub fn stop(self) {
        let _ = self.0.stop_capture();
    }
}
