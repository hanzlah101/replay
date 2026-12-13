//! The privacy permissions Replay needs to record a meeting: the microphone
//! (the user, "Me") and, on macOS, Screen & System Audio Recording (the other
//! side of the call, "Them", plus the clips for the recap video).
//!
//! macOS asks for both and attributes them to the app's code signature. Under
//! `tauri dev` the binary isn't bundled, so macOS asks on behalf of the
//! terminal that started it, and its answer is what these functions report.
//!
//! Windows never prompts a desktop app, but Settings can switch the microphone
//! off for it, which records silence: that's reported as `Denied`, with the
//! Settings page to fix it. System audio needs no permission there, and Linux
//! has neither, so those report `Granted`.

use serde::{Deserialize, Serialize};
use tauri::AppHandle;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
// Only macOS can report "never asked"; Linux grants everything.
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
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

/// Opens the system settings page where the user can turn a permission on.
#[tauri::command]
pub fn open_privacy_settings(pane: Pane) -> Result<(), String> {
    let url = platform::settings_url(pane).ok_or("This system has no settings for that.")?;
    // The plain function, like `oauth.rs`: the opener plugin isn't
    // registered, so `app.opener()` would panic looking up its state.
    tauri_plugin_opener::open_url(url, None::<&str>).map_err(|error| error.to_string())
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

    use super::{Access, Pane};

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

    pub fn settings_url(pane: Pane) -> Option<&'static str> {
        Some(match pane {
            Pane::Microphone => {
                "x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone"
            }
            Pane::Screen => {
                "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture"
            }
        })
    }
}

#[cfg(target_os = "windows")]
mod platform {
    use winreg::RegKey;
    use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};

    use super::{Access, Pane};

    const CONSENT: &str = r"Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone";

    /// Settings → Privacy & security → Microphone has three switches that
    /// cover Replay: for the device, for this user's apps, and for desktop
    /// apps. A switch that was never touched has no value, which means on.
    pub fn microphone() -> Access {
        let is_off = |root, path: &str| {
            RegKey::predef(root)
                .open_subkey(path)
                .and_then(|key| key.get_value::<String, _>("Value"))
                .is_ok_and(|value| value.eq_ignore_ascii_case("Deny"))
        };
        let desktop_apps = format!(r"{CONSENT}\NonPackaged");
        if is_off(HKEY_LOCAL_MACHINE, CONSENT)
            || is_off(HKEY_CURRENT_USER, CONSENT)
            || is_off(HKEY_CURRENT_USER, &desktop_apps)
        {
            Access::Denied
        } else {
            Access::Granted
        }
    }

    /// Windows has no prompt for desktop apps: only Settings changes it.
    pub async fn request_microphone() -> Access {
        microphone()
    }

    pub fn screen() -> Access {
        Access::Granted
    }

    pub fn request_screen() -> Access {
        Access::Granted
    }

    pub fn settings_url(pane: Pane) -> Option<&'static str> {
        match pane {
            Pane::Microphone => Some("ms-settings:privacy-microphone"),
            Pane::Screen => None,
        }
    }
}

/// Linux desktops don't gate the microphone or system audio for apps.
#[cfg(target_os = "linux")]
mod platform {
    use super::{Access, Pane};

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

    pub fn settings_url(_: Pane) -> Option<&'static str> {
        None
    }
}
