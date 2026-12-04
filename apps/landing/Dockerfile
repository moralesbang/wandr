# Built from the repo root: Railway points dockerfilePath here.
FROM oven/bun:1.4.5-slim AS build
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile --filter @wandr/landing
RUN cd apps/landing && bun --bun run build

FROM caddy:2-alpine
COPY apps/landing/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/apps/landing/dist /srv
