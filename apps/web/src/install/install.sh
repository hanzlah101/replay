#!/bin/sh
# Installs Replay on a Mac:
#   curl -fsSL __SITE__/install.sh | sh
#
# Served by src/routes/install[.]sh.ts, which fills in the site address. The
# disk image comes from the site's /download route, which redirects to the
# latest GitHub Release.
#
# A disk image downloaded in a browser is marked as downloaded, and Gatekeeper
# blocks an app it can't verify. curl doesn't mark downloads, so the app
# installed here opens straight away.
set -eu

SITE="__SITE__"
APP="Replay"

tmp=$(mktemp -d)
mounted=""
cleanup() {
	if [ -n "$mounted" ]; then
		hdiutil detach -quiet "$mounted" || true
	fi
	rm -rf "$tmp"
}
trap cleanup EXIT

fail() {
	echo "Error: $1" >&2
	exit 1
}

[ "$(uname -s)" = "Darwin" ] || fail "$APP runs on macOS only."

# Apple silicon even when this shell runs under Rosetta.
[ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = "1" ] ||
	fail "$APP needs a Mac with Apple silicon (M1 or newer)."

# ScreenCaptureKit records the microphone from macOS 15.
major=$(sw_vers -productVersion | cut -d. -f1)
[ "$major" -ge 15 ] || fail "$APP needs macOS 15 or later. This Mac runs $(sw_vers -productVersion)."

dmg="$tmp/$APP.dmg"
echo "Downloading $APP..."
curl -fL --progress-bar -o "$dmg" "$SITE/download" ||
	fail "couldn't download $APP. Check your connection and try again."

mounted="$tmp/mount"
hdiutil attach -nobrowse -readonly -quiet -mountpoint "$mounted" "$dmg" ||
	fail "the download isn't a disk image. Try again in a few minutes."

[ -d "$mounted/$APP.app" ] || fail "the disk image has no $APP.app. Try again in a few minutes."

# Quit a running copy, so the new one replaces it cleanly.
osascript -e "quit app \"$APP\"" >/dev/null 2>&1 || true

target="/Applications/$APP.app"
if [ -w /Applications ]; then
	rm -rf "$target"
	ditto "$mounted/$APP.app" "$target"
else
	echo "Installing to /Applications needs your password."
	sudo rm -rf "$target"
	sudo ditto "$mounted/$APP.app" "$target"
fi
# Nothing should be marked, but an earlier browser download may have been.
xattr -dr com.apple.quarantine "$target" 2>/dev/null || true

echo "$APP is installed in /Applications. Opening it..."
open "$target"
