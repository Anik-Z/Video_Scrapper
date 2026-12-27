# Build from the repository root: docker build -f apps/api/Dockerfile -t vd-api .
FROM node:20-bookworm-slim AS build
WORKDIR /repo
COPY . .
RUN npm ci \
 && npm run build -w @vd/shared -w @vd/db -w @vd/storage -w @vd/api \
 && npm prune --omit=dev

FROM node:20-bookworm-slim
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=build /repo /repo
USER node
EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]
