import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app";
import { ToastProvider } from "@/components/ui/toast";
import { AuthProvider } from "@/modules/auth/components/auth-provider";
import { queryClient } from "@/modules/common/lib/query-client";

import "@/index.css";

// next-themes applies the theme in an effect, after the first paint, in a
// client-only app. Apply its saved choice (default "system") up front so the
// first frame is already right.
const savedTheme = localStorage.getItem("theme");
document.documentElement.classList.toggle(
  "dark",
  savedTheme === "dark" ||
    (savedTheme !== "light" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)
);

// Dev only: the webview has no reload shortcut, so wire up Cmd+R.
// Vite drops this block from production builds.
if (import.meta.env.DEV) {
  window.addEventListener("keydown", (event) => {
    if (event.metaKey && event.key.toLowerCase() === "r") {
      event.preventDefault();
      location.reload();
    }
  });
}

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Root element not found");
}

createRoot(root).render(
  <StrictMode>
    <ThemeProvider attribute="class" disableTransitionOnChange>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <App />
          </ToastProvider>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
