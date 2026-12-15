# Deploying the web dashboard

The dashboard (`apps/web`) is a Next.js app built as a standalone server and shipped by `apps/web/Dockerfile`. It shows engineering progress only: no sleep data, no secrets, no database.

## Docker
```bash
docker build -f apps/web/Dockerfile -t deepsleep-web .   # context is the repository root
docker run --rm -p 3000:3000 deepsleep-web                # http://localhost:3000
# or: docker compose up --build
```
The container listens on port 3000 and has a health check on `/overview`.

## Multi-service auto-deploy
The repository has three detected directories; only `web` is deployable:
- `web` (`apps/web`): tick **Public**. Leave **Own dir** unticked, because the Dockerfile copies from the repository root (it needs `packages/domain`).
- `mobile` (`apps/mobile`) and `android` (`apps/mobile/modules/deep-sleep-audio`): tick **Skip**. They are the React Native app and its native module, have no Dockerfile and cannot run as a server.

## Versions
The app and dashboard share one version. The dashboard sidebar shows it (injected from `apps/web/package.json` at build time).
- `npm run check:versions` fails if the root, mobile, web and domain versions (and the domain dependency ranges) disagree; it runs in `npm run prebuild`.
- `node scripts/set-version.mjs X.Y.Z` updates all of them at once. Bump `ios.buildNumber` and `android.versionCode` in `apps/mobile/app.json` separately for store builds.

## Not verified here
`next build` and the standalone server were checked locally (HTTP 200 on `/overview`, version shown). The Docker image itself was not built because the Docker daemon was not running on the authoring machine.
