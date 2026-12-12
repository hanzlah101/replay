//! The Whisper speech model that transcribes meetings on this Mac. Never
//! bundled: downloaded once into the app data folder, resumed if interrupted,
//! and used only after its SHA-256 matches. No meeting data is sent anywhere.

use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, PoisonError};

use serde::Serialize;
use sha2::{Digest, Sha256};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_http::reqwest;
use tokio::io::AsyncWriteExt;
use tokio::sync::watch;

// whisper.cpp's large-v3-turbo, 8-bit: close to full accuracy at about half
// the size, and fast enough on Apple Silicon to keep up live. Pinned to a
// repository revision, so the bytes behind the URL (and the hash) never change.
const MODEL_FILE: &str = "ggml-large-v3-turbo-q8_0.bin";
const MODEL_URL: &str = "https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-large-v3-turbo-q8_0.bin";
const MODEL_SHA256: &str = "317eb69c11673c9de1e1f0d459b253999804ec71ac4c23c17ecf5fbe24e259a1";
const MODEL_BYTES: u64 = 874_188_075;

/// Report progress about every 4 MB: smooth enough for a progress bar.
const PROGRESS_STEP_BYTES: u64 = 4 * 1024 * 1024;

/// A download's outcome, once it has one.
type Outcome = Option<Result<(), String>>;

/// One download at a time. It runs on its own task, so it outlives the page
/// that started it; a later caller (say, the page after a reload) joins it
/// and takes over its progress updates.
#[derive(Default)]
pub struct SpeechModel {
    /// The latest caller's progress channel.
    listener: Mutex<Option<Channel<DownloadProgress>>>,
    /// Bytes on disk so far, so a caller that joins sees them at once.
    downloaded: AtomicU64,
    /// Set while a download runs; it resolves with the download's outcome.
    running: Mutex<Option<watch::Receiver<Outcome>>>,
}

impl SpeechModel {
    fn report(&self, downloaded_bytes: u64) {
        self.downloaded.store(downloaded_bytes, Ordering::Relaxed);
        let listener = self.listener.lock().unwrap_or_else(PoisonError::into_inner);
        if let Some(channel) = listener.as_ref() {
            // The page may be gone; the download carries on regardless.
            let _ = channel.send(DownloadProgress {
                downloaded_bytes,
                total_bytes: MODEL_BYTES,
            });
        }
    }
}

fn model_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?
        .join("models")
        .join(MODEL_FILE))
}

/// Only a verified download is renamed to the final path, so a file there with
/// the right size is the checked model.
fn is_ready(path: &Path) -> bool {
    std::fs::metadata(path).is_ok_and(|metadata| metadata.len() == MODEL_BYTES)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelStatus {
    ready: bool,
    total_bytes: u64,
}

#[tauri::command]
pub fn speech_model_status(app: AppHandle) -> Result<ModelStatus, String> {
    Ok(ModelStatus {
        ready: is_ready(&model_path(&app)?),
        total_bytes: MODEL_BYTES,
    })
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgress {
    downloaded_bytes: u64,
    total_bytes: u64,
}

/// Downloads the model, picking up a partial download where it stopped, and
/// resolves when it's ready. A no-op once it's there; joins the download
/// already running instead of starting a second one.
#[tauri::command]
pub async fn download_speech_model(
    app: AppHandle,
    state: State<'_, SpeechModel>,
    on_progress: Channel<DownloadProgress>,
) -> Result<(), String> {
    let path = model_path(&app)?;
    if is_ready(&path) {
        return Ok(());
    }
    *state
        .listener
        .lock()
        .unwrap_or_else(PoisonError::into_inner) = Some(on_progress);

    let mut outcome = {
        let mut running = state.running.lock().unwrap_or_else(PoisonError::into_inner);
        if let Some(outcome) = running.as_ref() {
            state.report(state.downloaded.load(Ordering::Relaxed));
            outcome.clone()
        } else {
            let (done, outcome) = watch::channel(None);
            *running = Some(outcome.clone());
            let app = app.clone();
            tauri::async_runtime::spawn(async move {
                let state = app.state::<SpeechModel>();
                let result = download(&path, &state).await;
                *state.running.lock().unwrap_or_else(PoisonError::into_inner) = None;
                let _ = done.send(Some(result));
            });
            outcome
        }
    };
    let result = outcome
        .wait_for(Option::is_some)
        .await
        .map_err(|_| "The download stopped unexpectedly. Try again.")?
        .clone();
    result.unwrap_or(Ok(()))
}

async fn download(path: &Path, state: &SpeechModel) -> Result<(), String> {
    let report = |downloaded_bytes| state.report(downloaded_bytes);
    let dir = path.parent().ok_or("The models folder has no parent.")?;
    tokio::fs::create_dir_all(dir)
        .await
        .map_err(|error| format!("Couldn't create the models folder: {error}"))?;

    let partial = path.with_extension("bin.part");
    let mut downloaded = tokio::fs::metadata(&partial)
        .await
        .map_or(0, |metadata| metadata.len());
    if downloaded > MODEL_BYTES {
        downloaded = 0;
    }
    report(downloaded);

    if downloaded < MODEL_BYTES {
        let mut request = reqwest::Client::new().get(MODEL_URL);
        if downloaded > 0 {
            request = request.header(reqwest::header::RANGE, format!("bytes={downloaded}-"));
        }
        let mut response = request
            .send()
            .await
            .map_err(|_| "Couldn't reach the download server. Check your connection.")?;
        let status = response.status();
        if !status.is_success() {
            return Err(format!(
                "The download server answered {status}. Try again later."
            ));
        }
        // The server ignored the range and sent the whole file: start over.
        if status != reqwest::StatusCode::PARTIAL_CONTENT {
            downloaded = 0;
        }

        let mut file = tokio::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .append(downloaded > 0)
            .truncate(downloaded == 0)
            .open(&partial)
            .await
            .map_err(|error| format!("Couldn't save the speech model: {error}"))?;
        let mut last_reported = downloaded;
        while let Some(chunk) = response
            .chunk()
            .await
            .map_err(|_| "The download was interrupted. Try again to pick up where it stopped.")?
        {
            file.write_all(&chunk)
                .await
                .map_err(|error| format!("Couldn't save the speech model: {error}"))?;
            downloaded += chunk.len() as u64;
            if downloaded - last_reported >= PROGRESS_STEP_BYTES {
                last_reported = downloaded;
                report(downloaded);
            }
        }
        file.flush()
            .await
            .map_err(|error| format!("Couldn't save the speech model: {error}"))?;
        report(downloaded);
    }

    if sha256_hex(&partial).await? != MODEL_SHA256 {
        let _ = tokio::fs::remove_file(&partial).await;
        return Err("The download was damaged on the way. Try again.".into());
    }
    tokio::fs::rename(&partial, path)
        .await
        .map_err(|error| format!("Couldn't save the speech model: {error}"))
}

async fn sha256_hex(path: &Path) -> Result<String, String> {
    let path = path.to_owned();
    tauri::async_runtime::spawn_blocking(move || {
        let mut file = std::fs::File::open(path).map_err(|error| error.to_string())?;
        let mut hasher = Sha256::new();
        let mut buffer = vec![0; 1024 * 1024];
        loop {
            let read = file.read(&mut buffer).map_err(|error| error.to_string())?;
            if read == 0 {
                break;
            }
            hasher.update(&buffer[..read]);
        }
        Ok(hasher
            .finalize()
            .iter()
            .map(|byte| format!("{byte:02x}"))
            .collect())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn hashes_a_file_as_lowercase_hex() {
        let path = std::env::temp_dir().join("replay-sha256-test.txt");
        std::fs::write(&path, b"abc").unwrap();
        let hash = sha256_hex(&path).await.unwrap();
        std::fs::remove_file(&path).unwrap();
        assert_eq!(
            hash,
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }
}
