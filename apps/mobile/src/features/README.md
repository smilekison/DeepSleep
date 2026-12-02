# Feature-first mobile structure

Each feature owns its screens and user workflows. Expo Router routes in `src/app` are thin entry points. Feature modules may use shared UI, services, platform adapters, theme tokens, and `@deepsleep/domain`; services and platform adapters must never depend on feature screens.

## Current features

- `consent`: recording disclosure and consent capture.
- `sessions`: recording controls, recovery, and lifecycle provider.
- `history`: local session browsing, event summaries, and deletion.
- `reports`: session details, sound-event review, and PDF/CSV export.
- `settings`: preferences, local notifications, and privacy controls.

Add feature-local `components/`, `hooks/`, `services/`, and tests as each feature grows. Promote UI to `src/components/` only when it is genuinely reused.