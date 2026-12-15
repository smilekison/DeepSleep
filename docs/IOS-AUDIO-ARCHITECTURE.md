# iOS audio architecture

Status: **written, not yet compiled or run.** This sandbox has no macOS/Xcode. Everything below the "Verified" heading is the only part tested.

## Components (`apps/mobile/modules/deep-sleep-audio/ios`)

| File | Role |
|---|---|
| `DeepSleepAudioModule.swift` | Expo bridge; same function names as Android plus `getCapabilities`, `setSnoreResponseSettings`, `testSnoreResponse`, `setAudioRetention` |
| `CaptureController.swift` | Session lifecycle, `AVAudioSession`, `AVAudioEngine` tap, interruptions, route changes, state persistence |
| `YamnetClassifier.swift` | TensorFlow Lite interpreter, one 975 ms window (15,600 float samples) per inference, one thread |
| `Core/SoundEventTracker.swift` | Window scores → debounced events (port of the Android thresholds) |
| `Core/SnoreResponseGate.swift` | Response decision policy (port of the shared TypeScript policy) |
| `Core/ModelLabels.swift` | Reads class labels from the model's appended ZIP metadata |
| `ResponsePlayer.swift` | Separate `AVAudioEngine` for brown-noise playback; CoreHaptics for vibration |
| `SessionStore.swift` | Encrypted chunks (AES-GCM, Keychain key), manifest, event JSON, deletion |

## Audio session

`.playAndRecord`, mode `.default`, options `[.defaultToSpeaker, .mixWithOthers]`, preferred sample rate 16 kHz, built-in microphone preferred. `.defaultToSpeaker` is required or playback uses the earpiece. `.mixWithOthers` lets a user's own sleep-sound app continue. The `audio` entry in `UIBackgroundModes` is declared by the config plugin and by `expo-audio`.

Not yet decided (needs measurement): `.measurement` mode (less automatic gain, may suit snore detection better), and whether speaker output feeding back into the microphone degrades detection while a response plays. Both are device-test items.

## Capture path and threading

Tap callback (audio thread) → bounded `AVAudioConverter` conversion to 16 kHz mono Int16 → `queue.async` to the serial capture queue → optional chunk buffer, 975 ms windowing, classification, event tracking, response gate. If the queue backlog exceeds 64 buffers, new buffers are dropped and counted as a gap; the audio thread never blocks. Playback starts on a separate global queue and its own engine, so it cannot stall capture.

## Response behaviour

- Decision: `SnoreResponseGate` (consecutive windows, confidence, quiet hours, active-response guard, cooldown, per-session maximum).
- Ambient: low-passed brown noise loop, volume = intensity × 0.6, stops at the configured duration, on pause, stop, interruption and on any write failure.
- Vibration: CoreHaptics pulses, **foreground only**. While the app is not active the response is skipped and the timeline records why. Background vibration is not claimed; it is a device-validation item.
- Every response writes a `snore_response` entry (`started`, `ended` or `skipped` with the reason).

## Lifecycle

| Event | Behaviour |
|---|---|
| Interruption began | Stop response, flush, tear down engine, status `interrupted` |
| Interruption ended with `shouldResume` | Reactivate session, restart engine, gap count +1, status `recording` |
| Interruption ended without `shouldResume` | Stays `interrupted`, reason asks the user to tap Resume |
| Route change / engine configuration change / media services reset | Rebuild engine and tap, gap +1; on failure `interrupted` |
| Pause | Stops engine (microphone indicator off) and response, flushes events |
| App terminated / device restarted mid-session | Next snapshot reports `interrupted` with an explicit reason (process token mismatch) |

## Privacy

PCM never reaches JavaScript. Audio is stored only if retention is enabled; chunks are AES-256-GCM encrypted with a 256-bit Keychain key (`AfterFirstUnlockThisDeviceOnly`), written with `completeUntilFirstUserAuthentication` protection so overnight writes work while locked, and excluded from backups.

## Verified so far

- TypeScript policy and vectors: Jest.
- Model: SHA-256 and size match the plugin pins; label file is an uncompressed ZIP entry; "Snoring" is index 38 of 521; the `ModelLabels` ZIP-offset algorithm was validated with an equivalent Python reader.

## Not verified (honest list)

Swift compilation; pod resolution of `TensorFlowLiteSwift ~> 2.17`; interpreter tensor shapes at runtime; simultaneous capture and playback; background capture while locked; interruption recovery; CoreHaptics behaviour; battery and thermal cost.
