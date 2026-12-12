export const PASSWORD_MIN_LENGTH = 8;
// bcrypt, which Clerk hashes passwords with, ignores bytes past 72.
export const PASSWORD_MAX_LENGTH = 72;
export const CODE_LENGTH = 6;

/**
 * Where Clerk sends the browser after a social sign-in. The Rust side listens
 * there (`src-tauri/src/oauth.rs`); keep the two in sync. A production Clerk
 * instance must allowlist it (Dashboard → Native applications).
 */
export const OAUTH_CALLBACK_URL = "http://127.0.0.1:1422/oauth-callback";
