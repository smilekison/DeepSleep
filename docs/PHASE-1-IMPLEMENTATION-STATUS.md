# Phase 1 implementation status

**Updated:** 2026-11-30  
**Product baseline:** [Approved Phase 1 product specification](PHASE-1-PRODUCT-SPECIFICATION.md)  
**Platform order:** Android first, iOS second

## What is present in source

### Product and engineering workspace
- Expo / React Native mobile workspace with routes for consent, session recording, report, history and settings.
- Next.js engineering dashboard with overview, feature catalogue, architecture, privacy and release-readiness pages.
- Shared TypeScript domain package for session state, consent, retention, event review, report aggregation and preferences.
- Feature-oriented source boundaries under `apps/mobile/src/features`, `services`, `platform`, `theme`, `apps/web/src/features`, `components` and `packages/domain`.

### Android native capture foundation
- Local Expo native module and Android microphone foreground service.
- Android `AudioRecord` configured for 16 kHz, mono, signed PCM16.
- Bounded ten-second PCM buffers; PCM is not passed through the JavaScript bridge.
- AES-256-GCM encrypted chunk files using an Android Keystore key, unique nonces and session/chunk authenticated additional data.
- App-private audio directory and a synchronously written JSON manifest with committed chunk metadata.
- Persistent foreground notification with a Stop action; module exposes snapshot, start, pause, resume, stop and session deletion.
- Native worker now serializes chunk boundaries at pause/resume, refuses a second worker, clears transient PCM buffers and records a last-committed-chunk timestamp.
- Mobile provider uses the native capture port, rechecks in-app consent and OS microphone permission, reconciles native state when the app starts, and refuses to mark completion without native finalisation confirmation.
- Session deletion removes native encrypted audio before deleting the SQLite row; consent withdrawal attempts a native stop.

### Local data and privacy foundations
- SQLite stores session and segment metadata.
- Versioned purpose-specific consent is stored in SecureStore.
- Local notifications and preference controls are present.
- No remote audio processing or account/backend dependency is introduced by this native capture increment.

## Important limitations — do not treat as release-ready

- The Android service/module and TypeScript bridge have **not** yet been compiled together by Gradle or tested on a physical handset. Foreground-service behaviour, OS permission sequencing, background restrictions, pause/resume races and overnight stability remain unverified.
- Native service state is stored separately from SQLite; crash/reboot recovery and reconciling incomplete manifests after abrupt process death are still required.
- Audio chunk integrity verification, authenticated manifest format, storage quota/low-space handling, key rotation and robust atomic replacement/recovery remain outstanding.
- Session deletion removes the native directory, but secure overwrite is not promised and file-system flash storage cannot guarantee physical erasure.
- Raw-audio retention is enforced on app launch and settings save (`audio-retention.ts`, native `deleteSessionAudio` on Android and iOS, events kept). There is no OS-scheduled background worker, so expiry is not guaranteed while the app stays closed. Native deletion is unverified on devices.
- The JS-configured maximum session duration is not yet an OS-owned background deadline.
- Native event/status notifications are not wired; the app reads snapshots at transitions and startup.
- Android capture is not implemented on iOS. iOS must fail closed until its AVAudioEngine/AVAudioSession adapter exists.
- There is no snoring model, environmental sound classifier, DSP/preprocessing pipeline, candidate review UI or validated event clip playback yet.
- Reports and history are still largely metadata-based; they must not claim sleep duration, clinical sleep stages or a diagnosis.
- The npm lockfile is not present; reproducible install and dependency audit are outstanding.

## Release blockers

1. Compile and lint the Expo module, generated Android project and mobile TypeScript; fix all compile/type/test failures.
2. Device test consent, start, locked-screen capture, notification stop, pause/resume, stop while paused, permission revocation, incoming calls, route changes, low storage, process death and reboot.
3. Verify chunk authentication/decryption and manifest recovery using native tests and fixtures.
4. Make deletion/retention transactional and retryable, including partially failed native file deletion.
5. Implement OS-owned recording duration limits and native status events.
6. Add on-device DSP and evaluate licensed snoring/environment models using held-out recordings; ship only classes meeting defined metrics.
7. Implement event persistence/review, optional encrypted clips, coverage-aware reports, weekly summaries and local export.
8. Add the iOS adapter and signed physical-device overnight validation.
9. Complete privacy/legal review, accessibility, store assets and overnight battery/thermal reliability evidence.

## Verification record

- No GitHub Actions run has been started for the current delivery branch.
- A local clone was attempted, but the execution environment could not resolve GitHub; consequently no local npm tests, TypeScript checks, Next.js build, Gradle build or APK size measurement could be completed here.
- Do not represent code additions or unit-test source as passing checks until the relevant commands run in a suitable connected development environment and a physical device has been exercised.

The dashboard is a manually maintained engineering control center. It contains no sleep data and is not a live CI telemetry service.
