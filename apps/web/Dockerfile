# DeepSleep web dashboard (Next.js standalone). Build with the repository root as context:
#   docker build -f apps/web/Dockerfile -t deepsleep-web .
#   docker run --rm -p 3000:3000 deepsleep-web
# The dashboard shows engineering progress only; it contains no sleep data and needs no secrets.

FROM node:22.13-alpine AS deps
WORKDIR /repo
RUN npm install --global npm@11.6.2
# No lockfile is committed yet (see CLAUDE.md), so this is `npm install`, not `npm ci`.
COPY package.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/mobile/package.json apps/mobile/package.json
COPY packages/domain/package.json packages/domain/package.json
RUN npm install --workspace @deepsleep/web --include-workspace-root --no-audit --no-fund

FROM deps AS build
COPY packages/domain packages/domain
COPY apps/web apps/web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace @deepsleep/web

FROM node:22.13-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /repo/apps/web/.next/standalone ./
COPY --from=build --chown=app:app /repo/apps/web/.next/static ./apps/web/.next/static
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/overview >/dev/null || exit 1
CMD ["node", "apps/web/server.js"]
