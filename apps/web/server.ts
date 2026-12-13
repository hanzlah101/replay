// Production server: serves the built client's static files and hands every
// other request (pages, /api/rpc) to TanStack Start's fetch handler.
// Run after `vite build`: `bun server.ts`.
import path from "node:path";

interface FetchHandler {
  fetch: (request: Request) => Promise<Response>;
}

// Built by `vite build`, so it isn't there to type-check before then.
const BUILT_SERVER = new URL("dist/server/server.js", import.meta.url).href;
const built: unknown = await import(BUILT_SERVER);
const isBuiltServer = (value: unknown): value is { default: FetchHandler } =>
  typeof value === "object" && value !== null && "default" in value;
if (!isBuiltServer(built)) {
  throw new Error("dist/server/server.js has no handler: run `vite build`.");
}
const { default: handler } = built;

const CLIENT_DIR = path.join(import.meta.dir, "dist", "client");
const PORT = Number(Bun.env.PORT ?? 3001);

/** The built file a request names, if any (never outside the client folder). */
const staticFile = async (request: Request) => {
  const { pathname } = new URL(request.url);
  const file = path.normalize(
    path.join(CLIENT_DIR, decodeURIComponent(pathname))
  );
  if (!file.startsWith(`${CLIENT_DIR}/`)) {
    return null;
  }
  const blob = Bun.file(file);
  return (await blob.exists()) ? blob : null;
};

Bun.serve({
  fetch: async (request) => {
    const file =
      request.method === "GET" || request.method === "HEAD"
        ? await staticFile(request)
        : null;
    if (!file) {
      return await handler.fetch(request);
    }
    // Vite names built assets by their content hash, so they never change.
    const headers = new URL(request.url).pathname.startsWith("/assets/")
      ? { "Cache-Control": "public, max-age=31536000, immutable" }
      : undefined;
    return new Response(file, { headers });
  },
  port: PORT,
});

console.log(`Replay API listening on :${PORT}`);

// The built server loads the API on its first request. This request loads it
// now, so summaries the last process left unfinished resume at startup instead
// of waiting for a visitor (see src/server/handler.ts).
try {
  await handler.fetch(new Request(`http://localhost:${PORT}/api/rpc`));
} catch (error) {
  console.error("Loading the API at startup failed:", error);
}
