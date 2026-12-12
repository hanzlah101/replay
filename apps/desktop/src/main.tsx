import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app";

import "@/index.css";

// Set the theme before the first paint so nothing flashes or animates on load.
document.documentElement.classList.toggle(
  "dark",
  window.matchMedia("(prefers-color-scheme: dark)").matches
);

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Root element not found");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
