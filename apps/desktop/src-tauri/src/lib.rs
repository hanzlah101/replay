mod oauth;
mod permissions;
// ScreenCaptureKit: macOS only, like the app.
#[cfg(target_os = "macos")]
mod recorder;
mod speech_model;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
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
        .manage(speech_model::SpeechModel::default())
        .setup(|_app| {
            #[cfg(target_os = "macos")]
            tauri::Manager::manage(_app, recorder::Recorder::default());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            oauth::sign_in_with_browser,
            permissions::permissions,
            permissions::request_microphone,
            permissions::request_screen,
            permissions::open_privacy_settings,
            permissions::relaunch,
            speech_model::speech_model_status,
            speech_model::download_speech_model,
            #[cfg(target_os = "macos")]
            recorder::start_recording,
            #[cfg(target_os = "macos")]
            recorder::stop_recording,
            #[cfg(target_os = "macos")]
            recorder::upload_recording,
            #[cfg(target_os = "macos")]
            recorder::discard_recording,
            #[cfg(target_os = "macos")]
            recorder::recording_state,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
