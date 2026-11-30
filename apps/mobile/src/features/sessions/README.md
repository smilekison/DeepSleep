# Sessions feature

Owns the user-facing session lifecycle and screen orchestration.

The screen may call application services and display native status, but must never own the microphone loop, chunk writer, long-duration timer or encryption key. Session transitions and invariants belong in the shared domain package. Native capture is injected through the typed port in the platform layer.
