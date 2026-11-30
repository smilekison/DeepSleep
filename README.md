# DeepSleep

DeepSleep is a privacy-first, cross-platform sleep sound tracking application. Phase 1 focuses on reliable overnight audio capture, snoring-candidate review and a factual morning report.

## Implementation status

The Phase 1 implementation is in progress. The current foundation includes:
- Strict TypeScript configuration and quality scripts.
- A tested session lifecycle state machine.
- Versioned, purpose-specific recording consent.
- Audio-event review and model-provenance contracts.
- Morning-report aggregation that distinguishes elapsed time from captured time.
- A typed native audio-capture bridge boundary.
- A privacy and data-governance baseline.

**Not yet implemented:** native iOS/Android capture, encrypted segment persistence, on-device inference, event-clip playback, full session recovery and complete user flows. The current UI deliberately reports native capture as unavailable until platform implementations are added. Do not use this build to record real sleep sessions.

## Product principles

- Local-first and offline-capable.
- No raw-audio upload, cloud backup or research reuse in Phase 1.
- Recording begins only after clear disclosure, explicit consent, OS permission and a deliberate start action.
- Native platform code owns microphone lifecycle; React Native UI never owns a long-running audio loop.
- No diagnosis, medical-grade accuracy, sleep-stage or apnea claims.
- Event detections are candidates until reviewed by the user.

## Requirements

- Node.js 20 or later.
- Android Studio and Android SDK for Android development.
- Xcode on macOS or hosted macOS CI for iOS builds and signing.
- Physical iPhone and Android devices for recording validation.

## Development

```bash
npm install
npm run typecheck
npm run lint
npm run format:check
npm test -- --coverage
```

The shared TypeScript foundation is being established first. Native project scaffolding and platform capture implementations are the next engineering milestone.

## Documentation

- [Phase 1 specification](docs/phases/phase-1-overnight-tracking-snoring.md)
- [Cross-platform release strategy](docs/RELEASE-STRATEGY.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Privacy and data governance](docs/PRIVACY-AND-DATA-GOVERNANCE.md)
- [Product requirements](docs/PRODUCT-REQUIREMENTS.md)
- [Definition of Done](docs/DEFINITION-OF-DONE.md)
