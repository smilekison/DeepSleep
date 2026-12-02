# Platform adapters

Platform code isolates operating-system functionality behind small typed interfaces. Feature screens and application services should not call React Native or Expo native APIs directly when a platform adapter can own that integration.

The Android microphone recorder and classifier are implemented in the local Expo module at `apps/mobile/modules/deep-sleep-audio`. Its TypeScript bridge lives in `src/platform/audio`; its native service, model runner, and encrypted storage remain in Kotlin.