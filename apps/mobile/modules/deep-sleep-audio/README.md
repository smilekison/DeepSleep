# DeepSleep Android native audio module

Android capture is owned by a local Expo module and microphone foreground service. PCM is read into bounded ten-second buffers and is never passed to JavaScript.

## Chunk format
- 16 kHz, mono, signed 16-bit little-endian PCM.
- AES-256-GCM authenticated encryption using a random 96-bit nonce and an Android Keystore key.
- Session ID and chunk index are authenticated as additional data.
- The file starts with the \`DSA1\` marker followed by nonce and authenticated ciphertext.
- A local manifest records committed chunk metadata.

## Release gates
Android is the first platform. The iOS module (`ios/`) is implemented but **not yet built or run on a device**; it must stay behind the device-validation gates in `docs/DEVICE-TESTING-PLAN.md`. The native service must pass Gradle compilation, pause/stop race tests, process-interruption tests, storage-capacity tests and an overnight physical-device soak with battery/thermal measurements before production claims. Retention, verified deletion, integrity verification and iOS remain independent release gates.

## iOS module (`ios/`)
Swift Expo module: `AVAudioEngine` microphone tap converted to 16 kHz mono, YAMNet via the TensorFlow Lite interpreter (same model file and SHA-256 as Android; labels are read from the model's embedded metadata), encrypted chunks only when audio retention is enabled, a separate playback engine for the anti-snore response, and persisted state that reports a terminated process as `interrupted`. See `docs/IOS-AUDIO-ARCHITECTURE.md`.

The pure-Swift core (`ios/Core`) is covered by XCTest vectors shared with the TypeScript domain package: run `swift test` in `ios/` on macOS.
