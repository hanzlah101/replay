//! Records a meeting on this computer and uploads it.
//!
//! The platform's capture (`capture`) delivers the microphone ("Me") and the
//! system audio ("Them", whatever the meeting app plays) as two streams.
//! Each goes to its own WAV, aligned on the stream's timestamps with silence
//! filling any gap. When the recording stops, the two are mixed into one
//! track and encoded to AAC in an M4A, and the mix's loudness is saved beside
//! it as the recording's waveform. Both stay on disk until the server has the
//! recording, so a failed upload can be retried.

use std::fs::{self, File};
use std::io::BufWriter;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

use fdk_aac::enc::{AudioObjectType, BitRate, ChannelMode, Encoder, EncoderParams, Transport};
use hound::{SampleFormat, WavReader, WavSpec, WavWriter};
use mp4::{
    AacConfig, ChannelConfig, MediaConfig, Mp4Config, Mp4Sample, Mp4Writer, SampleFreqIndex,
    TrackConfig, TrackType,
};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_http::reqwest;

use capture::Capture;

// ScreenCaptureKit on macOS; cpal (WASAPI loopback, PulseAudio monitors)
// on Windows and Linux.
#[cfg(target_os = "macos")]
#[path = "recorder/macos.rs"]
mod capture;
#[cfg(not(target_os = "macos"))]
#[path = "recorder/cpal.rs"]
mod capture;

/// The mixed track's rate. Tracks recorded at another rate are resampled.
const SAMPLE_RATE: u32 = 48_000;
/// A jump in timestamps longer than this is a gap to fill with silence.
const GAP_SECONDS: f64 = 0.05;
/// Speech stays clear at this AAC bitrate: about 14 MB an hour, mono.
const AAC_BITRATE: u32 = 32_000;
/// Samples in one AAC frame.
const AAC_FRAME: usize = 1024;
/// Silent frames that push the encoder's last real frames out at the end.
const AAC_FLUSH_FRAMES: usize = 3;

const ME_FILE: &str = "me.wav";
const THEM_FILE: &str = "them.wav";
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

/// The two tracks, microphone first.
type Tracks = [Arc<Mutex<Track>>; 2];

struct Active {
    meeting_id: String,
    dir: PathBuf,
    capture: Capture,
    tracks: Tracks,
}

/// The recording in progress, if any. One at a time.
#[derive(Default)]
pub struct Recorder(Mutex<Option<Active>>);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub enum RecordingState {
    /// This computer is recording the meeting.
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

/// Linear interpolation from one rate to `SAMPLE_RATE`: plenty for speech.
struct Resample<I> {
    input: I,
    /// Input frames per output frame.
    step: f64,
    /// Where the next output frame falls between `current` and `next`.
    position: f64,
    current: f32,
    next: Option<f32>,
}

impl<I: Iterator<Item = f32>> Resample<I> {
    fn new(mut input: I, rate: u32) -> Option<Self> {
        let current = input.next()?;
        let next = input.next();
        Some(Self {
            input,
            step: f64::from(rate) / f64::from(SAMPLE_RATE),
            position: 0.0,
            current,
            next,
        })
    }
}

impl<I: Iterator<Item = f32>> Iterator for Resample<I> {
    type Item = f32;

    fn next(&mut self) -> Option<f32> {
        while self.position >= 1.0 {
            self.current = self.next?;
            self.next = self.input.next();
            self.position -= 1.0;
        }
        let next = self.next.unwrap_or(self.current);
        let sample = self.current + (next - self.current) * self.position as f32;
        self.position += self.step;
        Some(sample)
    }
}

/// A track's samples at `SAMPLE_RATE`. A track that never got audio is empty.
fn samples_of(path: &Path) -> Result<Box<dyn Iterator<Item = f32>>, String> {
    if !path.exists() {
        return Ok(Box::new(std::iter::empty()));
    }
    let reader = WavReader::open(path).map_err(|e| format!("Couldn't read the recording: {e}"))?;
    let rate = reader.spec().sample_rate;
    let samples = reader.into_samples::<f32>().map_while(Result::ok);
    if rate == SAMPLE_RATE {
        return Ok(Box::new(samples));
    }
    Ok(match Resample::new(samples, rate) {
        Some(resampled) => Box::new(resampled),
        None => Box::new(std::iter::empty()),
    })
}

/// Mono AAC-LC in an M4A, encoded as the mix is made.
struct AacWriter {
    encoder: Encoder,
    mp4: Mp4Writer<BufWriter<File>>,
    /// Samples waiting for a full frame.
    pending: Vec<i16>,
    packet: Vec<u8>,
    /// Frames written to the file so far.
    written: u64,
}

impl AacWriter {
    fn create(path: &Path) -> Result<Self, String> {
        let fail = |e: &dyn std::fmt::Display| format!("Couldn't encode the recording: {e}");
        let encoder = Encoder::new(EncoderParams {
            bit_rate: BitRate::Cbr(AAC_BITRATE),
            sample_rate: SAMPLE_RATE,
            transport: Transport::Raw,
            channels: ChannelMode::Mono,
            audio_object_type: AudioObjectType::Mpeg4LowComplexity,
        })
        .map_err(|e| fail(&e))?;
        let file = File::create(path).map_err(|e| fail(&e))?;
        let brand = |code: &str| code.parse().expect("a four-character code");
        let mut mp4 = Mp4Writer::write_start(
            BufWriter::new(file),
            &Mp4Config {
                major_brand: brand("M4A "),
                minor_version: 512,
                compatible_brands: vec![brand("M4A "), brand("isom"), brand("mp42")],
                timescale: 1000,
            },
        )
        .map_err(|e| fail(&e))?;
        mp4.add_track(&TrackConfig {
            track_type: TrackType::Audio,
            timescale: SAMPLE_RATE,
            language: "und".into(),
            media_conf: MediaConfig::AacConfig(AacConfig {
                bitrate: AAC_BITRATE,
                profile: mp4::AudioObjectType::AacLowComplexity,
                freq_index: SampleFreqIndex::Freq48000,
                chan_conf: ChannelConfig::Mono,
            }),
        })
        .map_err(|e| fail(&e))?;
        Ok(Self {
            encoder,
            mp4,
            pending: Vec::with_capacity(AAC_FRAME),
            // A mono AAC frame is at most 768 bytes.
            packet: vec![0; 2048],
            written: 0,
        })
    }

    fn push(&mut self, sample: f32) -> Result<(), String> {
        self.pending
            .push((sample.clamp(-1.0, 1.0) * f32::from(i16::MAX)) as i16);
        if self.pending.len() == AAC_FRAME {
            self.encode()?;
        }
        Ok(())
    }

    fn encode(&mut self) -> Result<(), String> {
        let fail = |e: &dyn std::fmt::Display| format!("Couldn't encode the recording: {e}");
        let info = self
            .encoder
            .encode(&self.pending, &mut self.packet)
            .map_err(|e| fail(&e))?;
        if info.input_consumed != self.pending.len() {
            return Err(fail(&"the encoder skipped audio"));
        }
        self.pending.clear();
        if info.output_size > 0 {
            self.mp4
                .write_sample(
                    1,
                    &Mp4Sample {
                        start_time: self.written,
                        duration: AAC_FRAME as u32,
                        rendering_offset: 0,
                        is_sync: true,
                        bytes: bytes::Bytes::copy_from_slice(&self.packet[..info.output_size]),
                    },
                )
                .map_err(|e| fail(&e))?;
            self.written += AAC_FRAME as u64;
        }
        Ok(())
    }

    fn finish(mut self) -> Result<(), String> {
        // The encoder holds back a little audio: silence pushes it out.
        for _ in 0..AAC_FLUSH_FRAMES * AAC_FRAME {
            self.push(0.0)?;
        }
        if !self.pending.is_empty() {
            self.encode()?;
        }
        self.mp4
            .write_end()
            .map_err(|e| format!("Couldn't encode the recording: {e}"))
    }
}

/// Mixes both tracks into one, encodes it to `AUDIO_FILE` and saves its
/// waveform to `WAVEFORM_FILE`. Nothing is left at `AUDIO_FILE` if it fails,
/// so a saved recording is always a whole one.
fn mix_and_encode(dir: &Path) -> Result<(), String> {
    let audio = dir.join(AUDIO_FILE);
    let waveform = mix(dir, &audio).inspect_err(|_| {
        let _ = fs::remove_file(&audio);
    })?;
    // The waveform is a nicety: a recording without one still uploads.
    if let Ok(json) = serde_json::to_vec(&waveform) {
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

fn mix(dir: &Path, audio: &Path) -> Result<Waveform, String> {
    let mut writer = AacWriter::create(audio)?;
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
        writer.push(sample)?;
        meter.push(sample);
        frames += 1;
    }
    if frames == 0 {
        return Err("Nothing was recorded.".into());
    }
    writer.finish()?;
    Ok(meter.finish(frames))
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
    let tracks: Tracks =
        [ME_FILE, THEM_FILE].map(|file| Arc::new(Mutex::new(Track::new(dir.join(file)))));
    let [me, them] = tracks.clone();
    let capture = tauri::async_runtime::spawn_blocking(move || Capture::start(me, them))
        .await
        .map_err(|e| e.to_string())??;

    let mut active = state.0.lock().map_err(|e| e.to_string())?;
    if active.is_some() {
        capture.stop();
        return Err("Another meeting is already recording.".into());
    }
    *active = Some(Active {
        meeting_id,
        dir,
        capture,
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
                return Err("This meeting isn't recording on this computer.".into());
            }
        }
    };
    active.capture.stop();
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
        .map_err(|_| "There's no saved recording of this meeting on this computer.".to_string())?;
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
    fn resamples_to_the_mix_rate() {
        // Half the rate: every input frame, then the midpoint to the next.
        let out: Vec<f32> = Resample::new([0.0, 1.0, 0.0].into_iter(), SAMPLE_RATE / 2)
            .unwrap()
            .collect();
        assert_eq!(out, [0.0, 0.5, 1.0, 0.5, 0.0, 0.0]);
        // Twice the rate: every other frame.
        let out: Vec<f32> = Resample::new([0.0, 1.0, 2.0, 3.0, 4.0].into_iter(), SAMPLE_RATE * 2)
            .unwrap()
            .collect();
        assert_eq!(out, [0.0, 2.0, 4.0]);
        assert!(Resample::new(std::iter::empty(), 44_100).is_none());
    }

    #[test]
    fn encodes_aac_in_m4a() {
        let path = std::env::temp_dir().join("replay-encode-test.m4a");
        let mut writer = AacWriter::create(&path).unwrap();
        // Two seconds of a 440 Hz tone.
        for frame in 0..SAMPLE_RATE * 2 {
            let phase = frame as f32 * 440.0 * std::f32::consts::TAU / SAMPLE_RATE as f32;
            writer.push(phase.sin() * 0.3).unwrap();
        }
        writer.finish().unwrap();

        let file = File::open(&path).unwrap();
        let size = file.metadata().unwrap().len();
        let reader = mp4::Mp4Reader::read_header(std::io::BufReader::new(file), size).unwrap();
        let track = reader.tracks().get(&1).unwrap();
        assert_eq!(track.media_type().unwrap(), mp4::MediaType::AAC);
        assert_eq!(
            track.sample_freq_index().unwrap(),
            SampleFreqIndex::Freq48000
        );
        // The whole tone, plus the encoder's delay.
        let seconds = track.duration().as_secs_f64();
        assert!((2.0..2.1).contains(&seconds), "{seconds} s");
        // About 32 kbps.
        assert!((6_000..10_000).contains(&size), "{size} bytes");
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
