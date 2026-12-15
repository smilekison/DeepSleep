# Device testing plan

A passing unit test is not proof that overnight monitoring works. Nothing in this file has been executed yet; the results column is intentionally empty.

## Apple setup you need (once)

1. A Mac with Xcode, **or** EAS cloud builds (`npm install --global eas-cli`, then `eas login`).
2. An Apple Developer Program membership (paid) to install on a physical iPhone. Free accounts cannot use internal distribution.
3. Register the iPhone: `eas device:create` and follow the prompts (run in a terminal on any computer).
4. Build: `eas build --profile development --platform ios` (run from `apps/mobile`). Install from the link EAS prints.
5. Start Metro: `npm run dev:mobile` from the repository root, open the dev build on the phone.

Collect logs: connect the phone to a Mac, open Console.app, select the iPhone, filter on `DeepSleep`; or Xcode → Window → Devices and Simulators → Open Console.

## Matrix (fill per device)

| Scenario | Expected | iPhone model / iOS | Android model / OS | Result |
|---|---|---|---|---|
| Start, 5 min, stop | Status recording → completed; capturedSeconds ≈ elapsed | | | |
| Screen locked 30 min | Still recording; capturedSeconds keeps advancing | | | |
| App backgrounded | Same | | | |
| Incoming call during session | Status interrupted, then recording after the call (iOS: only if `shouldResume`) | | | |
| Alarm/timer rings | Interrupted then resumed or clear reason | | | |
| Wired / Bluetooth headphones connect | Built-in mic preferred; capture continues | | | |
| Low Power Mode / low battery | Capture continues; note drain per hour | | | |
| Microphone permission revoked mid-session | Explicit failure, no silent "recording" | | | |
| Pause / resume | Microphone indicator off while paused | | | |
| Force-quit app | Next launch reports interrupted with reason | | | |
| Device restart | Same | | | |
| Play a snoring sample near the phone | Event created; response after N windows | | | |
| Response while capture running | Capture keeps going; no gap beyond a few buffers | | | |
| Response with screen locked (ambient) | Plays | | | |
| Response with screen locked (vibration) | **Unknown.** Record exactly what happens | | | |
| 8-hour overnight run | Battery %, thermal state, gap count, memory | | | |

## Detection quality (synthetic and consented audio only)

Run silence, speech, music, rain/fan noise, coughing and snoring samples from a speaker at 30-60 cm. Record false positives and false negatives per class. Do not use private recordings without consent.
