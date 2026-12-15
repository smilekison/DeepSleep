# Feature acceptance

Only items with a "Done" status satisfy their criteria. "Code complete" means written and unit-tested where possible, not accepted.

## Snore response policy (P0.1) - Done
- Requires N consecutive qualifying windows; a single uncertain window never responds. ✔ (vectors)
- Cooldown, per-session maximum, quiet hours (including midnight wrap), no response while one is playing, none when paused/stopped/disabled/detection-only. ✔ (vectors)
- Stored preferences from before this change load unchanged. ✔ (`preferences.test.ts`)

## iOS native audio module (P0.2) - Code complete, NOT accepted
Missing for acceptance: Swift compiles; runs on an iPhone; background capture; interruption recovery; simultaneous capture + playback; 8-hour soak.

## Automatic response on iOS - Code complete, NOT accepted
- Ambient: needs device validation.
- Vibration: foreground only by design; background support is **not claimed**.
- Test-response: native API exists; UI intentionally not added until Android has the same API or the control is capability-gated.

## Android regression - NOT performed in this phase
Android Kotlin was not modified. Required before merge: CI APK build; then device checks from `DEVICE-TESTING-PLAN.md`.

## Open items
- **A-1** ~~Android persists encrypted audio even when retention is "process only".~~ Fixed in source (unverified on device).
- **A-2** ~~Android gate port, vibration, timeline entries.~~ Implemented in source (unverified: needs CI compile and handset test, including vibration with the screen locked).
- **U-1** Settings UI for response mode/tuning and a capability-gated test button.
- **I-1** Decide `.measurement` audio-session mode from device data.
