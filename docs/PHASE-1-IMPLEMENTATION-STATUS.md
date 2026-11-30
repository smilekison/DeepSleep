# Phase 1 Implementation Status

**Last updated:** 2026-11-30  
**Product baseline:** [Approved Phase 1 specification](PHASE-1-PRODUCT-SPECIFICATION.md)  
**Release order:** Android first, iOS second

## Implemented foundations

- Modular monorepo with Expo mobile, Next.js development dashboard and shared domain workspace.
- Expo SDK 58 dependency versions aligned to the SDK 58 bundled native module compatibility list.
- Explicit native platform floors: Android API 24+, iOS 16.4+, Android compile SDK 37 / target SDK 36.
- CI workflows updated to Node 24, current GitHub Actions runtimes, explicit Android SDK packages and no missing-lockfile cache lookup.
- Next.js dashboard pages for overview, feature progress, release readiness, architecture and privacy.
- Phase 1 feature catalogue with status/evidence fields and 37 tracked capabilities.
- Shared domain rules for session transitions, recording consent, retention, event review, morning report aggregation and user preferences.
- SecureStore persistence for recording consent and validated local preferences.
- Session hook now requires current in-app consent and microphone permission before starting; resume rechecks consent, microphone permission, paused/interrupted status and session identity.
- Settings UI for configurable session duration, raw-audio retention preference, optional clip saving, clip retention and local notification preferences.
- Local reminder and morning-summary scheduling via expo-notifications. Notifications are generic, local-only and remote notification entitlements are disabled.
- Product, architecture, privacy and legal launch documentation.

## Android native capture — implementation in progress

The first Android native-capture increment is now present on the feature branch:

- A local Expo module registers the Android `AudioRecord` foreground service.
- The service displays an ongoing notification with a Stop action and uses the microphone foreground-service type.
- Audio is read into bounded buffers and committed as ten-second PCM chunks encrypted with AES-256-GCM. The key is held by Android Keystore; each chunk has a unique nonce and authenticated session/chunk identity.
- A private JSON manifest records committed chunk metadata. PCM audio is not sent through the JavaScript bridge.
- The TypeScript native-capture port now resolves the Expo module and reports an explicit unavailable state on platforms without an adapter.

**This increment is not yet connected to the recording provider or screen.** The current recording provider still uses `expo-audio`; do not interpret the presence of the native service as an end-to-end working recorder. The next integration step is to make the provider use the native port and reconcile its durable snapshot with SQLite.

## What these foundations do not mean

The current app is not yet an overnight audio recorder. The UI intentionally reports the native recorder as unavailable until a real native capture service exists. Preferences for recording duration, raw-audio retention and clips are stored but are not enforced against audio files because audio storage is not implemented yet.

The local notification service is implemented and integrated with settings. Scheduled recording is not implemented; manual start remains the intended default.

## Remaining release blockers

- Connect the Android native service to the recording provider and UI; add native status events and reconcile native snapshots with SQLite. The service foundation exists, but end-to-end capture is not yet wired.
- iOS AVAudioEngine/AVAudioSession capture adapter and real-device validation.
- Harden the chunk writer and manifest (checksums/integrity verification, bounded storage, robust write-failure handling), then add session/segment repository reconciliation and verified deletion.
- Recovery after process death, reboot, route changes, calls, alarms, low storage and thermal pressure.
- Retention cleanup, clip lifecycle and verified end-to-end deletion.
- On-device sound preprocessing, automatic personal calibration, snoring model and environmental sound classifiers.
- Candidate timeline, confirm/dismiss/uncertain review, clip playback, morning report backed by real session data, seven-day history, weekly trends and PDF/CSV export.
- Physical Android and iPhone overnight tests, battery/thermal/memory validation, accessibility and market-specific legal/store sign-off.
- A committed npm lockfile for reproducible installs.

## Verification status

Tests and type checks exist for shared domain preferences, mobile session preconditions, SecureStore persistence and local notifications. The new Kotlin service and Expo module have not yet been compiled or tested on a physical Android device. No new automated build/test run has been started for this native-capture increment. Do not describe the Kotlin module, Android build, or physical-device behaviour as verified. The last recorded CI run was on the pre-repair monorepo commit and failed; the relevant workflow configuration and TypeScript issue have since been corrected, but require a fresh run.

The web dashboard is a manually maintained engineering view, not live telemetry and not a sleep-data dashboard.
