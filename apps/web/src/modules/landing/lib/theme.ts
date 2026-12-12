// The site follows the system's appearance until the visitor picks one with
// the header's toggle; the choice is saved in localStorage.
const STORAGE_KEY = "theme";
const WIPE_MS = 550;

// Runs in <head> before first paint, so the page never flashes the other
// theme. It also keeps following the system while nothing is saved.
export const THEME_SCRIPT = `(() => {
  const root = document.documentElement;
  const media = matchMedia("(prefers-color-scheme: dark)");
  const saved = () => { try { return localStorage.getItem("${STORAGE_KEY}"); } catch { return null; } };
  const apply = () => { const theme = saved(); root.classList.toggle("dark", theme ? theme === "dark" : media.matches); };
  apply();
  media.addEventListener("change", apply);
})();`;

const save = (isDark: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
  }
};

// Flips the theme. Where view transitions exist, the new theme wipes in as a
// circle growing from the point the visitor clicked.
export const toggleTheme = async (origin: { x: number; y: number }) => {
  const root = document.documentElement;
  const isDark = !root.classList.contains("dark");
  const apply = () => {
    root.classList.toggle("dark", isDark);
    save(isDark);
  };

  const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isReduced || !("startViewTransition" in document)) {
    root.dataset.themeSwitching = "";
    apply();
    requestAnimationFrame(() => {
      delete root.dataset.themeSwitching;
    });
    return;
  }

  root.dataset.themeSwitching = "";
  const transition = document.startViewTransition(apply);
  try {
    await transition.ready;
    const radius = Math.hypot(
      Math.max(origin.x, innerWidth - origin.x),
      Math.max(origin.y, innerHeight - origin.y)
    );
    root.animate(
      {
        clipPath: [
          `circle(0px at ${origin.x}px ${origin.y}px)`,
          `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
        ],
      },
      {
        duration: WIPE_MS,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    );
    await transition.finished;
  } finally {
    delete root.dataset.themeSwitching;
  }
};
