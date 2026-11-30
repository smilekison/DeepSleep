# Architecture Principles

These are proposed boundaries. Validate concrete frameworks and infrastructure against the actual client, operating systems and device requirements before implementation.

## Layers
1. Mobile presentation and navigation.
2. Native services for microphone, background execution, notifications, sensors and secure storage.
3. Domain services for sessions, events, reports, consent and retention.
4. On-device inference with a versioned model contract.
5. Optional backend for identity, synchronisation and consented cloud services.
6. PostgreSQL for structured records and encrypted object storage for optional retained clips.

## Critical recording boundary
Microphone capture belongs in native iOS/Android modules, not UI component lifecycles, browser APIs or JavaScript timers. The UI talks to a persistent native session service through a typed interface. Platform interruptions are explicit state-machine events.

## Data flow
```text
Native microphone
  -> bounded PCM chunk buffer
  -> format validation / resampling
  -> local preprocessing
  -> on-device snoring inference
  -> temporal event post-processing
  -> encrypted local segment/clip store
  -> durable session/event metadata
  -> morning report aggregation
  -> optional consented synchronisation
```

## Suggested module boundaries
- `app`: navigation, screens and view models.
- `domain`: entities, state machines, use cases and contracts.
- `platform/audio`: native capture adapters.
- `audio-processing`: chunking, resampling, preprocessing and quality.
- `ml`: model interfaces, runtime adapters and post-processing.
- `features/sessions`: session UI/orchestration.
- `features/events`: timeline, labels and clip playback.
- `features/reports`: nightly summaries and trends.
- `storage`: local database, encrypted files and migrations.
- `backend`: optional API, auth, sync and cloud retention.
- `observability`: privacy-safe diagnostics and performance metrics.

## Decisions required before implementation
- Supported iOS/Android versions and minimum device capability.
- Cross-platform framework versus native UI.
- Exact audio format and model input contract.
- Model runtime, dataset and licence.
- Local database and encryption/key management.
- Default audio retention and user controls.
- Cloud provider/region and data residency.
- Overnight duration and battery budget.

## Reliability patterns
Bounded queues, back-pressure, atomic segment commits, checksums, idempotent recovery, explicit state machine, versioned migrations and model provenance.

## Privacy
No raw audio upload by default. Cloud upload, backup and research use require separate informed choices. Never log raw audio, access tokens, secrets or direct personal identifiers.


## Low-budget cross-platform build strategy

- Shared UI and application logic: React Native + TypeScript.
- iOS microphone engine: Swift AVAudioSession/AVAudioEngine native module.
- Android microphone engine: Kotlin AudioRecord plus a microphone foreground service and notification, declared for the targeted Android API.
- Native code owns the session lifecycle and durable segment manifest; the JS bridge exposes typed commands/status only.
- Develop shared code and Android on the existing workstation. Use Linux CI for lint, tests and Android builds.
- Use Xcode Cloud when the App Store Connect/Apple Developer setup is available; otherwise use short macOS hosted-runner jobs for iOS build/sign/test.
- AWS EC2 Mac is technically possible but is a costly fallback for interactive debugging: it is a Dedicated Host with a 24-hour minimum allocation. Avoid an always-on instance; check region pricing before launch.
- Phase 1 defaults to local encrypted storage and on-device inference. No backend, continuous audio upload, paid analytics or cloud AI is required for the core MVP.
