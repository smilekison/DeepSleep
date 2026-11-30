# Definition of Done

A feature is not complete because it works once on a developer's device.

## Engineering
- Clear module ownership and documented interfaces.
- No secrets, raw audio or sensitive payloads in logs.
- Typed, actionable errors and recovery where possible.
- Migrations have a recovery plan.
- Retries/recovery are idempotent.
- No unbounded memory, disk or queue growth.
- Accessibility and localisation considered.

## Testing
- Unit tests for domain calculations and state transitions.
- Integration tests for storage, event persistence and APIs.
- Native platform tests on physical devices.
- Failure-path tests for process termination and permission revocation.
- Regression tests for fixed defects.
- AI tests use held-out data and report per-class metrics.
- Performance, battery and thermal tests cover overnight use.

## Privacy and safety
- Permission and consent are explicit.
- Recording is visible and user-controllable.
- Retention and deletion are tested end-to-end.
- Upload occurs only for an explicitly enabled purpose.
- No unsupported medical claims.
- Estimates disclose uncertainty and data gaps.

## Release readiness
- Feature and limitations documented.
- Monitoring is available without collecting sensitive content.
- Rollback/disable path exists for models and remote features.
- Product owner accepts measured results against written criteria.
