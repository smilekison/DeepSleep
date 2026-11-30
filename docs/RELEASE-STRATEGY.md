# DeepSleep — Cross-Platform Initial Release Strategy

**Constraints:** One iPhone and one Android phone available now; no owned Mac; low budget.

## Recommended stack
- React Native + TypeScript for shared UI, navigation and domain-facing screens.
- Swift native module using AVAudioSession/AVAudioEngine for iOS capture.
- Kotlin native module using AudioRecord and a microphone foreground service for Android capture.
- SQLite/local transactional metadata plus encrypted app-private audio segments.
- On-device inference; no backend is required for the Phase 1 core.

The native layer owns capture and durable session state. JavaScript sends typed start/pause/resume/stop commands and receives status/events; it must not own the microphone loop.

## Build without owning a Mac
1. Develop shared code and Android on the current workstation.
2. Run lint, type-check, unit tests and Android builds on Linux CI.
3. Build/sign iOS using Xcode Cloud when configured, or short macOS GitHub-hosted runner jobs.
4. Use AWS EC2 Mac only for occasional interactive debugging or a task hosted CI cannot do. EC2 Mac uses a Dedicated Host with a 24-hour minimum allocation, so it is not the default low-cost option. Check region availability and current pricing before launching, schedule a single block and release it after the minimum window.
5. Install the signed build on the real iPhone; simulator success is not overnight-device evidence.

## Implementation order
1. Lock supported OS versions, React Native version, typed native bridge and audio format contract.
2. Build shared onboarding, consent, session UI, history, event timeline and report screens.
3. Implement Android capture and validate foreground-service rules on the physical Android phone.
4. Implement iOS capture and validate AVAudioSession interruptions/background behaviour on the physical iPhone using hosted macOS builds.
5. Implement chunked encrypted storage, checksums, recoverable manifests, deletion and offline-only operation.
6. Add the snoring model behind a feature flag; evaluate it on a speaker/device/environment-separated holdout set.
7. Complete closed testing, store disclosures, privacy policy and staged rollout.

## Test strategy
Every change: TypeScript lint/type-check/unit tests, session state-machine tests, persistence/checksum/deletion tests, audio preprocessing fixtures and Android build. iOS-affecting changes also require macOS CI build/test.

On both physical phones test 30-minute capture and an 8-hour locked-screen soak. Inject calls, alarms, Bluetooth changes, lock/unlock, app backgrounding, process kill, reboot, low storage, low battery, thermal load and microphone permission revocation. Verify session recovery, explicit gaps, no duplicate events, playback, deletion and network-disabled operation.

The owner's two phones are the alpha baseline only. Before general public availability, expand to at least five physical devices per platform across hardware and OS versions. If that matrix is not available, keep the release in a limited beta and state the tested-device limitations.

## Cost guardrails
- No always-on AWS Mac and no paid backend for Phase 1.
- No raw-audio cloud upload, cloud inference, subscription system or paid analytics.
- Keep macOS CI limited to iOS build/test jobs; use Linux for routine CI.
- Require explicit approval before enabling paid cloud resources; set budget alerts where available.

## Release decisions
Phase 1 gates are defined in [the Phase 1 specification](phases/phase-1-overnight-tracking-snoring.md). A recorder that passes capture/privacy gates but whose model fails detection quality may ship only as a recording-and-review MVP with detection disabled or clearly marked experimental, subject to store review. Internal engineering gates are not official store requirements or medical standards; passing them does not guarantee store approval.
