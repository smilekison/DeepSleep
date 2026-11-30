# Native audio adapter contract

The TypeScript `NativeCapturePort` is a boundary only. This directory is not yet backed by a production Swift/Kotlin recorder.

Implementation requirements:

- Native code owns microphone activation, background service/session configuration and lifecycle.
- Recording is user-initiated and requires a current, versioned consent record.
- Persist every committed chunk and a durable manifest before emitting success.
- Use bounded buffers and back-pressure. Never buffer a full night of PCM.
- Report interruptions, gaps, low storage, route changes and recoverable failures.
- Stop must be idempotent, must prevent silent restart and must finalise the segment manifest.
- A status event is not proof that audio data was durably committed; expose last committed timestamp/checksum in snapshots.
- Physical-device 8-hour soak and failure-injection testing are mandatory.
