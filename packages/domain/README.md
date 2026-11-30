# @deepsleep/domain

Pure, platform-independent business rules used by the mobile app and tests.

## Modules

- `session`: session status, commands and transition invariants.
- `privacy`: recording consent validation and retention calculations.
- `events`: event schema, model provenance and user review state.
- `reports`: factual session aggregation.

No React, React Native, Expo, Next.js, native modules, database, filesystem, analytics or network imports are allowed here.

## Testing

Tests should be deterministic and use fixed timestamps/fixtures. Native lifecycle and filesystem behaviour belongs in platform adapter integration tests.
