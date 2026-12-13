import { Channel, invoke } from "@tauri-apps/api/core";

/** Mirrors `DownloadProgress` in `src-tauri/src/speech_model.rs`. */
interface DownloadProgress {
  downloadedBytes: number;
  totalBytes: number;
}

/**
 * The Whisper model on this computer. One download app-wide: everything reads this
 * store, so a page that remounts picks up the download already running.
 */
export type SpeechModel =
  | { status: "checking" }
  | { status: "missing"; totalBytes: number }
  | ({ status: "downloading" } & DownloadProgress)
  | { status: "ready" }
  | { status: "failed"; error: string };

let model: SpeechModel = { status: "checking" };
let download: Promise<void> | undefined;
const listeners = new Set<() => void>();

const setModel = (next: SpeechModel) => {
  model = next;
  for (const listener of listeners) {
    listener();
  }
};

export const subscribeSpeechModel = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getSpeechModel = () => model;

/** Asks Rust whether the verified model is on disk. */
export const isSpeechModelReady = async () => {
  const { ready, totalBytes } = await invoke<{
    ready: boolean;
    totalBytes: number;
  }>("speech_model_status");
  if (download === undefined) {
    setModel(ready ? { status: "ready" } : { status: "missing", totalBytes });
  }
  return ready;
};

const runDownload = async () => {
  const onProgress = new Channel<DownloadProgress>((progress) => {
    setModel({ status: "downloading", ...progress });
  });
  try {
    await invoke("download_speech_model", { onProgress });
    setModel({ status: "ready" });
  } catch (error) {
    // Rust rejects with a message written for the user.
    setModel({
      error:
        typeof error === "string"
          ? error
          : "Couldn't download the speech model. Try again.",
      status: "failed",
    });
  }
};

/**
 * Starts the download, or does nothing if one is running. Resumes a partial
 * download; failures land in the store as `failed`.
 */
export const downloadSpeechModel = async () => {
  if (download === undefined) {
    download = runDownload();
    await download;
    download = undefined;
  } else {
    await download;
  }
};
