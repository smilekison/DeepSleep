# Phase 1 Implementation Status

**Last updated:** 2026-11-30

## Product defaults

- Adults-only initial product until age-related safeguards have been designed and reviewed.
- Local-first, no account required for core tracking.
- No raw-audio upload, cloud backup, research reuse or model training on user audio.
- Recording begins only after disclosure, in-app consent, OS microphone permission and deliberate user action.
- Event detections are candidates until user-reviewed.
- No diagnosis, apnea screening or clinical sleep-stage claims.
- Physical device tests are release gates, not optional QA.

## Implemented foundations

- Modular monorepo scaffolding for web, mobile and shared TypeScript domain; dependency install and full CI remain pending.
- Next.js dashboard routes for overview, Phase 1 feature progress, release readiness, architecture and privacy.
- Search/filter feature catalogue with explicit evidence/status fields.
- Shared domain package structure for sessions, consent, retention, audio events and morning report aggregation.
- Initial session state machine, consent rules, retention helpers, event validation and report aggregation in the previous foundation baseline.
- Privacy/data governance and legal launch documentation.

## Important: what is still not release-ready

- Expo mobile workspace and native project generation are not complete.
- Native Android AudioRecord foreground service not implemented.
- Native iOS AVAudioEngine/AVAudioSession implementation not completed.
- Secure encryption at rest/key management and persistent segment manifest not implemented.
- No snoring inference model or independent evaluation dataset.
- No physical device/8-hour overnight validation evidence.
- No native builds or passing monorepo CI result have been recorded for this restructuring branch.

The dashboard reflects engineering status; it is not a live device telemetry product and does not claim that unimplemented features work.

## Next work sequence

1. Complete the monorepo workspace and installable lockfile.
2. Generate Expo SDK 58 mobile workspace and split screens/features into modules.
3. Migrate old app imports to shared domain package; remove obsolete duplicate code.
4. Implement consent/readiness/start/stop flow through native recorder contract.
5. Implement Android and iOS background capture adapters, with physical-device validation.
6. Implement encrypted chunk writer, local database, recovery and verified deletion.
7. Implement sound preprocessing and the evaluated on-device snoring model.
8. Build event timeline, clip review, morning report, history and privacy settings.
9. Complete all release, performance, security and legal gates.
