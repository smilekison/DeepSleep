# DeepSleep

DeepSleep is a privacy-first sleep companion. Phase 1 focuses on consent-led overnight sound capture, local sound-event review and coverage-aware morning reports.

## Mission and product boundaries

- Help adults understand possible overnight sounds with clear uncertainty and useful context.
- Keep raw audio on the device; do not upload audio, run cloud inference or introduce account, advertising or analytics requirements.
- Treat microphone access, in-app recording consent, event-clip saving and retention as separate controls.
- Do not diagnose sleep apnoea or other medical conditions, claim clinical sleep stages, or equate recording duration with sleep duration.

## Repository architecture

| Workspace | Responsibility |
| --- | --- |
| `apps/mobile` | Expo Router / React Native mobile application |
| `apps/mobile/src/features` | User-facing product capabilities and feature-specific orchestration |
| `apps/mobile/src/platform` | Typed native platform boundaries and native adapters |
| `apps/mobile/src/services` | Local persistence, preferences, consent, retention and notifications |
| `apps/mobile/modules` | Local Expo native modules and Android/iOS implementations |
| `apps/mobile/src/theme` | Shared mobile design tokens and system appearance |
| `apps/web` | Next.js engineering progress dashboard; not a sleep-data service |
| `packages/domain` | Platform-independent business rules and typed contracts |
| `docs` | Product specification, architecture, privacy, acceptance and release gates |

## Engineering dashboard

The Next.js dashboard is an engineering control center with overview, feature catalogue, release readiness, architecture and privacy pages. Progress is manually maintained and linked to implementation commits; it is not a CI telemetry feed.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Mobile development

Requires the repository's supported Node/npm versions, Android SDK and a Java toolchain suitable for the generated Expo SDK project.

```bash
npm install
npm run dev:mobile
npm run doctor
npx expo prebuild --platform android
npm run mobile:android
```

Expo Go does not contain the local Android audio module. Use a development or standalone native build. The iOS adapter is not implemented yet; the mobile UI must fail closed there rather than use a fallback recording path.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run web:build
```

For Android, also generate the native project and build it with Gradle. Validate native pause/resume, stop, deletion, notification and interruption behaviours on physical devices. CI is not a substitute for a full overnight handset soak.

## APK size policy

- Keep the mobile dependency graph small. Web-only packages belong only in `apps/web`.
- Avoid unnecessary native modules and large UI/chart dependencies in the mobile workspace.
- Use Android release builds with R8 minification and resource shrinking once the app's release build is validated.
- Prefer per-ABI APKs for direct sideloading when one target ABI is known; a universal APK is larger.
- Record APK file size for each release and compare it to the previous build. Do not claim a size reduction until the artifact is actually measured.

## Phase 1 status

Read [Phase 1 implementation status](docs/PHASE-1-IMPLEMENTATION-STATUS.md) and the [approved Phase 1 specification](docs/PHASE-1-PRODUCT-SPECIFICATION.md). Native Android capture is an in-progress implementation, not a release-certified feature. Snoring inference, iOS capture, interruption recovery, retention enforcement and overnight validation remain release gates.
