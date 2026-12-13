mod oauth;
mod permissions;
mod recorder;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // The webview's OS, for the few places the UI differs (`IS_MACOS` in
        // `src/lib/platform.ts`). Not read from the user agent: WebKitGTK can
        // present itself as Safari on macOS.
        .plugin(
            tauri::plugin::Builder::<_, ()>::new("platform")
                .js_init_script(format!(
                    "window.__REPLAY_OS__ = {:?};",
                    std::env::consts::OS
                ))
                .build(),
        )
        // Clerk's requests go through Rust: webview cookies don't work on the
        // tauri:// origin. The store keeps the session across restarts.
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(
            tauri_plugin_clerk::ClerkPluginBuilder::new()
                .publishable_key(env!("CLERK_PUBLISHABLE_KEY"))
                .with_tauri_store()
                .build(),
        )
        .manage(oauth::OAuth::default())
        .manage(recorder::Recorder::default())
        .invoke_handler(tauri::generate_handler![
            oauth::sign_in_with_browser,
            permissions::permissions,
            permissions::request_microphone,
            permissions::request_screen,
            permissions::open_privacy_settings,
            permissions::relaunch,
            recorder::start_recording,
            recorder::stop_recording,
            recorder::upload_recording,
            recorder::discard_recording,
            recorder::recording_state,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
