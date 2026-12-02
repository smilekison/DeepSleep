# Sessions feature

The recording feature is split into a provider, public context contract, shared state types, and consumer hook:

- `recording-provider.tsx`: lifecycle orchestration and durable session hydration.
- `recording-context.ts`: typed feature context and action contract.
- `recording-types.ts`: status and snapshot domain types.
- `use-recording-session.ts`: small consumer hook.

The provider delegates operating-system microphone permission checks to `platform/permissions`, native recording to `platform/audio`, and metadata persistence to `services/session-store`. It owns no raw audio bytes.
