# Phase 1 Implementation Status

**Last updated:** 2026-11-30  
**Branch:** `feat/phase-1-foundation`  
**Pull request:** [#2 — Build Phase 1 foundation and privacy controls](https://github.com/smilekison/DeepSleep/pull/2)

## Product decisions adopted by default

| Area | Phase 1 default |
|---|---|
| Audience | Adults 18+ only until child-specific safeguards are designed and reviewed |
| Account | No account required for core local tracking |
| Network | Offline-first; no backend dependency |
| Raw audio | Transient processing; no server upload |
| Event clips | Disabled by default; if separately enabled, encrypted local retention with a 7-day default |
| Session metadata | 90-day default retention, user-deletable |
| Research/model training | Disabled; no reuse of user recordings |
| Diagnostics | Disabled unless separately enabled; no audio or direct identifiers |
| Recording | Deliberate user start, clear disclosure, OS permission, persistent status and explicit stop |
| Sound classification | Snoring candidates only; user review required |
| Medical claims | No diagnosis, apnea screening or clinical sleep-stage claims |
| Cloud sync/backup | Out of scope for Phase 1 |

These are product defaults, not a determination of the lawful basis for every processing operation. The operator must document the actual legal basis and jurisdictional requirements before launch.

## Implemented in the current foundation

- React Native / TypeScript shared application entry point and configuration.
- Strict TypeScript settings and quality workflow.
- Session lifecycle state machine and transition tests.
- Purpose-specific, versioned recording consent with withdrawal timestamp.
- Consent check at the TypeScript audio-capture boundary.
- Initial disclosure/consent screen.
- Typed native audio bridge contract that fails closed when native capture is unavailable.
- Audio-event review model with model provenance validation.
- Morning report aggregation that separates elapsed time and captured time.
- Retention policy constants and expiry utilities with tests.
- Privacy/data governance document and legal launch checklist.
- Draft privacy notice and Terms of Service templates with explicit publication blockers.

## Not yet implemented

- Generated React Native Android and iOS native project scaffolding.
- Android AudioRecord foreground service and lifecycle integration.
- iOS AVAudioEngine/AVAudioSession background capture module.
- Platform-backed encryption keys, authenticated encrypted chunk files and durable atomic segment manifests.
- Encrypted metadata database and migrations.
- Recovery after process death, reboot, route changes and other interruptions.
- Audio preprocessing and model runtime.
- Snoring model, licensed evaluation data and independent held-out evaluation.
- Event clip extraction/playback, user event timeline and deletion cascade.
- Full session history, readiness checks, morning report screens and notifications.
- Store-specific permissions, disclosures and physical-device soak evidence.

## Validation status

The repository contains unit tests and a GitHub Actions workflow for type-checking, lint, formatting and tests. No CI status checks or workflow runs have been reported for the current branch yet. Do not interpret the presence of tests or workflow configuration as a passing test result.

No physical-device recording test has been performed. No iOS or Android binary has been built from this branch. This branch is not usable for overnight recording and is not a release candidate.

## Next implementation sequence

1. Generate and commit a reproducible React Native native project scaffold and lockfile.
2. Implement Android foreground-service capture and validate on the available Android handset.
3. Implement iOS capture and validate through hosted macOS build/signing on the available iPhone.
4. Add authenticated encrypted chunk storage, key lifecycle, manifest recovery and deletion.
5. Integrate preprocessing and a versioned on-device snoring inference contract.
6. Implement event clips, review timeline, session history and morning report.
7. Run failure-injection, privacy, security, performance, battery and overnight soak tests.
8. Complete legal, store-policy and market-specific review before any public release.
