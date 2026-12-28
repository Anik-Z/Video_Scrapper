# Build from the repository root: docker build -f apps/worker/Dockerfile -t vd-worker .
# The extractor and ffmpeg are pinned. Verify each version before building (docs/14, section 7).
FROM node:20-bookworm-slim AS build
WORKDIR /repo
COPY . .
RUN npm ci \
 && npm run build -w @vd/shared -w @vd/db -w @vd/storage -w @vd/worker \
 && npm prune --omit=dev

FROM node:20-bookworm-slim
ARG YTDLP_VERSION=2025.01.26
ENV NODE_ENV=production
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-pip ffmpeg ca-certificates \
 && pip3 install --no-cache-dir --break-system-packages "yt-dlp==${YTDLP_VERSION}" \
 && apt-get clean && rm -rf /var/lib/apt/lists/*
WORKDIR /repo
COPY --from=build /repo /repo
RUN mkdir -p /tmp/vd-work && chown node:node /tmp/vd-work
USER node
ENV YTDLP_PATH=/usr/local/bin/yt-dlp
CMD ["node", "apps/worker/dist/index.js"]
