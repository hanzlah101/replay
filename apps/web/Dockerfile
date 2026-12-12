# The API (apps/web), built from the repo root:
#   docker build -f apps/web/Dockerfile .
FROM oven/bun:1.4.3 AS build
WORKDIR /app
# .gitignore too: Tailwind skips what it lists, so the server build doesn't
# scan the client build in dist/ and hash a different stylesheet.
COPY package.json bun.lock .gitignore ./
COPY patches patches
COPY apps/web/package.json apps/web/
COPY apps/desktop/package.json apps/desktop/
RUN bun install --frozen-lockfile --ignore-scripts --filter web
COPY apps/web apps/web
WORKDIR /app/apps/web
# The site's own address, baked into the install command and share card.
ARG VITE_SITE_URL
ENV VITE_SITE_URL=$VITE_SITE_URL
RUN bunx --bun vite build

FROM oven/bun:1.4.3-slim
# Links the GHCR package to the repo, so its Actions token can pull it.
LABEL org.opencontainers.image.source=https://github.com/hanzlah101/replay
ENV NODE_ENV=production PORT=3001
WORKDIR /app
COPY --from=build /app /app
WORKDIR /app/apps/web
USER bun
EXPOSE 3001
CMD ["bun", "server.ts"]
