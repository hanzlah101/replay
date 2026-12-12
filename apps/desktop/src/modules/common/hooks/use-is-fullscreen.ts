import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";

/**
 * Whether the window is in macOS's full-screen mode, where the window
 * controls are hidden and the toolbar no longer has to leave room for them.
 */
export const useIsFullscreen = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const appWindow = getCurrentWindow();
    const update = async () => {
      setIsFullscreen(await appWindow.isFullscreen());
    };
    void update();
    const listening = appWindow.onResized(() => {
      void update();
    });
    const stopListening = async () => {
      const stop = await listening;
      stop();
    };
    return () => {
      void stopListening();
    };
  }, []);

  return isFullscreen;
};
