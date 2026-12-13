import { createFileRoute } from "@tanstack/react-router";

import script from "@/install/install.sh?raw";
import { SITE_URL } from "@/modules/landing/landing.constants";

// `curl -fsSL <site>/install.sh | sh`: installs the app on macOS (without the
// browser download's Gatekeeper block) or Linux. See the script.
export const Route = createFileRoute("/install.sh")({
  server: {
    handlers: {
      GET: () =>
        new Response(script.replaceAll("__SITE__", SITE_URL), {
          headers: {
            "cache-control": "public, max-age=300",
            "content-type": "text/x-shellscript; charset=utf-8",
          },
        }),
    },
  },
});
