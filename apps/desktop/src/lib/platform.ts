/**
 * Whether the app runs on macOS, where the window's title bar is hidden and
 * its controls float over the page (`titleBarStyle: "Overlay"`). Windows and
 * Linux keep their own title bar. Rust sets `__REPLAY_OS__` before the page
 * loads (`src-tauri/src/lib.rs`).
 */
export const IS_MACOS = window.__REPLAY_OS__ === "macos";
