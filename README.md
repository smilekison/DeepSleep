# DeepSleep

A privacy-conscious sleep tracking application. The first priority is reliable overnight tracking and snoring detection—not secondary wellness features.

## Five implementation phases

| Phase | Focus | Main outcome |
|---|---|---|
| 1 | Overnight Tracking & Snoring MVP | Reliable offline session capture, snoring candidates, event clips and morning report |
| 2 | Audio Intelligence & Sleep Analytics | Expanded sound classes, noise analysis, corrections and multi-night trends |
| 3 | Sleep Estimation & Personalised Insights | Qualified sleep/wake estimates, optional sensors and explainable insights |
| 4 | Sleep Experience & Personalisation | Sounds, mixer, stories, meditation, alarms and journaling |
| 5 | Production, Integrations & Scale | Security, privacy, health integrations, subscriptions, observability and release readiness |

**Critical path:** Complete Phase 1 acceptance and exit criteria before broadening feature scope.

## Documents

- [Phase 1 — Overnight Tracking & Snoring MVP](docs/phases/phase-1-overnight-tracking-snoring.md)
- [Phase 2 — Audio Intelligence & Sleep Analytics](docs/phases/phase-2-audio-intelligence-analytics.md)
- [Phase 3 — Sleep Estimation & Personalised Insights](docs/phases/phase-3-sleep-estimation-insights.md)
- [Phase 4 — Sleep Experience & Personalisation](docs/phases/phase-4-sleep-experience-personalisation.md)
- [Phase 5 — Production, Integrations & Scale](docs/phases/phase-5-production-integrations-scale.md)
- [Architecture principles](docs/ARCHITECTURE.md)
- [Product requirements](docs/PRODUCT-REQUIREMENTS.md)
- [Definition of Done](docs/DEFINITION-OF-DONE.md)

## Principles

- Overnight capture must work offline.
- Use native iOS and Android audio lifecycle APIs; do not rely on JavaScript timers for long-running recording.
- On-device inference by default; cloud upload is optional and consent-driven.
- Store event clips and metadata separately; do not silently upload or retain a full night's raw audio.
- Distinguish recording duration from estimated sleep duration.
- Phone-microphone analysis cannot diagnose sleep apnea, measure SpO2/EEG or establish clinical sleep stages.
- Evaluate event-level precision, recall, false positives per hour, battery, thermals and recovery on physical devices.

## Status

Planning baseline only. These documents define intended implementation; they do not claim any functionality is already implemented or clinically validated.
