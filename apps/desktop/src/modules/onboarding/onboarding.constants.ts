/** localStorage keys. Clearing site data replays the welcome screens. */
export const ONBOARDED_KEY = "onboarded";
/** macOS shows its screen recording prompt once; after that only System Settings can grant it. */
export const SCREEN_REQUESTED_KEY = "screen-recording-requested";

/** How often the permissions screen rechecks while the user is in System Settings. */
export const PERMISSIONS_POLL_MS = 1000;
/** How long both checkmarks stay on screen before it moves on by itself. */
export const ADVANCE_DELAY_MS = 900;
