# Architecture Decision Records

## ADR-001 — Shared mobile application with native capture

**Decision:** Use Expo SDK 58 / React Native 0.88 for cross-platform application UI and typed native modules for microphone lifecycle.

**Why:** A single TypeScript product surface reduces duplicate UI work; native modules own background capture and OS-specific interruption handling.

**Consequence:** Expo Go is not a release validation environment for background recording. Development builds and native physical-device testing are required.

## ADR-002 — Next.js web workspace

**Decision:** Provide a separate Next.js App Router application for project visibility.

**Why:** A web workspace lets the product owner inspect progress, architecture, privacy decisions and release gates without waiting for the mobile app to be installable.

**Consequence:** The dashboard is not connected to live audio or user session data. Statuses must be evidence-backed and manually maintained until an authenticated project API exists.

## ADR-003 — Shared pure domain package

**Decision:** Keep session transitions, consent validation, event rules, retention calculations and report aggregation in `packages/domain`.

**Why:** Pure rules can run in tests without native device dependencies and stay consistent across web and mobile.

**Consequence:** No platform or presentation dependencies are permitted in the domain package.

## ADR-004 — Offline-first and no raw audio upload

**Decision:** Phase 1 core processing is local by default. Cloud upload, backup, analytics containing audio, and research reuse are disabled.

**Why:** Sleep audio may capture sensitive speech and bystanders. Minimise data collection and external exposure.

**Consequence:** Device storage, key lifecycle, recovery and deletion are critical path engineering tasks.
