// Where the site is served: absolute links in the install script and the
// share card need it. Set VITE_SITE_URL in production.
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL ?? "http://localhost:3001"
).replace(/\/$/u, "");

export const GITHUB_URL = "https://github.com/hanzlah101/replay";

// Releases are published on GitHub; /download/<id> redirects to the latest
// one's installer for a platform (routes/download.$id.ts), found by how its
// file name ends (the names carry the version). The install scripts use them;
// the page itself offers only the commands.
export const RELEASES_URL = `${GITHUB_URL}/releases/latest`;
export const LATEST_RELEASE_API =
  "https://api.github.com/repos/hanzlah101/replay/releases/latest";
export const DOWNLOADS = {
  "linux-appimage": ".AppImage",
  "linux-deb": ".deb",
  "linux-rpm": ".rpm",
  macos: "_aarch64.dmg",
  windows: "-setup.exe",
} as const;
export type DownloadId = keyof typeof DOWNLOADS;

// macOS and Linux share one script; Windows has its own, for PowerShell.
export const UNIX_INSTALL_COMMAND = `curl -fsSL ${SITE_URL}/install.sh | sh`;
export const WINDOWS_INSTALL_COMMAND = `irm ${SITE_URL}/install.ps1 | iex`;

export const PRICE_PER_MONTH = 20;

export const TITLE = "Replay: every meeting, to go";
export const DESCRIPTION =
  "Replay records your meetings from your own computer, Mac, Windows or Linux, with no bot in the call, and gives everyone you invited the recording, the notes, the decisions and who owes what.";
