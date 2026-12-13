import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import {
  DOWNLOADS,
  LATEST_RELEASE_API,
  RELEASES_URL,
} from "@/modules/landing/landing.constants";
import type { DownloadId } from "@/modules/landing/landing.constants";

// The part of GitHub's release response we read; anything else is ignored.
const releaseSchema = z.object({
  assets: z.array(
    z.object({ browser_download_url: z.url(), name: z.string() })
  ),
});

const isDownloadId = (id: string): id is DownloadId =>
  Object.hasOwn(DOWNLOADS, id);

// The latest release's installer whose name ends with `ending` (the names
// carry the version). Null if GitHub can't be reached or the file isn't there.
const findInstaller = async (ending: string) => {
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
  const asset = release.data?.assets.find(({ name }) => name.endsWith(ending));
  return asset?.browser_download_url ?? null;
};

// A found file is cached for 5 minutes, so GitHub's API (60 unauthenticated
// requests an hour) is asked only a few times an hour. The fallback to the
// release page isn't cached, so the link serves the file as soon as a release
// is published.
const handle = async ({ params }: { params: { id: string } }) => {
  if (!isDownloadId(params.id)) {
    return new Response("Unknown download", { status: 404 });
  }
  const url = await findInstaller(DOWNLOADS[params.id]).catch(() => null);
  return new Response(null, {
    headers: {
      "cache-control":
        url === null ? "no-store" : "public, max-age=0, s-maxage=300",
      location: url ?? RELEASES_URL,
    },
    status: 302,
  });
};

// Used by the install scripts; the page itself offers only the commands.
export const Route = createFileRoute("/download/$id")({
  server: { handlers: { GET: handle } },
});
