# Phase 1 — Overnight Tracking & Snoring MVP

**Priority:** P0 — critical path  
**Goal:** Reliably capture an overnight session, identify snoring candidates, let users review event clips and produce a basic morning summary.

## User outcome

A user reads the recording disclosure, grants microphone permission, starts a session, locks the phone and leaves tracking running within supported OS rules. In the morning they can stop/complete the session and review timestamped snoring candidates, durations, confidence and playable clips. The MVP works offline.

## Scope

### 1. Onboarding, permission and consent
- Explain microphone use, processing, retention and how to stop tracking.
- Request OS permission only after explanation.
- Record versioned session consent and selected retention preferences.
- Provide device-readiness checks: permission, microphone, storage and battery guidance.
- Explain suitable phone placement and limitations.
- Show persistent recording state and accessible stop/pause controls.
- Provide a short test recording and playback.

### 2. Session lifecycle
Implement explicit states: `draft`, `preparing`, `recording`, `paused`, `interrupted`, `finalising`, `completed`, `failed`, `deleted`.
- Persist state and last committed audio timestamp.
- Support start, pause, resume, stop, complete and delete.
- Recover after process death, OS interruption, route changes, low storage or permission revocation.
- Never silently restart after user stop or permission revocation.
- Show missing capture intervals; never imply continuous coverage when gaps exist.
- Store UTC instants and the original timezone identifier.

### 3. Native audio capture
- iOS: native AVAudioEngine/AVAudioSession adapter with justified background capability.
- Android: AudioRecord plus correctly declared foreground service/notification where required.
- Version the audio contract: PCM representation, sample rate, bit depth, channels and timestamps.
- Inspect actual device format; do not assume requested sample rate is supported.
- Process bounded chunks (initial target 2–5 seconds) with back-pressure.
- Never keep an entire night's PCM in RAM.
- Use atomic segment writes, checksums and a recoverable segment manifest.
- Monitor clipping, silence, route changes, storage, battery and thermal state.
- Publish a supported OS/device matrix and known restrictions.

### 4. Audio preprocessing
- Validate timestamps and buffers.
- Resample to the model input format using a tested resampler.
- Use conservative normalisation/noise reduction; avoid removing low-frequency snoring cues.
- Keep source audio only when required for user playback and selected retention.
- Record preprocessing and model versions.

### 5. Snoring detection
- Establish a baseline using appropriately licensed, labelled data.
- Evaluate general audio models as baselines; develop or fine-tune a sleep/snoring-specific classifier for target conditions.
- Return per-window snoring probability and model provenance.
- Apply temporal smoothing, event merge/split, minimum duration and cooldown logic.
- Distinguish machine-generated `snoring_candidate` from user-confirmed events.
- Include negative examples: partners, pets, TV, fans, traffic, speech and other ambient sounds.
- Provide confirm, dismiss and uncertain feedback.

### 6. Event clips and playback
- Keep configurable pre-roll/post-roll around candidate events.
- Encrypt local audio files; store references separately from metadata.
- Let the user play, delete and label a clip.
- Display event timestamp and duration.
- Deletion must remove related derivatives and invalidate any cloud copy where applicable.
- Local-only storage is the default; cloud backup is out of scope unless explicitly enabled.

### 7. Morning report
Show only supportable Phase 1 facts:
- Session start/end and elapsed time.
- Capture coverage and recording gaps.
- Snoring candidate count and total candidate duration.
- Event timeline, confidence and clip playback.
- Recording/device/model status when useful.

Do not call elapsed recording time “total sleep time.” Do not report clinical sleep stages, oxygen saturation, respiratory effort or an apnea diagnosis.

## Out of scope
- REM/light/deep stage scoring.
- Medical diagnosis or definitive sleep-apnea screening.
- Heart rate, HRV or SpO2 without a supported external sensor.
- Stories, meditation, sound library and custom mixer.
- Stage-based smart alarm.
- Subscription gating and advanced cloud analytics.
- Continuous raw-audio upload.

## Suggested module boundaries
Adapt naming to the eventual application stack:
- `session`: state machine, lifecycle, recovery and metadata.
- `audio-capture`: native platform adapters and audio contract.
- `audio-processing`: resampling, preprocessing and quality checks.
- `snoring-detection`: model interface, inference and event post-processing.
- `recordings`: encrypted segment and event-clip lifecycle.
- `reports`: session aggregates.
- `permissions-consent`: permission, disclosure and revocation.
- `persistence`: local database, migrations and file manifest.
- `platform-monitoring`: battery, thermals, storage and interruption telemetry.

UI components must not own microphone capture logic.

## Minimum data model

### SleepSession
`id`, `user_id` (nullable for local-only), `status`, `started_at_utc`, `ended_at_utc`, `timezone_id`, hashed device/platform/OS/app metadata, consent version/time, coverage seconds, gap count, failure reason, timestamps.

### AudioSegment
`id`, `session_id`, start/end UTC, storage URI, codec, sample rate, channels, bit depth, checksum, encryption-key reference, retention state and capture status.

### AudioEvent
`id`, `session_id`, optional segment ID, event type, start/end UTC, duration ms, confidence, model name/version, review state (`unreviewed`, `confirmed`, `dismissed`, `uncertain`) and optional clip URI.

### SessionInterruption
`id`, `session_id`, start/end UTC, reason, recoverability and whether user-initiated.

Use UTC for storage and render using the session timezone. Keep audio out of event logs and analytics payloads.

## Acceptance criteria

### Functional
- Permission grant/revocation is reflected correctly.
- User can start, pause, resume, stop and delete sessions.
- Recording and local inference work without network.
- Event metadata is durably associated with the correct session.
- Clips can be played and deleted.
- Morning report totals reconcile with stored events and valid capture intervals.
- Gaps are visible and never fabricated.
- Session deletion removes its records and clips.

### Reliability
Test on representative physical iOS and Android devices, including locked-screen/overnight soak tests.
- Phone call, alarm, Bluetooth route change and headphone connect/disconnect.
- Process death, app restart, device reboot, low battery, low storage and permission revocation.
- Bounded queues and memory; no unbounded PCM buffering.
- Partial/corrupt segments are not marked complete.
- Recovery is idempotent and does not duplicate events.

### Detection quality
- Build speaker-, device- and environment-separated held-out data.
- Report per-class precision, recall, F1, false positives/hour and event-boundary tolerance.
- Agree numeric launch thresholds before release based on measured baselines.
- Do not tune thresholds on the final holdout set.

### Privacy and security
- Recording is visible and stoppable.
- Audio is encrypted at rest.
- No raw audio or secrets in logs.
- Local-only mode makes no network upload.
- Consent and end-to-end deletion are tested.

## Deliverables
1. Recording onboarding and consent flow.
2. Native iOS and Android capture adapters for declared support matrix.
3. Session state machine and interruption recovery.
4. Encrypted local audio segment store.
5. Snoring classifier interface and evaluated baseline.
6. Temporal event processing and timeline.
7. Clip playback, user labels and deletion.
8. Basic morning report.
9. Device, soak, privacy and model evaluation reports.
10. Runbook and known limitations.

## Exit gate

Do not broaden scope until physical-device acceptance tests pass, overnight capture is bounded and recoverable, snoring detection meets an agreed measured threshold, local-only mode is verified and no critical privacy/security defects remain.
