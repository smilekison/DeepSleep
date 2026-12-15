# Feature comparison (DeepSleep vs publicly advertised sleep-companion capabilities)

Capabilities of commercial sleep apps are used as functional inspiration only. No code, branding, audio or layouts are copied.

Legend: **E** existing and implemented (not re-verified on hardware by this audit) · **I** existing but incomplete · **M** missing · **N** not feasible on the target platform · **V** requires physical-device validation.

| Capability | Android | iOS | Notes |
|---|---|---|---|
| Start / pause / resume / stop session | E, V | Implemented, V | iOS code unbuilt |
| Microphone permission + consent | E | E (shared JS) | Native checks permission again |
| Foreground service + notification | E | N (not applicable) | iOS uses the `audio` background mode |
| Background / screen-locked monitoring | E, V | Implemented, V | iOS depends on active `.playAndRecord` session; not proven |
| Interruption handling (calls, alarms) | I | Implemented, V | Android: read-error only |
| Recovery after process death | I | Implemented (process token), V | |
| On-device snore detection (YAMNet) | E | Implemented, V | Same model both platforms |
| Confidence threshold, consecutive windows, cooldown, max per session, quiet hours | I (hard-coded subset) | Implemented via shared gate | Android port implemented in source (A-2), CI/device verification pending |
| Detection quality / audio coverage per event | M | I (`coverage` per event) | |
| Response: soft ambient sound | E | Implemented, V | |
| Response: vibration | M | I, V (foreground only; background **not claimed**) | CoreHaptics is not relied on while backgrounded |
| Response: vibration + ambient, detection only | M | Implemented | |
| Test response button | M | Native API implemented; **no UI yet** | Not shown until it can be real |
| Response events on timeline | M | Implemented (`snore_response`) | |
| Event review (confirm/dismiss/unsure) | E | Implemented | |
| Event-clip recording + playback | M | M | Consent plumbing absent |
| Session history, deletion, retention | E (7 days) | E (shared JS) | |
| Morning report, PDF/CSV export | I | I (shared JS) | |
| Dashboard, trends, score | M | M | P1 |
| Sleep sounds, mixer, stories, meditation | M | M | P2-P3 |
| Smart alarm | M | M | iOS background limits to be investigated first (P4) |
| Apple Health | N (Android) | M | P4, opt-in only |
| Sleep-stage detection from microphone | N | N | Not clinically valid; will not be claimed |
| Apnoea / medical diagnosis | N | N | Explicitly out of scope |
