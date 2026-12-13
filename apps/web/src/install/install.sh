#!/bin/sh
# Installs Replay on macOS or Linux:
#   curl -fsSL __SITE__/install.sh | sh
#
# Served by src/routes/install[.]sh.ts, which fills in the site address. The
# installers come from the site's /download/<id> route, which redirects to the
# latest GitHub Release. Windows has its own script: install.ps1.
#
# macOS: a disk image downloaded in a browser is marked as downloaded, and
# Gatekeeper blocks an app it can't verify. curl doesn't mark downloads, so
# the app installed here opens straight away.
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

download() {
	echo "Downloading $APP..."
	curl -fL --progress-bar -o "$2" "$SITE/download/$1" ||
		fail "couldn't download $APP. Check your connection and try again."
}

# sudo only when not already root.
as_admin() {
	if [ "$(id -u)" -eq 0 ]; then
		"$@"
	else
		sudo "$@"
	fi
}

install_macos() {
	# Apple silicon even when this shell runs under Rosetta.
	[ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = "1" ] ||
		fail "$APP needs a Mac with Apple silicon (M1 or newer)."

	# ScreenCaptureKit records the microphone from macOS 15.
	major=$(sw_vers -productVersion | cut -d. -f1)
	[ "$major" -ge 15 ] || fail "$APP needs macOS 15 or later. This Mac runs $(sw_vers -productVersion)."

	dmg="$tmp/$APP.dmg"
	download macos "$dmg"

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
}

install_linux() {
	[ "$(uname -m)" = "x86_64" ] || fail "$APP for Linux is built for 64-bit x86 (x86_64) only."

	if command -v apt-get >/dev/null 2>&1; then
		package="$tmp/$APP.deb"
		download linux-deb "$package"
		echo "Installing the package needs your password."
		as_admin apt-get install -y "$package"
	elif command -v dnf >/dev/null 2>&1; then
		package="$tmp/$APP.rpm"
		download linux-rpm "$package"
		echo "Installing the package needs your password."
		as_admin dnf install -y "$package"
	elif command -v zypper >/dev/null 2>&1; then
		package="$tmp/$APP.rpm"
		download linux-rpm "$package"
		echo "Installing the package needs your password."
		as_admin zypper --non-interactive install --allow-unsigned-rpm "$package"
	else
		# No package manager we know: the AppImage, which runs on its own.
		bin="$HOME/.local/bin"
		mkdir -p "$bin"
		download linux-appimage "$bin/$APP.AppImage"
		chmod +x "$bin/$APP.AppImage"
		echo "$APP is installed: $bin/$APP.AppImage"
		echo "If it doesn't start, install FUSE 2 (libfuse2), which AppImages need."
		return
	fi
	echo "$APP is installed. Open it from your applications menu."
}

case "$(uname -s)" in
Darwin) install_macos ;;
Linux) install_linux ;;
*) fail "this script installs $APP on macOS and Linux. On Windows, run this in PowerShell: irm $SITE/install.ps1 | iex" ;;
esac
