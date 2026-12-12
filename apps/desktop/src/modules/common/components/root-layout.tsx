import { Outlet } from "@tanstack/react-router";

/**
 * Every screen, under a strip that moves the window. The title bar is
 * hidden (the window controls float over the page), so this strip stands in
 * for it where a screen has no toolbar of its own. The app's toolbar sits
 * above it and is a drag region itself.
 */
export const RootLayout = () => (
  <>
    <div
      data-tauri-drag-region
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-30 h-7"
    />
    <Outlet />
  </>
);
