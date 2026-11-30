# Modular repository structure

```text
apps/
  mobile/                 Expo Router / React Native product app
    src/app/              Route entry points (screens only)
    src/features/         Feature-owned UI and orchestration
    src/platform/         Native platform adapters
    src/services/         Persistence, consent, preferences and notifications
    src/theme/            Shared visual tokens and hooks
  web/                    Next.js engineering progress workspace
    src/app/              Route composition
    src/components/       Shared layout, dashboard and UI primitives
    src/features/         Capability-oriented modules
    src/lib/              Presentation helpers
packages/
  domain/                 Platform-independent TypeScript rules
    src/session/          Session lifecycle and state machine
    src/events/           Sound event contracts and review rules
    src/privacy/          Consent and retention rules
    src/reports/          Coverage-aware report aggregation
    src/settings/         Validated user preferences
docs/                     Product, architecture, privacy and release standards
.github/workflows/        Quality and installable Android build automation
```

## Dependency direction

Screens depend on feature orchestration and service interfaces. Platform adapters implement capture and persistence contracts. Shared domain code remains independent of React Native, Next.js, operating system APIs and storage vendors. The web workspace does not import mobile UI or user session data.

## Feature completion

Each feature is delivered as a coherent module with tests and a detailed commit. A feature is only complete when it has automated coverage and, where hardware is involved, documented device evidence. No release claim is made from source code alone.
