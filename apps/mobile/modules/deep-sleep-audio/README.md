# DeepSleep Android native audio module

Android capture is owned by a local Expo module and microphone foreground service. PCM is read into bounded ten-second buffers and is never passed to JavaScript.

## Chunk format
- 16 kHz, mono, signed 16-bit little-endian PCM.
- AES-256-GCM authenticated encryption using a random 96-bit nonce and an Android Keystore key.
- Session ID and chunk index are authenticated as additional data.
- The file starts with the \`DSA1\` marker followed by nonce and authenticated ciphertext.
- A local manifest records committed chunk metadata.

## Release gates
Android is the first platform; iOS must fail closed until its AVAudioEngine adapter exists. The native service must pass Gradle compilation, pause/stop race tests, process-interruption tests, storage-capacity tests and an overnight physical-device soak with battery/thermal measurements before production claims. Retention, verified deletion, integrity verification and iOS remain independent release gates.
