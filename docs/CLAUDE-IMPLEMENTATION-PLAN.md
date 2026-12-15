# DeepSleep implementation plan

Governing document: `CLAUDE.md`. Status values are honest: **Implemented** means code and automated tests exist; nothing here is "working on iOS" until it has run on a physical iPhone (see `DEVICE-TESTING-PLAN.md`).

## Audit summary (2026-12-15, branch `main` at `e104fa1`)

- Monorepo: `apps/mobile` (Expo 58, Expo Router, React Native 0.88), `apps/web` (engineering dashboard), `packages/domain` (session state machine, consent, retention, preferences, morning report, event review).
- Only one branch (`main`) and no open pull requests; PRs #5-#9 merged. CI: `quality.yml`, `monorepo-quality.yml`, `build-android-apk.yml` (arm64, minified, signature and application-id verification).
- Android: Kotlin Expo module with a microphone foreground service, `AudioRecord` capture (16 kHz mono), MediaPipe YAMNet classification, AES-256-GCM chunk files (Android Keystore key), event metadata, opt-in ambient response via `AudioTrack` created off the capture thread.
- iOS: **no native module existed.** `expo-module.config.json` listed Android only, `app.json` had no `ios.bundleIdentifier`, and the TypeScript adapter returned "unavailable".
- No `package-lock.json`; a fresh `npm install` failed once with a transient `ETARGET` for `@babel/helpers` and succeeded with `--prefer-online`.

### Findings that need decisions or follow-up

1. **Android always writes encrypted audio chunks**, regardless of `rawAudioRetentionDays` (default `0` = "process only"). `CLAUDE.md` rule: avoid saving audio unless enabled. The iOS module follows the rule (chunks only when `setAudioRetention(true)`); Android parity (item **A-1**) is now **implemented in source** (P0.5): chunks are written only when `setAudioRetention(true)`; otherwise PCM is classified and discarded while coverage metadata still advances. Behaviour change for Android users: no encrypted audio is kept unless retention is enabled. Unverified on a device.
2. Android response behaviour is hard-coded (ambient only, two windows, 10-minute cooldown, 20 s) and is not recorded on the session timeline. Item **A-2** is now implemented in source (P0.5): Kotlin `SnoreResponseGate` checked against the shared vectors, vibration, and `snore_response` timeline entries. The default minimum score is now 0.35 per window (was 0.25 event threshold + 2 frames), as defined by the shared defaults.
3. The Android `getSnapshot` trusts persisted prefs; process death is reported by the service `onDestroy` only. iOS handles it with a process token.
4. No formatter run on existing files; `format:check` status on `main` was not verified in this audit.

## Phases

| Phase | Scope | Status |
|---|---|---|
| P0.1 | Shared response policy in `packages/domain` + conformance vectors | Implemented, tested (TypeScript) |
| P0.2 | iOS native module (capture, YAMNet via TFLite, encrypted store, response player, lifecycle) | Implemented, **not compiled or run** (no macOS here) |
| P0.3 | iOS build configuration (bundle id, EAS profiles, plugin, CI) | Implemented, CI job unverified until it runs |
| P0.4 | Adapter capabilities, response settings sync, timeline entries | Implemented, TypeScript typechecked |
| P0.5 | Android: gate port, haptics, retention parity (A-1, A-2), capabilities, response test, sync-before-start | Implemented in source; **not compiled** (no JDK/Android SDK in the authoring environment). CI runs `:deep-sleep-audio:testDebugUnitTest` plus the APK build; treat as unverified until that run is green and a handset is tested |
| P0.6 | Settings UI for response mode/tuning + test button | Next (needs both native sides, or capability-gated) |
| P0.7 | Physical-device validation (iPhone and Android) | Blocked on devices and an Apple Developer account |
| P1 | Dashboard, timeline, history, morning report, analytics | Not started (basic report and history exist) |
| P2-P5 | Sounds, mixer, stories, meditation, alarm, HealthKit, polish | Not started |

## Architecture decisions

- **One pipeline per platform, one policy.** Raw PCM must not reach JavaScript, so detection runs natively. The decision policy lives in `packages/domain/src/detection/snore-response.ts`; Kotlin and Swift are ports checked by the same JSON vectors (`snore-response.vectors.json`).
- **iOS inference runtime:** MediaPipe Tasks has no audio classifier for iOS, so iOS uses the TensorFlow Lite interpreter (`TensorFlowLiteSwift ~> 2.17`) with the **same** `yamnet.tflite` (SHA-256 `4d8b4a53…584faf`, 4,126,810 bytes). Class labels are read from the model's embedded metadata; the "Snoring" index (38) is not hard-coded. No second model is bundled.
- **Backward compatibility:** `snoreResponseEnabled` stays the master switch; new tuning lives in `snoreResponse` and defaults to the first Android release's behaviour. Stored preferences without it parse unchanged.
