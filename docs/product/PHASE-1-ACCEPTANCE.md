# DeepSleep Phase 1 — acceptance criteria

## Product boundary

DeepSleep is an adult sleep companion. It records agreed ambient audio locally and, once an evaluated on-device classifier is integrated, presents candidate snoring and environmental sound events for user review. It is not a medical device and does not diagnose sleep apnoea, sleep stages or other disorders.

The mobile app is the product. The web app is an engineering progress console and must never receive audio or personal sleep-session data.

## Phase 1 capability groups

| Group | Acceptance evidence |
| --- | --- |
| Onboarding and consent | Clear purpose, bystander notice, explicit consent version, withdrawal path and microphone permission denial path |
| Recording lifecycle | Manual start, pause, resume, stop, one active session, visible state, durable metadata and recoverable failures |
| Background capture | Locked-screen overnight tests on supported Android devices, foreground service notification, documented interruptions and capture coverage |
| Limits and scheduling | Persisted maximum duration; native/background-safe enforcement; optional schedule; manual start remains default |
| Audio storage | Per-session authenticated encryption, key material protected by platform keystore/keychain, integrity manifest, bounded segment size and deletion tests |
| Sound intelligence | On-device-only model, documented model licence, reproducible preprocessing, model version and class map, confidence, thresholds and temporal event grouping |
| Sound evaluation | Labelled and licensed evaluation corpus; participant/device/room-disjoint validation; confusion matrix, recall, precision, calibration and battery/thermal results |
| Event review | Candidate events show time, category and confidence; user can confirm, dismiss or mark uncertain; edits are persisted |
| Optional clips | Off by default; explicit opt-in; encrypted clip; bounded pre/post-roll; retention and delete actions verified |
| Reports | Distinguish elapsed session duration, actual audio capture coverage, gaps, unavailable data and candidate detections; never label recording duration as sleep duration |
| History and trends | Seven-day local history; nightly and weekly aggregates use coverage-aware denominators and indicate missing nights |
| Export | User-triggered local PDF and CSV with privacy disclosure and no automatic sharing |
| Settings | Device theme, maximum duration, raw audio retention, clip opt-in/retention, history, reminders and English-first localisation-ready strings |
| Reliability | Calls, audio route changes, permission revocation, process death, low storage and battery/thermal limits tested |
| Privacy | No account, analytics or remote audio; deletion includes audio, clips, manifests, database rows and temporary files |
| Accessibility | Screen-reader navigation, dynamic type, contrast, touch targets and reduced-motion review |
| Release | Signed Android package and iOS TestFlight archive built from tagged commit; supported OS/device matrix, privacy notice and market-specific legal review |

## Evidence policy

- Source code or a documentation page alone is not completion evidence.
- Unit tests verify deterministic rules; integration tests verify adapters and database behaviour.
- Native behaviour requires physical-device evidence, including locked-screen capture and an overnight soak.
- Detection quality requires held-out evaluation. Never substitute volume thresholds or unvalidated generic sound labels for a snoring detector.
- Every report distinguishes missing data from zero events.
- The progress workspace derives completion only from accepted evidence and keeps blocked / needs-validation states explicit.

## Non-goals

No clinical sleep staging, diagnosis, oxygen saturation, airflow measurement, voice identification, transcription, speaker identification or cloud model inference in Phase 1.
