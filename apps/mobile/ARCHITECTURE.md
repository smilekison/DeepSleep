
# DeepSleep mobile architecture

This document describes the current application structure and dependency boundaries.

## Runtime flow

1. Expo Router resolves a URL and loads a thin route in `src/app`.
2. The route delegates to a screen owned by `src/features/<feature>`.
3. Feature workflows use application services and platform adapters through typed interfaces.
4. Platform adapters isolate Android/iOS APIs. The Android native module lives under `modules/deep-sleep-audio`.
5. `packages/domain` owns platform-independent validation and domain types.

## Directory map

```text
apps/mobile/
  app.json
  plugins/                     Expo config plugins
  modules/                     Local native Expo modules
  src/
    app/                       Expo Router route declarations only
    components/                Genuinely shared UI primitives
    features/
      consent/                 Consent flow
      history/                 Session history and deletion
      reports/                 Session report and exports
      sessions/                Recording workflow and provider
      settings/                Preferences and privacy
    platform/
      audio/                   Typed native audio adapter
    services/                  SQLite, secure preferences, consent, notifications
    theme/                     Theme tokens and hook
packages/domain/               Shared domain logic
apps/web/                      Optional informational dashboard
```

## Boundaries

- Route files contain only route-level composition and metadata.
- Feature screens own feature presentation and user interactions.
- Feature hooks own reusable feature state and orchestration.
- Services own persistence/integration logic and do not import screens.
- Platform adapters own native modules and expose typed ports.
- Domain code must remain framework- and platform-independent.
- Heavy dependencies are added only to the workspace that uses them.

## Build and quality commands

From the repository root:

- `npm install` — install the workspace dependencies. The repository currently has no committed npm lockfile, so exact dependency resolution is not yet reproducible; add and commit `package-lock.json` before switching CI to `npm ci`.
- `npm run typecheck` — all workspace TypeScript checks.
- `npm run lint` — all workspace lint checks.
- `npm test` — all workspace tests.
- `npm run format:check` — formatting check.
- `npm run mobile:android` — generate/build the native Android app locally.

The GitHub Actions workflow runs workspace type checks, lint, tests and formatting checks, then generates the Android project and builds both a debug APK and a minified release APK. It uploads both in the `deepsleep-android-apks` artifact. Release builds enable R8, resource shrinking and JavaScript bundle compression; the debug APK remains available when debugging is needed.
