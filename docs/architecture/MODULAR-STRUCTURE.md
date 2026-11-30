# Modular Application Architecture

## Workspace boundaries

- `apps/mobile`: Expo app, navigation, screen composition, application services and platform-specific integration.
- `apps/web`: Next.js dashboard for product progress, release evidence and architecture visibility.
- `packages/domain`: pure business rules shared by mobile and web. No React Native, Expo, Next.js, file-system or database dependencies.
- `docs`: product contracts, security/privacy decisions and operational runbooks.

## Mobile feature structure

```text
apps/mobile/src/
  app/                 providers, navigation and error boundaries
  features/
    onboarding/        disclosures, permission flow and readiness
    sessions/          start, pause, resume, stop and history
    events/             event timeline, labels and audio playback
    reports/            morning report and session aggregates
    settings/           retention, privacy and accessibility
  platform/
    audio/              native recorder bridge and status events
    storage/            secure keys, encrypted files and database
    notifications/      recording status and local reminders
  services/             use-case orchestration and dependency wiring
  components/           shared mobile UI primitives
  theme/                tokens, typography and spacing
  test/                 fixtures and test utilities
```

Each feature owns its screen components, hooks/view models, application use cases, schemas and tests. Cross-feature rules remain in `packages/domain`; platform capabilities remain behind typed interfaces.

## Native capture boundary

Microphone ownership and background execution belong to native platform code. React components must not own a recorder, PCM loop, or long-duration timer. A user action calls a typed application service, which validates consent and readiness before requesting native capture. The native service persists the session manifest and returns committed-chunk and interruption events.

## Web progress dashboard

The dashboard is an operator/developer workspace, not the sleep analysis UI. It has independent routes, layout, reusable components, and a feature catalogue. It must never consume or display raw audio or production user sleep data.

## Dependency direction

Presentation -> application services -> domain contracts.
Platform adapters implement ports defined at the application boundary.
The domain package must remain deterministic and independently unit-testable.
