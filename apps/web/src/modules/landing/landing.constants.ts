// Where the site is served: absolute links in the install script and the
// share card need it. Set VITE_SITE_URL in production.
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL ?? "http://localhost:3001"
).replace(/\/$/u, "");

export const GITHUB_URL = "https://github.com/hanzlah101/replay";

// Releases are published on GitHub; /download redirects to the latest one's
// Apple silicon disk image (routes/download.ts).
export const RELEASES_URL = `${GITHUB_URL}/releases/latest`;
export const LATEST_RELEASE_API =
  "https://api.github.com/repos/hanzlah101/replay/releases/latest";
export const MAC_DISK_IMAGE_ENDING = "_aarch64.dmg";

export const INSTALL_COMMAND = `curl -fsSL ${SITE_URL}/install.sh | sh`;

export const PRICE_PER_MONTH = 20;

export const TITLE = "Replay: every meeting, to go";
export const DESCRIPTION =
  "Replay records your meetings from your own Mac, with no bot in the call, and gives everyone you invited the recording, the notes, the decisions and who owes what.";
