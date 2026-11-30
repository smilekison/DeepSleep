# DeepSleep

**Mission:** Help people understand the overnight sounds around their sleep without compromising privacy.

DeepSleep is a cross-platform sleep-sound tracking product. Phase 1 focuses on reliable overnight recording, local snoring-candidate detection, event review and a factual morning report. This repository is a modular monorepo with a mobile app and an independently runnable web progress dashboard.

## Repository structure

```text
apps/
  mobile/                 Expo SDK 58 / React Native 0.88
  web/                    Next.js App Router dashboard
packages/
  domain/                 Shared session, privacy, event and report rules
docs/
  architecture/           Decisions, boundaries and data flows
  privacy/                Security and privacy engineering
  legal/                  Launch checklist and unpublished legal drafts
  phases/                 Product scope and release gates
```

## Web dashboard

Requirements: Node.js 22.13+ and npm 11.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Dashboard routes:
- `/overview` — overall Phase 1 delivery view.
- `/progress` — searchable feature catalogue and implementation evidence.
- `/release-readiness` — go/no-go gates.
- `/architecture` — application/module boundaries.
- `/privacy` — privacy and security baseline.

The dashboard is a project visibility tool. It does not record microphone audio, and its feature statuses are manually maintained engineering records.

## Mobile app

```bash
npm run dev:mobile
```

The mobile app uses Expo SDK 58 / React Native 0.88. Generate native projects and use a development build for background audio work. The apps/mobile project is the only mobile app source; the original root-level React Native scaffold has been removed. Expo Go is not a sufficient environment for validating the actual recording service or locked-screen lifecycle.

```bash
npm run doctor
npx expo prebuild --workspace @deepsleep/mobile
npm run mobile:android
npm run mobile:ios
```

iOS build/signing requires macOS/Xcode or hosted macOS build infrastructure. Physical devices are mandatory for overnight tests.

## Quality checks

```bash
npm install
npm run typecheck
npm run lint
npm run format:check
npm test
npm run web:build
```

CI runs web/domain checks and native project generation/build validation. Device soak and real microphone/background tests still require physical devices.

## Phase 1 scope

- Onboarding, microphone disclosure, purpose-specific consent and device readiness.
- User-started overnight recording with visible status, pause/stop and interruption recovery.
- Bounded local audio chunking, integrity checks, encryption and retention/deletion.
- On-device snoring-candidate inference with model provenance.
- Candidate event timeline, review labels and optional encrypted clip playback.
- Morning report with explicit capture coverage and gaps.
- Session history and export/delete controls.

Out of scope: medical diagnosis, definitive sleep-apnoea screening, clinical sleep stages, cloud audio processing, research reuse and social features.

## Privacy baseline

Local-first; no account or network required for core Phase 1. No raw-audio upload, cloud backup, research reuse, transcription, voiceprints or speaker identification. OS permission, in-app recording consent and optional diagnostics are separate choices.

The controller must assess applicable legal bases, special-category conditions if relevant, bystander/audio-recording rules, DPIA obligations, vendor/transfer controls and local requirements. The repository does not certify legal compliance.

## Current implementation state

See [Phase 1 implementation status](docs/PHASE-1-IMPLEMENTATION-STATUS.md). Native audio recording, secure encrypted persistence and on-device snoring inference remain incomplete until implemented and verified on physical devices.
