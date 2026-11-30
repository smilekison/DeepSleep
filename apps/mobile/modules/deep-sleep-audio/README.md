# DeepSleep native audio capture (Android foundation)

This local Expo module owns microphone capture on Android. It uses a microphone foreground service, a persistent notification, a fixed-size PCM read buffer and ten-second encrypted chunks written to app-private storage.

## Storage format

Each `.dsa` chunk contains the `DSA1` magic header, a 96-bit nonce and AES-256-GCM ciphertext. The key is generated and retained by Android Keystore. The chunk index and session ID are authenticated as additional data. A small atomically replaced JSON manifest records committed chunk names, lengths, durations and commit timestamps. PCM is never passed to JavaScript.

## Important limitations (not release-ready)

- Android implementation only. iOS remains unavailable until its AVAudioEngine adapter is implemented.
- This initial increment does not yet implement boot recovery, service restart reconciliation, storage quotas, retention deletion, key rotation, integrity verification/decryption, playback, or event emission.
- The service uses a fixed 16 kHz mono PCM format and ten-second chunks; battery, OEM background behaviour, thermal handling and real overnight reliability still require physical-device testing.
- If a write fails, the capture worker currently transitions to an interrupted state. The UI must surface that state; do not describe a session as complete unless the native snapshot says so.
- The manifest is metadata and is not itself encrypted. It contains no audio content or user speech.
