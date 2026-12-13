interface ImportMetaEnv {
  /** Origin of the web app that serves the API. Defaults to the local dev server. */
  readonly VITE_API_URL?: string;
}

interface Window {
  /** `std::env::consts::OS` ("macos", "windows", "linux"), set by Rust before the page loads. */
  readonly __REPLAY_OS__?: string;
}
