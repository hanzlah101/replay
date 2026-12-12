//! Records a meeting on this Mac and uploads it.
//!
//! ScreenCaptureKit (macOS 15+) delivers the microphone ("Me") and the
//! system audio ("Them", whatever the meeting app plays) as two streams.
//! Each goes to its own WAV, aligned on the stream's timestamps with silence
//! filling any gap. When the recording stops, the two are mixed into one
//! track and encoded to AAC (M4A) with macOS's `afconvert`, and the mix's
//! loudness is saved beside it as the recording's waveform. Both stay on disk
//! until the server has the recording, so a failed upload can be retried.

use std::fs::{self, File};
use std::io::BufWriter;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Arc, Mutex};

use hound::{SampleFormat, WavReader, WavSpec, WavWriter};
use screencapturekit::cm::AudioBufferList;
use screencapturekit::prelude::*;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_http::reqwest;

/// ScreenCaptureKit's system audio rate, and the mixed track's.
const SAMPLE_RATE: u32 = 48_000;
/// A jump in timestamps longer than this is a gap to fill with silence.
const GAP_SECONDS: f64 = 0.05;
/// Speech stays clear at this AAC bitrate: about 14 MB an hour, mono.
const AAC_BITRATE: &str = "32000";

const ME_FILE: &str = "me.wav";
const THEM_FILE: &str = "them.wav";
const MIXED_FILE: &str = "mixed.wav";
const AUDIO_FILE: &str = "audio.m4a";
const WAVEFORM_FILE: &str = "waveform.json";

/// The most loudness values a waveform holds, however long the recording.
const WAVEFORM_PEAKS: usize = 1000;
/// Loudness is first measured over stretches this long: 10 ms.
const PEAK_WINDOW: usize = SAMPLE_RATE as usize / 100;
/// A whisper (-40 dBFS). A recording quieter than this is drawn as quiet,
/// not stretched to full height.
const QUIET_PEAK: f32 = 0.01;

/// A recording's outline, for drawing its waveform without decoding the
/// audio: its length, and how loud it gets as evenly spaced values from 0 to
/// 1 (loud speech).
#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Waveform {
    duration_seconds: f64,
    peaks: Vec<f32>,
}

/// Measures the mixed track's loudness as it's written.
#[derive(Default)]
struct PeakMeter {
    /// The loudest sample of each finished window.
    windows: Vec<f32>,
    /// The loudest sample of the window being filled.
    loudest: f32,
    /// How many frames of that window have arrived.
    filled: usize,
}

impl PeakMeter {
    fn push(&mut self, sample: f32) {
        self.loudest = self.loudest.max(sample.abs());
        self.filled += 1;
        if self.filled == PEAK_WINDOW {
            self.windows.push(self.loudest);
            self.loudest = 0.0;
            self.filled = 0;
        }
    }

    /// The outline of a recording that is `frames` long.
    fn finish(mut self, frames: u64) -> Waveform {
        if self.filled > 0 {
            self.windows.push(self.loudest);
        }
        let windows = self.windows.len();
        let count = windows.min(WAVEFORM_PEAKS);
        // Each value is the loudest window of its stretch, so a short loud
        // moment still shows in a long recording.
        let pooled: Vec<f32> = (0..count)
            .map(|i| {
                self.windows[i * windows / count..(i + 1) * windows / count]
                    .iter()
                    .copied()
                    .fold(0.0, f32::max)
            })
            .collect();
        // Measured against loud speech (the 95th percentile), not the single
        // loudest moment: one cough or clipped burst would flatten the rest.
        let mut sorted = pooled.clone();
        sorted.sort_by(f32::total_cmp);
        let reference = sorted
            .get(sorted.len() * 95 / 100)
            .map_or(QUIET_PEAK, |loud| loud.max(QUIET_PEAK));
        // The square root is closer to how loud it sounds, so quiet speech
        // doesn't vanish next to loud speech.
        let peaks = pooled
            .into_iter()
            .map(|peak| ((peak / reference).min(1.0).sqrt() * 1000.0).round() / 1000.0)
            .collect();
        Waveform {
            duration_seconds: frames as f64 / f64::from(SAMPLE_RATE),
            peaks,
        }
    }
}

/// One stream's WAV, written as its buffers arrive.
struct Track {
    path: PathBuf,
    writer: Option<WavWriter<BufWriter<File>>>,
    sample_rate: u32,
    /// Frames written so far, silence included.
    frames: u64,
}

impl Track {
    fn new(path: PathBuf) -> Self {
        Self {
            path,
            writer: None,
            sample_rate: 0,
            frames: 0,
        }
    }

    /// Writes `samples` (mono) so they start `offset` seconds into the recording.
    fn write(&mut self, samples: &[f32], sample_rate: u32, offset: f64) -> hound::Result<()> {
        let writer = match &mut self.writer {
            Some(writer) => writer,
            None => {
                let spec = WavSpec {
                    channels: 1,
                    sample_rate,
                    bits_per_sample: 32,
                    sample_format: SampleFormat::Float,
                };
                self.sample_rate = sample_rate;
                self.writer.insert(WavWriter::create(&self.path, spec)?)
            }
        };
        let rate = f64::from(self.sample_rate);
        let due = (offset.max(0.0) * rate).round() as u64;
        if due > self.frames + (GAP_SECONDS * rate) as u64 {
            for _ in self.frames..due {
                writer.write_sample(0.0_f32)?;
            }
            self.frames = due;
        }
        for &sample in samples {
            writer.write_sample(sample)?;
        }
        self.frames += samples.len() as u64;
        Ok(())
    }

    fn finish(&mut self) -> hound::Result<()> {
        self.writer.take().map_or(Ok(()), WavWriter::finalize)
    }
}

/// Feeds one ScreenCaptureKit stream into its track.
struct TrackOutput {
    track: Arc<Mutex<Track>>,
    /// The first timestamp of either stream: time zero for both tracks.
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

/// The two tracks, microphone first.
type Tracks = [Arc<Mutex<Track>>; 2];

struct Active {
    meeting_id: String,
    dir: PathBuf,
    stream: SCStream,
    tracks: Tracks,
}

/// The recording in progress, if any. One at a time.
#[derive(Default)]
pub struct Recorder(Mutex<Option<Active>>);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub enum RecordingState {
    /// This Mac is recording the meeting.
    Recording,
    /// A finished recording waits on disk to be uploaded.
    Saved,
    None,
}

/// `<app data>/recordings/<meeting id>`. The ID must be a UUID, so it can't
/// point anywhere else.
fn recording_dir(app: &AppHandle, meeting_id: &str) -> Result<PathBuf, String> {
    let is_uuid = meeting_id.len() == 36
        && meeting_id
            .chars()
            .all(|c| c.is_ascii_hexdigit() || c == '-');
    if !is_uuid {
        return Err("That isn't a meeting ID.".into());
    }
    let data = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Couldn't find the app's data folder: {e}"))?;
    Ok(data.join("recordings").join(meeting_id))
}

fn start_stream(dir: &Path) -> Result<(SCStream, Tracks), String> {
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

    let me = Arc::new(Mutex::new(Track::new(dir.join(ME_FILE))));
    let them = Arc::new(Mutex::new(Track::new(dir.join(THEM_FILE))));
    let origin = Arc::new(Mutex::new(None));
    let mut stream = SCStream::new(&filter, &config)
        .map_err(|e| format!("Couldn't set up audio capture: {e}"))?;
    for (track, kind) in [
        (&them, SCStreamOutputType::Audio),
        (&me, SCStreamOutputType::Microphone),
    ] {
        let output = TrackOutput {
            track: Arc::clone(track),
            origin: Arc::clone(&origin),
        };
        stream
            .add_output_handler(output, kind)
            .map_err(|e| format!("Couldn't set up audio capture: {e}"))?;
    }
    stream
        .start_capture()
        .map_err(|e| format!("Couldn't start recording: {e}"))?;
    Ok((stream, [me, them]))
}

fn afconvert(args: &[&str], input: &Path, output: &Path) -> Result<(), String> {
    let status = Command::new("/usr/bin/afconvert")
        .args(args)
        .arg(input)
        .arg(output)
        .status()
        .map_err(|e| format!("Couldn't run afconvert: {e}"))?;
    if status.success() {
        Ok(())
    } else {
        Err(format!("afconvert failed on {}.", input.display()))
    }
}

/// A track's samples at `SAMPLE_RATE`, resampled by afconvert if needed.
/// A track that never got audio is empty.
fn samples_of(path: &Path) -> Result<Box<dyn Iterator<Item = f32>>, String> {
    if !path.exists() {
        return Ok(Box::new(std::iter::empty()));
    }
    let open = |path: &Path| {
        WavReader::open(path).map_err(|e| format!("Couldn't read the recording: {e}"))
    };
    let mut reader = open(path)?;
    if reader.spec().sample_rate != SAMPLE_RATE {
        let resampled = path.with_extension("48k.wav");
        afconvert(&["-f", "WAVE", "-d", "LEF32@48000"], path, &resampled)?;
        reader = open(&resampled)?;
    }
    Ok(Box::new(reader.into_samples::<f32>().map_while(Result::ok)))
}

/// Mixes both tracks into one, encodes it to `AUDIO_FILE` and saves its
/// waveform to `WAVEFORM_FILE`.
fn mix_and_encode(dir: &Path) -> Result<(), String> {
    let mixed = dir.join(MIXED_FILE);
    let spec = WavSpec {
        channels: 1,
        sample_rate: SAMPLE_RATE,
        bits_per_sample: 32,
        sample_format: SampleFormat::Float,
    };
    let mut writer =
        WavWriter::create(&mixed, spec).map_err(|e| format!("Couldn't mix the recording: {e}"))?;
    let mut me = samples_of(&dir.join(ME_FILE))?;
    let mut them = samples_of(&dir.join(THEM_FILE))?;
    let mut frames = 0_u64;
    let mut meter = PeakMeter::default();
    loop {
        let (a, b) = (me.next(), them.next());
        if a.is_none() && b.is_none() {
            break;
        }
        let sample = (a.unwrap_or(0.0) + b.unwrap_or(0.0)).clamp(-1.0, 1.0);
        writer
            .write_sample(sample)
            .map_err(|e| format!("Couldn't mix the recording: {e}"))?;
        meter.push(sample);
        frames += 1;
    }
    writer
        .finalize()
        .map_err(|e| format!("Couldn't mix the recording: {e}"))?;
    if frames == 0 {
        return Err("Nothing was recorded.".into());
    }
    afconvert(
        &["-f", "m4af", "-d", "aac", "-b", AAC_BITRATE],
        &mixed,
        &dir.join(AUDIO_FILE),
    )?;
    // The waveform is a nicety: a recording without one still uploads.
    if let Ok(json) = serde_json::to_vec(&meter.finish(frames)) {
        let _ = fs::write(dir.join(WAVEFORM_FILE), json);
    }
    // Keep only the encoded file.
    for entry in fs::read_dir(dir).map_err(|e| e.to_string())?.flatten() {
        if entry.path().extension().is_some_and(|ext| ext == "wav") {
            let _ = fs::remove_file(entry.path());
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn start_recording(
    app: AppHandle,
    state: State<'_, Recorder>,
    meeting_id: String,
) -> Result<(), String> {
    let dir = recording_dir(&app, &meeting_id)?;
    if state.0.lock().map_err(|e| e.to_string())?.is_some() {
        return Err("Another meeting is already recording.".into());
    }
    fs::create_dir_all(&dir).map_err(|e| format!("Couldn't create {}: {e}", dir.display()))?;
    let stream_dir = dir.clone();
    let (stream, tracks) = tauri::async_runtime::spawn_blocking(move || start_stream(&stream_dir))
        .await
        .map_err(|e| e.to_string())??;

    let mut active = state.0.lock().map_err(|e| e.to_string())?;
    if active.is_some() {
        let _ = stream.stop_capture();
        return Err("Another meeting is already recording.".into());
    }
    *active = Some(Active {
        meeting_id,
        dir,
        stream,
        tracks,
    });
    Ok(())
}

/// Stops recording and leaves the encoded file ready to upload.
#[tauri::command]
pub async fn stop_recording(state: State<'_, Recorder>, meeting_id: String) -> Result<(), String> {
    let active = {
        let mut active = state.0.lock().map_err(|e| e.to_string())?;
        match active.take() {
            Some(current) if current.meeting_id == meeting_id => current,
            other => {
                *active = other;
                return Err("This meeting isn't recording on this Mac.".into());
            }
        }
    };
    let _ = active.stream.stop_capture();
    drop(active.stream);
    for track in &active.tracks {
        track
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .finish()
            .map_err(|e| format!("Couldn't save the recording: {e}"))?;
    }
    let dir = active.dir;
    tauri::async_runtime::spawn_blocking(move || mix_and_encode(&dir))
        .await
        .map_err(|e| e.to_string())?
}

/// PUTs the saved recording to a presigned URL and returns its waveform, if
/// one was saved with it. The recording stays on disk until
/// `discard_recording`, so the steps after the upload can be retried too.
#[tauri::command]
pub async fn upload_recording(
    app: AppHandle,
    meeting_id: String,
    url: String,
) -> Result<Option<Waveform>, String> {
    let dir = recording_dir(&app, &meeting_id)?;
    let audio = tokio::fs::read(dir.join(AUDIO_FILE))
        .await
        .map_err(|_| "There's no saved recording of this meeting on this Mac.".to_string())?;
    let response = reqwest::Client::new()
        .put(&url)
        .header(reqwest::header::CONTENT_TYPE, "audio/mp4")
        .body(audio)
        .send()
        .await
        .map_err(|e| format!("Couldn't upload the recording: {e}"))?;
    if !response.status().is_success() {
        return Err(format!(
            "Storage refused the recording ({}).",
            response.status()
        ));
    }
    let waveform = tokio::fs::read(dir.join(WAVEFORM_FILE))
        .await
        .ok()
        .and_then(|json| serde_json::from_slice(&json).ok());
    Ok(waveform)
}

/// Deletes the saved recording, once the server has it.
#[tauri::command]
pub async fn discard_recording(app: AppHandle, meeting_id: String) -> Result<(), String> {
    let dir = recording_dir(&app, &meeting_id)?;
    let _ = tokio::fs::remove_dir_all(&dir).await;
    Ok(())
}

#[tauri::command]
pub fn recording_state(
    app: AppHandle,
    state: State<'_, Recorder>,
    meeting_id: String,
) -> Result<RecordingState, String> {
    let recording = state
        .0
        .lock()
        .map_err(|e| e.to_string())?
        .as_ref()
        .is_some_and(|active| active.meeting_id == meeting_id);
    if recording {
        return Ok(RecordingState::Recording);
    }
    let saved = recording_dir(&app, &meeting_id)?.join(AUDIO_FILE).exists();
    Ok(if saved {
        RecordingState::Saved
    } else {
        RecordingState::None
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fills_gaps_with_silence() {
        let path = std::env::temp_dir().join("replay-track-test.wav");
        let mut track = Track::new(path.clone());
        track.write(&[0.5; 10], 1000, 0.0).unwrap();
        // 20 ms late is within the 50 ms tolerance: no padding.
        track.write(&[0.5; 10], 1000, 0.02).unwrap();
        assert_eq!(track.frames, 20);
        // 100 ms in: padded with silence up to frame 100.
        track.write(&[0.5; 10], 1000, 0.1).unwrap();
        assert_eq!(track.frames, 110);
        track.finish().unwrap();
        let samples: Vec<f32> = WavReader::open(&path)
            .unwrap()
            .into_samples()
            .map(Result::unwrap)
            .collect();
        assert_eq!(samples.len(), 110);
        assert_eq!(samples[50], 0.0);
        let _ = fs::remove_file(path);
    }

    #[test]
    fn outlines_the_loudness() {
        // Two windows: a quiet one, then one whose loudest sample is negative.
        let mut meter = PeakMeter::default();
        for _ in 0..PEAK_WINDOW {
            meter.push(0.1);
        }
        meter.push(-0.4);
        let waveform = meter.finish(SAMPLE_RATE.into());
        assert_eq!(waveform.duration_seconds, 1.0);
        // The loud window is 1; the quiet one is a quarter of it, drawn at
        // its square root.
        assert_eq!(waveform.peaks, [0.5, 1.0]);

        // A long recording is pooled down, and a brief spike survives.
        let mut meter = PeakMeter::default();
        for frame in 0..PEAK_WINDOW * WAVEFORM_PEAKS * 3 {
            meter.push(if frame == 7 { 0.5 } else { 0.0 });
        }
        let waveform = meter.finish(0);
        assert_eq!(waveform.peaks.len(), WAVEFORM_PEAKS);
        assert_eq!(waveform.peaks[0], 1.0);
        assert_eq!(waveform.peaks[1], 0.0);

        // One burst doesn't flatten the speech around it.
        let mut meter = PeakMeter::default();
        for window in 0..100 {
            for _ in 0..PEAK_WINDOW {
                meter.push(if window == 50 { 1.0 } else { 0.09 });
            }
        }
        let waveform = meter.finish(0);
        assert_eq!(waveform.peaks[50], 1.0);
        assert_eq!(waveform.peaks[0], 1.0);

        // Silence has an outline of zeros, and noise stays low.
        let mut meter = PeakMeter::default();
        meter.push(0.0);
        assert_eq!(meter.finish(1).peaks, [0.0]);
        let mut meter = PeakMeter::default();
        meter.push(QUIET_PEAK / 4.0);
        assert_eq!(meter.finish(1).peaks, [0.5]);
        assert!(PeakMeter::default().finish(0).peaks.is_empty());
    }
}
