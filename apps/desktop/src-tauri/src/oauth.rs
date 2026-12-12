//! Social sign-in (Google, GitHub, LinkedIn) through the system browser.
//!
//! The webview can't host a provider's sign-in page: its `tauri://` origin
//! keeps no cookies, and Google refuses embedded browsers. So the provider
//! opens in the user's default browser, and Clerk sends that browser back to a
//! loopback address that this module listens on (RFC 8252). The callback
//! carries the `rotating_token_nonce` the webview needs to finish signing in.

use std::{sync::Arc, time::Duration};

use tauri::{AppHandle, Manager, State};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::{TcpListener, TcpStream},
    sync::{Mutex, Notify},
    time::timeout,
};

/// Where Clerk sends the browser back to. Keep in sync with
/// `OAUTH_CALLBACK_URL` in `src/lib/clerk.ts`. A production Clerk instance
/// must allowlist the URL (Dashboard → Native applications).
const ADDRESS: &str = "127.0.0.1:1422";
const PATH: &str = "/oauth-callback";

/// Clerk's own desktop flow gives up after three minutes too.
const FLOW_TIMEOUT: Duration = Duration::from_secs(180);
/// Browsers open speculative connections that never send a request: drop
/// those instead of letting them block the real callback.
const REQUEST_TIMEOUT: Duration = Duration::from_secs(5);

/// The error a flow ends with when a newer one replaces it. The webview
/// matches on it to ignore the old flow quietly.
const REPLACED: &str = "replaced";

const DONE_PAGE: &str = concat!(
    "HTTP/1.1 200 OK\r\n",
    "Content-Type: text/html; charset=utf-8\r\n",
    "Cache-Control: no-store\r\n",
    "Connection: close\r\n\r\n",
    "<!doctype html><meta charset=utf-8><title>Replay</title>",
    "<body style=\"margin:0;height:100vh;display:grid;place-items:center;",
    "font:15px system-ui;color-scheme:light dark\">",
    "<p>You can close this tab and go back to Replay.</p>",
);
const NOT_FOUND: &str = "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n";

#[derive(Default)]
pub struct OAuth {
    /// Bound on the first sign-in and kept, so a replacing flow never races
    /// the one it replaces for the port.
    listener: Mutex<Option<Arc<TcpListener>>>,
    /// Wakes the pending flow when a newer one starts.
    replaced: Notify,
}

/// Opens the provider's `url` in the default browser and waits for Clerk to
/// send the browser back. Returns the callback's query string.
#[tauri::command]
pub async fn sign_in_with_browser(
    app: AppHandle,
    state: State<'_, OAuth>,
    url: String,
) -> Result<String, String> {
    if !url.starts_with("https://") {
        return Err("The sign-in page must use HTTPS.".into());
    }
    let listener = listener(&state).await?;

    // One flow at a time: end the previous one, then start this one.
    state.replaced.notify_waiters();
    tauri_plugin_opener::open_url(&url, None::<&str>).map_err(|error| error.to_string())?;

    let query = tokio::select! {
        result = timeout(FLOW_TIMEOUT, callback(&listener)) => result
            .map_err(|_| "Sign-in timed out. Try again.".to_owned())?
            .map_err(|error| error.to_string())?,
        () = state.replaced.notified() => return Err(REPLACED.into()),
    };

    // The browser has the user's attention now: bring them back.
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
    Ok(query)
}

async fn listener(state: &OAuth) -> Result<Arc<TcpListener>, String> {
    let mut slot = state.listener.lock().await;
    if let Some(listener) = slot.as_ref() {
        return Ok(Arc::clone(listener));
    }
    let listener = TcpListener::bind(ADDRESS)
        .await
        .map_err(|error| format!("Couldn't listen on {ADDRESS} for the sign-in: {error}"))?;
    Ok(Arc::clone(slot.insert(Arc::new(listener))))
}

/// Accepts connections until one is the callback, and returns its query.
async fn callback(listener: &TcpListener) -> std::io::Result<String> {
    loop {
        let (stream, _) = listener.accept().await?;
        if let Ok(Some(query)) = timeout(REQUEST_TIMEOUT, respond(stream)).await {
            return Ok(query);
        }
    }
}

/// Answers one connection. Returns the query if it was the callback.
async fn respond(mut stream: TcpStream) -> Option<String> {
    let mut buffer = [0; 4096];
    let read = stream.read(&mut buffer).await.ok()?;
    let request = String::from_utf8_lossy(&buffer[..read]);

    // The request line: `GET /oauth-callback?<query> HTTP/1.1`.
    let mut parts = request.split_whitespace();
    let (method, target) = (parts.next()?, parts.next()?);
    let (path, query) = target.split_once('?').unwrap_or((target, ""));

    if method == "GET" && path == PATH {
        stream.write_all(DONE_PAGE.as_bytes()).await.ok()?;
        Some(query.to_owned())
    } else {
        let _ = stream.write_all(NOT_FOUND.as_bytes()).await;
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn returns_the_callback_query_and_skips_other_requests() {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let address = listener.local_addr().unwrap();
        let waiting = tokio::spawn(async move { callback(&listener).await });

        let send = |request: &'static str| async move {
            let mut stream = TcpStream::connect(address).await.unwrap();
            stream.write_all(request.as_bytes()).await.unwrap();
            let mut response = String::new();
            stream.read_to_string(&mut response).await.unwrap();
            response
        };
        // An idle preconnect must not block the callback behind it.
        let _idle = TcpStream::connect(address).await.unwrap();
        assert!(
            send("GET /favicon.ico HTTP/1.1\r\n\r\n")
                .await
                .starts_with("HTTP/1.1 404")
        );
        let done = send("GET /oauth-callback?rotating_token_nonce=abc HTTP/1.1\r\n\r\n").await;
        assert!(done.starts_with("HTTP/1.1 200"));

        assert_eq!(waiting.await.unwrap().unwrap(), "rotating_token_nonce=abc");
    }
}
