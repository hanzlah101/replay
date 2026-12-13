/** How long the search box waits after the last keystroke before searching. */
export const SEARCH_DEBOUNCE_MS = 300;

/**
 * How late a scheduled meeting still starts by itself: an app opened (or a
 * computer woken) hours after the meeting doesn't start recording unannounced.
 */
export const AUTO_START_GRACE_MS = 10 * 60 * 1000;
