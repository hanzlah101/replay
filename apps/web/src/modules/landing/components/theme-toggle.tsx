import { buttonVariants } from "@/components/ui/button";
import { MoonIcon, SunIcon } from "@/modules/landing/components/icons";
import { toggleTheme } from "@/modules/landing/lib/theme";

// Both icons are always rendered and `.dark` picks one, so the server's HTML
// matches whichever theme the head script chose.
const ICON =
  "absolute size-[1.125rem] transition duration-300 ease-out motion-reduce:transition-none";

export const ThemeToggle = () => (
  <button
    aria-label="Switch between light and dark"
    className={buttonVariants({ size: "icon-xl", variant: "ghost" })}
    onClick={(event) => {
      const box = event.currentTarget.getBoundingClientRect();
      void toggleTheme({
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
      });
    }}
    type="button"
  >
    <SunIcon
      className={`${ICON} scale-100 rotate-0 opacity-100 dark:scale-50 dark:-rotate-90 dark:opacity-0`}
    />
    <MoonIcon
      className={`${ICON} scale-50 rotate-90 opacity-0 dark:scale-100 dark:rotate-0 dark:opacity-100`}
    />
  </button>
);
