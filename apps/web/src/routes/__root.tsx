import bricolageLatin from "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wdth-normal.woff2?url";
import interLatin from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import {
  DESCRIPTION,
  SITE_URL,
  TITLE,
} from "@/modules/landing/landing.constants";
import { THEME_SCRIPT } from "@/modules/landing/lib/theme";

import appCss from "@/styles.css?url";

// The faces in styles.css block until their file arrives: fetch both with
// the stylesheet rather than after it, so the first paint has them.
const preloadFont = (href: string) => ({
  as: "font",
  crossOrigin: "anonymous" as const,
  href,
  rel: "preload",
  type: "font/woff2",
});

const RootDocument = ({ children }: { children: ReactNode }) => (
  // The head script adds `.dark` before React hydrates.
  <html lang="en" suppressHydrationWarning>
    <head>
      <HeadContent />
    </head>
    <body>
      {children}
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRoute({
  head: () => ({
    links: [
      preloadFont(interLatin),
      preloadFont(bricolageLatin),
      { href: appCss, rel: "stylesheet" },
      { href: "/favicon.ico", rel: "icon", sizes: "32x32" },
      { href: "/logo.svg", rel: "icon", type: "image/svg+xml" },
      { href: "/apple-touch-icon.png", rel: "apple-touch-icon" },
      { href: SITE_URL, rel: "canonical" },
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      {
        content: "#f6f7fb",
        media: "(prefers-color-scheme: light)",
        name: "theme-color",
      },
      {
        content: "#05070d",
        media: "(prefers-color-scheme: dark)",
        name: "theme-color",
      },
      { content: "light dark", name: "color-scheme" },
      { content: "website", property: "og:type" },
      { content: "Replay", property: "og:site_name" },
      { content: SITE_URL, property: "og:url" },
      { content: TITLE, property: "og:title" },
      { content: DESCRIPTION, property: "og:description" },
      { content: `${SITE_URL}/og.jpg`, property: "og:image" },
      { content: "image/jpeg", property: "og:image:type" },
      { content: "1200", property: "og:image:width" },
      { content: "630", property: "og:image:height" },
      {
        content: "Replay: every meeting, to go.",
        property: "og:image:alt",
      },
      { content: "summary_large_image", name: "twitter:card" },
      { content: TITLE, name: "twitter:title" },
      { content: DESCRIPTION, name: "twitter:description" },
      { content: `${SITE_URL}/og.jpg`, name: "twitter:image" },
    ],
    scripts: [{ children: THEME_SCRIPT }],
  }),
  shellComponent: RootDocument,
});
