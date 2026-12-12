// The site follows the system's appearance until the visitor picks one with
// the header's toggle; the choice is saved in localStorage.
const STORAGE_KEY = "theme";
const REVEAL_MS = 900;
// Gentle start, long settle: the wipe reads as a soft bloom, not a snap.
const REVEAL_EASING = "cubic-bezier(0.45, 0, 0.2, 1)";
// The mask in styles.css is solid to this share of its radius.
const MASK_SOLID = 0.6;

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

// Flips the theme. Where view transitions exist, the new theme blooms in as a
// soft-edged circle from the point the visitor clicked, coming into focus.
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
    // The circle's solid part must reach the farthest corner by the end.
    const corner = Math.hypot(
      Math.max(origin.x, innerWidth - origin.x),
      Math.max(origin.y, innerHeight - origin.y)
    );
    const size = (2 * corner) / MASK_SOLID;
    const at = (diameter: number) =>
      `${origin.x - diameter / 2}px ${origin.y - diameter / 2}px`;
    root.animate(
      {
        filter: ["blur(12px)", "blur(0)"],
        maskPosition: [at(0), at(size)],
        maskSize: ["0px 0px", `${size}px ${size}px`],
      },
      {
        duration: REVEAL_MS,
        easing: REVEAL_EASING,
        // Hold the last frame until the transition ends, so the mask's
        // default full-size circle never shows clear corners.
        fill: "both",
        pseudoElement: "::view-transition-new(root)",
      }
    );
    await transition.finished;
  } finally {
    delete root.dataset.themeSwitching;
  }
};
