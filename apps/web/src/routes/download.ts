import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import {
  LATEST_RELEASE_API,
  MAC_DISK_IMAGE_ENDING,
  RELEASES_URL,
} from "@/modules/landing/landing.constants";

// The part of GitHub's release response we read; anything else is ignored.
const releaseSchema = z.object({
  assets: z.array(
    z.object({ browser_download_url: z.url(), name: z.string() })
  ),
});

// The latest release's Apple silicon disk image, found by how its name ends
// (the names carry the version). Null if GitHub can't be reached or the file
// isn't there.
const findDiskImage = async () => {
  const response = await fetch(LATEST_RELEASE_API, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "replay-website",
    },
  });
  if (!response.ok) {
    return null;
  }
  const release = releaseSchema.safeParse(await response.json());
  const asset = release.data?.assets.find(({ name }) =>
    name.endsWith(MAC_DISK_IMAGE_ENDING)
  );
  return asset?.browser_download_url ?? null;
};

// A found file is cached for 5 minutes, so GitHub's API (60 unauthenticated
// requests an hour) is asked only a few times an hour. The fallback to the
// release page isn't cached, so the link serves the file as soon as a release
// is published.
const handle = async () => {
  const url = await findDiskImage().catch(() => null);
  return new Response(null, {
    headers: {
      "cache-control":
        url === null ? "no-store" : "public, max-age=0, s-maxage=300",
      location: url ?? RELEASES_URL,
    },
    status: 302,
  });
};

// Used by the install script; the page itself offers only the command.
export const Route = createFileRoute("/download")({
  server: { handlers: { GET: handle } },
});
