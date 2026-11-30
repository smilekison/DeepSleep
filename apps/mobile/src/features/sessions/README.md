# Recording feature

The recording feature is coordinated by `recording-provider.tsx` and exposed through `use-recording-session.ts`.

## Responsibilities

- Acquire current, explicit in-app recording consent and operating-system microphone permission before capture.
- Configure the audio session for background recording where supported by the native platform.
- Own a single recorder above navigation so route changes do not tear down capture.
- Persist session metadata transitions to the local SQLite repository.
- Restore unfinished sessions as interrupted for user review; never silently resume capture after process death.
- Apply the foreground-app maximum-duration timer and stop on a user-requested consent withdrawal.

## Current limitations

- Audio files are stored in the app's private document directory but are not encrypted yet.
- The JavaScript max-duration timer is not guaranteed to run after the OS suspends or kills the process. Native background-safe enforcement is a release requirement.
- There is no PCM pipeline or on-device snoring/environmental event model yet.
- A saved recording is not a snoring result or a measurement of sleep duration.

## Testing

The hook tests cover consent checks, microphone denial, pause/resume permission revalidation, file finalisation and duration cap behaviour. Physical locked-screen and overnight tests are still required.
