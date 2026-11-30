# Privacy, Consent and Data Governance — Phase 1

**Status:** Engineering baseline; legal review required before public distribution.

## Product defaults

- Core tracking is local-first and designed to work without an account or network connection.
- Raw audio is not uploaded to DeepSleep servers. Phase 1 has no cloud audio processing, cloud backup or research upload.
- Microphone access is requested only after a just-in-time explanation and a deliberate user action.
- Recording never begins on app launch, by an undisclosed schedule, or after a user has stopped it.
- A persistent native recording indicator and a clear stop action are required while capture is active.
- Store only data needed for the session, event review and report. Avoid collecting contacts, precise location, advertising identifiers or unrelated device data.
- Diagnostic metrics are optional, minimised, and must never contain audio, transcript content, stable advertising identifiers or direct identifiers.
- Event clips are optional and have a short, configurable local retention period. Deleting a session deletes its clips, segments, metadata and derived records.
- No model training, human review or research reuse of recordings in Phase 1.

## Separate choices

1. Terms of Service acceptance is a contract/product decision and must not be treated as recording consent.
2. Recording consent is specific to overnight sound analysis, versioned and withdrawable.
3. Event-clip retention, diagnostics, cloud backup and research participation are separate choices. Cloud backup and research use remain disabled in Phase 1.
4. OS microphone permission is separate from in-app disclosure and consent. Both are required.

Do not assume GDPR consent is the correct legal basis for every processing activity. The controller must document the Article 6 basis and, if the processing constitutes special-category health data, a valid Article 9 condition. Obtain specialist advice for the actual service and jurisdictions.

## GDPR and international controls

Implement controls supporting:
- Transparency, purpose limitation, data minimisation, accuracy, storage limitation, integrity/confidentiality and accountability.
- Privacy by design and by default, with data protection impact assessment screening before launch.
- Access, correction, portability where applicable, objection/restriction where applicable, consent withdrawal and deletion workflows.
- Processor/vendor inventory, data processing agreements, subprocessor review and transfer safeguards before any cloud service is enabled.
- Breach detection, incident response, retention/deletion verification and a documented contact route.
- Phase 1 is intended for adults (18+) until age-assurance, parental consent and child-specific safeguards have been designed and reviewed.
- Local legal review for every launch market. GDPR/UK GDPR do not replace ePrivacy, consumer protection, health-product, biometric, employment or other local requirements.

## Audio and bystander privacy

Sleep audio can capture partners, children, visitors, speech and other bystanders. The app must:
- Explain that nearby people may be recorded and require the user to obtain any permissions/consents required by local law.
- Provide a short-recording test and practical microphone placement guidance.
- Avoid speaker identification, voiceprints, transcription and identity inference in Phase 1.
- Keep audio private to the device; provide clip deletion and whole-session deletion.
- Avoid recording in shared accommodation or contexts where the user cannot lawfully/ethically capture nearby people.

## Security requirements

- Audio segments and event clips must be encrypted before durable storage, using platform-backed keys (iOS Keychain/Secure Enclave where appropriate; Android Keystore).
- Use authenticated encryption, unique nonces per encryption operation, key rotation/version metadata and integrity verification.
- Never store encryption keys alongside ciphertext or in source control.
- Exclude recordings, keys, consent payloads and precise session timestamps from logs and crash reports.
- Protect app screens and files from unintended sharing; no public file URLs.
- App backups must exclude audio by default unless a later, separately consented backup feature is legally reviewed.
- Deletion must be idempotent and verify that all local derivatives are removed.

## Store and consumer transparency

Before submission, provide:
- Public privacy policy with controller identity/contact, purposes, legal bases, data categories, retention, recipients, transfers, rights and complaint route.
- Accurate Apple App Privacy and Google Play Data safety declarations.
- Microphone purpose strings and Android permission/foreground-service declarations matching actual runtime behaviour.
- Clear feature descriptions; do not claim diagnosis, apnea detection, sleep stages or medical-grade accuracy.
- Terms of Service, support contact, retention schedule and a tested data deletion flow.
- Reviewer instructions only if account-based functionality is later introduced.

## Release blocker

This document is not a legal opinion or compliance certificate. Do not launch in a jurisdiction until the responsible controller has approved the legal basis, privacy notice, retention schedule, DPIA screening, bystander notice, store declarations, vendor/transfer posture and incident-response process.
