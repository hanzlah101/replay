//! The macOS privacy permissions Replay needs to record a meeting: the
//! microphone (the user, "Me") and Screen & System Audio Recording (the other
//! side of the call, "Them", plus the clips for the recap video).
//!
//! macOS attributes a permission to the app bundle. Under `tauri dev` the
//! binary isn't bundled, so macOS asks on behalf of the terminal that started
//! it, and its answer is what these functions report.

use serde::{Deserialize, Serialize};
use tauri::AppHandle;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Access {
    Granted,
    /// Turned off, or blocked by a device profile: only System Settings can
    /// change it. macOS can't tell this apart from "never asked" for screen
    /// recording, so that one reports `Denied` until it's granted.
    Denied,
    /// Never asked: a request shows the system prompt.
    Undetermined,
}

#[derive(Serialize)]
pub struct Permissions {
    microphone: Access,
    screen: Access,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Pane {
    Microphone,
    Screen,
}

#[tauri::command]
pub fn permissions() -> Permissions {
    Permissions {
        microphone: platform::microphone(),
        screen: platform::screen(),
    }
}

/// Shows the system prompt if the user was never asked. Resolves to the
/// answer, or to the current access when they were asked before.
#[tauri::command]
pub async fn request_microphone() -> Access {
    platform::request_microphone().await
}

/// Shows the system prompt the first time only; later calls do nothing. The
/// prompt doesn't wait for the answer, so this returns the access as it was.
#[tauri::command]
pub fn request_screen() -> Access {
    platform::request_screen()
}

/// Opens the pane in System Settings where the user can turn a permission on.
#[tauri::command]
pub fn open_privacy_settings(pane: Pane) -> Result<(), String> {
    let anchor = match pane {
        Pane::Microphone => "Privacy_Microphone",
        Pane::Screen => "Privacy_ScreenCapture",
    };
    // The plain function, like `oauth.rs`: the opener plugin isn't
    // registered, so `app.opener()` would panic looking up its state.
    tauri_plugin_opener::open_url(
        format!("x-apple.systempreferences:com.apple.preference.security?{anchor}"),
        None::<&str>,
    )
    .map_err(|error| error.to_string())
}

/// Screen recording access granted in System Settings only takes effect after
/// the app restarts.
#[tauri::command]
pub fn relaunch(app: AppHandle) {
    app.restart();
}

#[cfg(target_os = "macos")]
mod platform {
    use std::sync::Mutex;

    use block2::RcBlock;
    use objc2::runtime::Bool;
    use objc2_av_foundation::{
        AVAuthorizationStatus, AVCaptureDevice, AVMediaType, AVMediaTypeAudio,
    };
    use tokio::sync::oneshot;

    use super::Access;

    #[link(name = "CoreGraphics", kind = "framework")]
    unsafe extern "C" {
        fn CGPreflightScreenCaptureAccess() -> bool;
        fn CGRequestScreenCaptureAccess() -> bool;
    }

    fn audio() -> &'static AVMediaType {
        // SAFETY: AVFoundation defines this constant; it is never mutated.
        unsafe { AVMediaTypeAudio }.expect("AVFoundation defines AVMediaTypeAudio")
    }

    pub fn microphone() -> Access {
        // SAFETY: a plain class method, callable from any thread.
        match unsafe { AVCaptureDevice::authorizationStatusForMediaType(audio()) } {
            AVAuthorizationStatus::Authorized => Access::Granted,
            AVAuthorizationStatus::NotDetermined => Access::Undetermined,
            _ => Access::Denied,
        }
    }

    pub async fn request_microphone() -> Access {
        let (sender, receiver) = oneshot::channel();
        {
            // The block is called once, on a queue AVFoundation picks. It is
            // dropped before the await, so the future stays `Send`.
            let sender = Mutex::new(Some(sender));
            let handler = RcBlock::new(move |granted: Bool| {
                if let Some(sender) = sender.lock().ok().and_then(|mut slot| slot.take()) {
                    let _ = sender.send(granted.as_bool());
                }
            });
            // SAFETY: callable from any thread; AVFoundation copies the block.
            unsafe {
                AVCaptureDevice::requestAccessForMediaType_completionHandler(audio(), &handler);
            }
        }
        match receiver.await {
            Ok(true) => Access::Granted,
            _ => microphone(),
        }
    }

    pub fn screen() -> Access {
        // SAFETY: no arguments, no side effects.
        if unsafe { CGPreflightScreenCaptureAccess() } {
            Access::Granted
        } else {
            Access::Denied
        }
    }

    pub fn request_screen() -> Access {
        // SAFETY: no arguments; shows the system prompt at most once.
        if unsafe { CGRequestScreenCaptureAccess() } {
            Access::Granted
        } else {
            Access::Denied
        }
    }
}

/// Recording is macOS-only for now; elsewhere nothing needs asking.
#[cfg(not(target_os = "macos"))]
mod platform {
    use super::Access;

    pub fn microphone() -> Access {
        Access::Granted
    }

    pub async fn request_microphone() -> Access {
        Access::Granted
    }

    pub fn screen() -> Access {
        Access::Granted
    }

    pub fn request_screen() -> Access {
        Access::Granted
    }
}
