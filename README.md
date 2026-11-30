# DeepSleep

DeepSleep is a privacy-first sleep companion with overnight sound tracking. Phase 1 focuses on reliable recording, on-device snoring and environmental sound candidates, event review and coverage-aware reports.

## Product specification

The approved decisions and release acceptance criteria are in [DeepSleep Phase 1 Product Specification](docs/PHASE-1-PRODUCT-SPECIFICATION.md). It is the source of truth for product scope.

## Repository

- `apps/mobile` — Expo / React Native application (Android first, then iOS).
- `apps/web` — Next.js development progress dashboard only.
- `packages/domain` — shared platform-independent business rules.
- `docs` — architecture, privacy, product and release documentation.

## Web dashboard

Requires Node.js 22.13+.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Routes include `/overview`, `/progress`, `/release-readiness`, `/architecture` and `/privacy`. Progress statuses are manually maintained engineering records; this dashboard does not process sleep data.

## Mobile development

```bash
npm install
npm run dev:mobile
npm run doctor
npx expo prebuild --platform android
npm run mobile:android
```

Expo Go is not sufficient to validate native background recording. iOS builds/signing require macOS/Xcode. The SDK 58 software baseline is Android 7+ (API 24+) and iOS 16.4+; physical device testing determines the supported hardware matrix.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run web:build
```

CI cannot replace real-device overnight tests. Native capture, encrypted audio persistence and sound inference must not be described as complete until implemented and verified on physical devices.

## Privacy baseline

No Phase 1 account, product analytics, raw-audio upload, cloud backup or research reuse. Audio stays local; consent, OS permission, clip saving and retention are separate choices. Worldwide distribution requires market-specific legal review. This repository is not a legal compliance certificate.
