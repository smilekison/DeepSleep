# DeepSleep Phase 1 — Approved Product Specification

**Approved:** 30 November 2026 | **Audience:** Adults (18+) | **Design:** Premium + scientific | **Release order:** Android, then iOS

This is the source of truth for Phase 1 scope. Engineering can sequence delivery, but must not silently change these product decisions.

## Product promise and boundaries

A complete sleep companion with overnight sound tracking, snoring and environmental sound candidates, event review and useful reports. The product provides consumer information, not medical care. It must not diagnose sleep apnoea or other disorders, claim clinical sleep stages, or call elapsed recording time "sleep time".

## Recording

- Manual start is the default. Optional user-configured scheduling is also supported.
- Maximum session duration is configurable. Choose a safe default and hard upper bound after battery/overnight validation; do not guess before testing.
- Support dimmed-screen and locked-screen recording within OS rules, with persistent native recording indicator/notification and clear stop action.
- Recommend charging but allow battery operation. Warn about low battery and preserve data safely.
- Guide users to place the phone beside the bed on a stable surface with the microphone unobstructed, not under bedding or a pillow.
- On calls, alarms, route changes, process death, low storage or thermal pressure, reconcile durable state before resuming. Resume only after rechecking OS permission, in-app consent, user intent, session identity, storage health and native recorder state.
- Never restart after explicit user stop or permission revocation. Never create overlapping sessions or duplicate events. Report capture gaps honestly.
- Native platform services own capture and durable lifecycle. React components and JS timers do not.

## Sound intelligence

- Detect snoring candidates plus a dataset-backed set of environmental sound classes.
- Candidate classes for evaluation: speech/talking, cough, laughter, pet sounds, television/music, fan/air-conditioning, traffic and other ambient/impact sounds. Ship only classes with demonstrated useful performance.
- Inference runs entirely on-device. No audio upload, cloud inference, remote model training or human review.
- Sensitivity uses automatic personal calibration. Calibration must be bounded, explainable and reversible.
- Persist model/preprocessing version, confidence, timestamps and class with each candidate.
- Users can mark candidates confirmed, dismissed or uncertain. Model output is not ground truth.
- Use appropriately licensed datasets and speaker-, device- and environment-separated holdouts. Measure per-class precision, recall, F1, false positives/hour and event-boundary error. Never invent accuracy.

## Audio, clips and privacy

- Raw audio remains local and its retention is user-configurable.
- Event clips are optional and off by default; clip retention is separately configurable.
- Use authenticated encryption for durable segments and clips, platform-backed key protection, separate key/ciphertext storage and integrity checks.
- Session/clip deletion must remove associated segments, metadata, derived events and temporary files; deletion is idempotent and verified.
- No accounts, product analytics, advertising SDKs, cloud backup, research reuse, transcription, voiceprints or speaker identification in Phase 1.
- OS microphone permission, in-app recording consent, optional clip saving and retention are separate choices.
- Explain possible bystander capture (partners, visitors, children, speech); give practical placement/stop guidance and require local legal review.
- Worldwide is the intended market, not a compliance claim. Market-specific legal, privacy, consumer, health-product, audio/bystander and store reviews are release blockers.

## Reports, history and export

- Morning report: start/end, elapsed duration, timezone, valid capture coverage, gaps, snoring candidates/count/duration, environmental candidates, event timeline, confidence/review state, quality notices and optional clip playback.
- Provide a simple summary and expandable detail.
- Keep seven days of history by default. Any longer retention is an explicit user setting.
- Provide nightly detail and weekly summaries/trends. Distinguish missing capture from zero detected events; disclose sample count and coverage limitations.
- Export PDF and CSV locally on user request through the OS share sheet. Include UTC timestamps plus timezone context, explicit missing values, capture coverage/gaps and a non-medical notice. Never upload exports.

## UX, notifications and language

- English first, with localisation-ready strings, locale-aware date/time/number formatting and no concatenated sentence fragments.
- Configurable local reminders and session/morning summaries. Respect OS permission and quiet hours; notifications never bypass recording checks and do not expose sensitive sound labels on lock screens by default.
- Follow system light/dark appearance automatically, with accessible contrast and scalable text.
- Web dashboard is for development progress only, never a sleep-data dashboard.

## Platforms and minimum OS

The selected Expo SDK 58 / React Native 0.88 baseline supports Android 7+ (API 24+) and iOS 16.4+. SDK 58 uses Android compile SDK 37 / target SDK 36. These are software compatibility floors, not guarantees that every device can reliably record overnight. Keep a tested handset matrix and raise floors only with evidence or store policy.

Android is implemented and validated first; iOS follows. First test distribution: signed Android APK and iOS TestFlight. Test on at least one real Android handset and one real iPhone, including locked-screen overnight soak tests.

## Release acceptance

Phase 1 is not release-ready until:
1. Manual and scheduled starts, configurable duration, pause/resume/stop and explicit user intent work correctly.
2. Background/locked-screen capture is visible, bounded and stable.
3. Chunk writes, checksums, manifests and session state survive interruption/reboot without corrupting or duplicating data.
4. Permission revocation and consent withdrawal prevent capture/resume.
5. Encryption, key lifecycle, configurable retention and end-to-end deletion are verified.
6. Snoring and every shipped environmental class meet measured, pre-agreed held-out evaluation thresholds.
7. Review feedback persists and reports reconcile with source events and capture intervals.
8. Seven-day history, weekly trends and PDF/CSV exports are correct and local.
9. Battery, thermal, memory and storage pass overnight soak tests.
10. Accessibility, notification preferences, localisation readiness, light/dark mode and market/store legal review are complete.

## Explicit non-goals

Medical diagnosis, definitive apnoea screening, clinical sleep stages, SpO2, heart rate/HRV, airflow/respiratory effort, speech transcription, speaker identification, cloud audio processing, mandatory accounts, social features, subscriptions and third-party advertising/analytics.

## Module boundaries

- `session`: state machine, user intent, schedule and recovery.
- `permissions-consent`: OS permissions, versioned consent and withdrawal.
- `audio-capture`: native Android/iOS adapters and typed events.
- `audio-storage`: bounded chunks, encryption, manifest, integrity and retention.
- `audio-processing`: resampling, signal checks and calibration.
- `sound-detection`: model interface, taxonomy, inference and event post-processing.
- `events`: candidate lifecycle, review feedback and clip references.
- `reports`: coverage-aware aggregation, trends and local exports.
- `notifications` and `settings`: user preferences.
- `persistence`: SQLite schema, migrations, repositories and deletion.
- `platform-monitoring`: battery, storage, thermal, route and interruption signals.
- `packages/domain`: platform-independent types and business rules.
- `apps/web`: development progress dashboard only.

The mobile UI must not own microphone capture, encryption primitives, database transactions or model inference.
