import { Outlet } from "@tanstack/react-router";

import { IS_MACOS } from "@/lib/platform";

/**
 * Every screen, under a strip that moves the window on macOS. There the
 * title bar is hidden (the window controls float over the page), so this
 * strip stands in for it where a screen has no toolbar of its own. The app's
 * toolbar sits above it and is a drag region itself. Windows and Linux keep
 * their own title bar.
 */
export const RootLayout = () => (
  <>
    {IS_MACOS ? (
      <div
        data-tauri-drag-region
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-30 h-7"
      />
    ) : null}
    <Outlet />
  </>
);
