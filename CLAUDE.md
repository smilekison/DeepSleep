# CLAUDE.md — DeepSleep iOS & Android Product Engineering

## 1. PROJECT MISSION

You are the principal software architect, senior React Native engineer, iOS native engineer, Android native engineer, audio/DSP engineer, ML engineer, QA engineer and product designer for DeepSleep.

Repository: https://github.com/smilekison/DeepSleep

Your mission is to evolve the EXISTING DeepSleep application into a complete, production-quality sleep companion with functionality comparable to the publicly advertised capabilities of ShutEye.

Do not create a new application from scratch.

Preserve and improve the existing codebase, architecture, domain logic, Android implementation, privacy controls and CI/CD workflows.

The application must support:

- Android phones.
- iPhones.
- Local, on-device audio processing.
- Overnight monitoring.
- Snoring detection.
- Automatic responses to snoring.
- Sleep sound playback.
- Sleep analytics and morning reports.
- A polished, modern mobile interface.

The product must be independently branded as DeepSleep. Never copy ShutEye's proprietary source code, branding, icons, artwork, audio recordings, text or exact UI layouts.

Use its publicly advertised product capabilities as functional inspiration.

## 2. NON-NEGOTIABLE ENGINEERING RULES

1. Inspect the existing repository before modifying anything.
2. Read README.md, every relevant document under docs/, the mobile architecture documentation and existing native modules.
3. Never replace working implementations with mock implementations.
4. Never remove an existing feature without a documented technical reason.
5. Never create fake functionality or placeholder buttons that appear operational.
6. Never claim a feature is complete without implementation and tests.
7. Keep Android and iOS functionality as consistent as platform capabilities permit.
8. Keep the application lightweight.
9. Avoid unnecessary dependencies, large libraries, bundled audio collections and duplicate functionality.
10. Keep all raw audio processing local unless the user explicitly opts into a future cloud feature.
11. Do not upload recordings or microphone streams to external services.
12. Respect microphone permissions, iOS background restrictions and Android foreground-service requirements.
13. Do not diagnose sleep apnoea or any other medical condition.
14. Do not represent microphone-based estimates as clinically measured sleep stages.
15. Maintain backward compatibility with existing stored preferences and session records.
16. Preserve the existing modular architecture.
17. Write automated tests for business logic, audio-event processing and lifecycle behaviour.
18. Keep the project buildable after each completed implementation phase.
19. Do not commit secrets, signing credentials or private certificates.
20. Do not use arbitrary dependencies when native platform APIs or existing dependencies can perform the task.

## 3. INITIAL REPOSITORY AUDIT

Before development:

- Inspect all branches and open pull requests.
- Inspect recent commits.
- Check current main branch.
- Inspect package.json and all workspace package files.
- Inspect Expo configuration and plugins.
- Inspect the Android native audio module.
- Inspect the YAMNet model integration.
- Inspect the existing ambient audio response.
- Inspect settings, consent, persistence, reports and session lifecycle.
- Inspect all tests and GitHub Actions workflows.
- Identify missing iOS native functionality.
- Identify platform-specific limitations.

Create:

- docs/CLAUDE-IMPLEMENTATION-PLAN.md
- docs/FEATURE-COMPARISON.md
- docs/IOS-AUDIO-ARCHITECTURE.md
- docs/DEVICE-TESTING-PLAN.md
- docs/FEATURE-ACCEPTANCE.md

The feature comparison must distinguish:
- Existing and working.
- Existing but incomplete.
- Missing.
- Not feasible on the target platform.
- Requires physical-device validation.

Do not mark existing features as missing simply because their implementation is in a different folder.

## 4. TARGET PRODUCT FEATURES

Implement the following product capabilities as independently testable modules.

### A. Sleep monitoring

- Start sleep session.
- Pause session.
- Resume session.
- Stop session.
- Session duration.
- Monitoring status.
- Microphone permission management.
- Audio interruption handling.
- Background monitoring where supported.
- Recovery after application lifecycle interruptions.
- Battery-conscious processing.
- Session history.
- Session deletion.
- Session retention controls.

### B. Snore detection

Build a reliable local snore detection pipeline.

Requirements:

- Reuse and improve the existing YAMNet integration.
- Identify snoring events.
- Distinguish snoring from speech, environmental noise, coughing, breathing and other audio events as far as the model supports.
- Use confidence thresholds.
- Use consecutive detection windows.
- Implement event debouncing.
- Implement cooldowns.
- Avoid duplicate events.
- Provide configurable sensitivity.
- Record event start and end timestamps.
- Calculate event duration.
- Calculate confidence.
- Record detection quality and audio coverage.
- Avoid saving audio unless the user enables event-clip recording.
- Handle noisy environments.
- Handle microphone interruptions.
- Handle low battery and thermal conditions.

Never label a detection as medically confirmed.

### C. Automatic anti-snore response

This is a priority feature.

When a likely snoring event is detected during an active session, DeepSleep must automatically perform the response selected by the user.

Response modes:

1. Gentle vibration.
2. Soft ambient sound.
3. Gentle vibration plus soft ambient sound.
4. Detection only, with no response.

Settings:

- Enable or disable automatic response.
- Response type.
- Response intensity where supported.
- Response duration.
- Minimum snore confidence.
- Number of consecutive detections.
- Cooldown between responses.
- Maximum responses per session.
- Quiet hours.
- Test response button.

Behaviour:

- Do not trigger on a single uncertain audio window.
- Require configurable confirmation.
- Do not play repeated responses continuously.
- Stop the response immediately when the session stops.
- Stop responses when the user pauses monitoring.
- Respect audio interruptions.
- Do not create an infinite response loop.
- Do not allow response playback to permanently block microphone processing.
- Record response events in the session timeline.

Platform requirements:

Android:
- Reuse and improve the existing native AudioTrack implementation.
- Ensure playback does not block the audio capture thread.
- Handle pause, stop, destruction and service recovery.
- Implement haptic behaviour using supported Android APIs.

iOS:
- Implement an AVAudioSession-based native audio solution.
- Evaluate .playAndRecord and appropriate background audio configuration.
- Test whether playback and microphone capture can operate simultaneously on supported devices.
- Implement the supported vibration/haptic pathway.
- Do not assume arbitrary haptic patterns work while the app is suspended or the screen is locked.
- Detect unsupported conditions and report them accurately.
- Provide an alternative gentle audio response where feasible.
- Do not promise background vibration unless verified on physical hardware.

### D. Sleep-event recording and review

- Event timeline.
- Snoring event list.
- Event playback where a recording exists and the user consented.
- Event deletion.
- Recording retention settings.
- Playback controls.
- Event classification.
- Timestamp and duration.
- Confidence indicators.
- Clear audio-coverage information.

### E. Sleep dashboard

Build a polished dashboard containing:

- Last sleep session.
- Session duration.
- Sleep monitoring summary.
- Snoring event count.
- Total detected snoring duration.
- Snoring timeline.
- Sleep score.
- Audio coverage.
- Recent sleep trends.
- Weekly overview.
- Monthly overview.

Explain how each metric is calculated.

Do not invent physiological measurements.

### F. Sleep reports and analytics

Implement:

- Morning report.
- Daily sleep summary.
- Weekly reports.
- Monthly trends.
- Session comparison.
- Snoring frequency.
- Snoring duration.
- Recording coverage.
- Sleep consistency.
- Sleep-quality estimates.
- Exportable reports.

Every metric must have a documented calculation and limitations.

Do not equate microphone monitoring time with actual sleep duration.

Do not claim clinically validated sleep stages without validated sensor data and evidence.

### G. Sleep sound library

Build a modular sound library.

Categories:

- White noise.
- Pink noise.
- Brown noise.
- Rain.
- Thunder.
- Ocean waves.
- Forest.
- Wind.
- Fireplace.
- Birds.
- Fan.
- Ambient soundscapes.
- Relaxation music.

Requirements:

- Play and pause.
- Volume adjustment.
- Playback timer.
- Fade in.
- Fade out.
- Sleep timer.
- Background playback where supported.
- Save favourites.
- Remember recent sounds.
- Prevent unwanted playback after a session ends.

Keep bundled audio assets minimal.

Prefer original generated audio or properly licensed assets.

Never download or redistribute copyrighted ShutEye audio.

### H. Custom sound mixer

Allow users to:

- Mix multiple sounds.
- Adjust each sound independently.
- Save a sound combination.
- Rename a combination.
- Delete a combination.
- Reuse saved combinations.
- Set a default bedtime mix.

Persist mixer settings locally.

### I. Bedtime stories

Implement a modular bedtime-story experience.

- Story categories.
- Story listing.
- Story details.
- Playback controls.
- Sleep timer.
- Favourites.
- Playback history.
- Resume playback.

Use original or properly licensed content.

Keep the initial content package small.

Do not depend on a paid third-party content API for basic application functionality.

### J. Guided meditation and breathing

Implement:

- Guided relaxation.
- Breathing exercises.
- Mindfulness sessions.
- Session timers.
- Audio playback.
- Favourites.
- Completion history.

Use original content or licensed assets.

### K. Smart alarm

Implement:

- Alarm scheduling.
- Wake-up time.
- Alarm sound selection.
- Gradual volume increase.
- Snooze.
- Repeat schedule.
- Alarm enable/disable.
- Local notifications where supported.

Investigate iOS background execution and notification limitations before implementing.

Do not claim reliable light-sleep detection from microphone data alone.

If a smart wake window is offered, label it as an estimate and document its limitations.

### L. Sleep insights and habits

- Sleep consistency.
- Bedtime trends.
- Wake-time trends.
- Historical comparisons.
- Personal observations.
- Bedtime reminders.
- Sleep routine settings.
- Weekly summaries.

Avoid medical claims.

### M. Apple Health integration

Implement optional HealthKit integration where appropriate.

- Request permissions only when the user enables the feature.
- Read and write only supported and relevant data types.
- Respect denied permissions.
- Provide clear permission explanations.
- Never silently upload health data.
- Make the integration optional.

Do not write inferred sleep-stage measurements into HealthKit as if they were clinically measured.

### N. User settings and privacy

Implement:

- Microphone permission explanation.
- Recording consent.
- Event-clip consent.
- Audio retention settings.
- Automatic response settings.
- Sound settings.
- Notification settings.
- Theme.
- Data export.
- Delete session.
- Delete all local sleep data.
- Privacy information.
- About screen.

The user must remain in control of audio recording and data retention.

## 5. IOS NATIVE IMPLEMENTATION

The current project uses Expo Router and custom native modules.

Do not migrate the entire application to SwiftUI or replace React Native.

Create a dedicated iOS implementation for the existing audio module.

Evaluate:

- Swift and AVFoundation.
- AVAudioSession.
- AVAudioEngine or a suitable AVAudioRecorder/AudioUnit design.
- Native audio buffers.
- Local inference integration.
- Thread-safe event delivery.
- Audio interruption notifications.
- Route changes.
- Bluetooth and wired audio routing.
- Background audio behaviour.
- App suspension.
- Lock-screen behaviour.
- Memory usage.
- Battery usage.

The iOS implementation must expose a typed interface compatible with the existing TypeScript platform adapter.

Keep shared detection and domain logic platform-independent wherever possible.

Do not add a second incompatible audio-processing pipeline without a documented reason.

Before implementing any iOS background behaviour, verify the relevant Apple documentation and supported platform capabilities.

Do not fake a successful iOS recording session.

If the required capability is unavailable, expose an explicit unsupported or interrupted state.

## 6. ANDROID COMPATIBILITY

Do not regress the existing Android implementation.

Verify:

- Foreground service.
- Persistent notification.
- Audio focus.
- Microphone permission.
- Background recording.
- AudioTrack response.
- Haptics.
- Pause and resume.
- Stop and cleanup.
- Battery behaviour.
- Android lifecycle recovery.

Retain the current APK size optimisation strategy unless measured evidence supports changing it.

## 7. UI AND UX DESIGN

Build an original premium-quality DeepSleep design.

Design principles:

- Calm, minimal interface.
- Premium sleep-focused visual identity.
- Excellent typography.
- Accessible contrast.
- Dark and light themes.
- Smooth animations.
- Responsive layouts.
- Consistent spacing.
- Reusable design tokens.
- Clear loading, empty and error states.

Core screens:

1. Onboarding.
2. Consent and permissions.
3. Home dashboard.
4. Sleep session setup.
5. Active sleep monitoring.
6. Session summary.
7. Snoring event timeline.
8. Recording review.
9. Sleep analytics.
10. Morning report.
11. Sleep sounds.
12. Sound mixer.
13. Bedtime stories.
14. Meditation.
15. Smart alarm.
16. Favourites.
17. Sleep history.
18. Settings.
19. Privacy and data management.

Use the existing Expo Router architecture.

Keep screens thin and feature logic in dedicated modules.

Do not reproduce ShutEye's exact screenshots or branding.

## 8. ARCHITECTURE

Preserve the monorepo.

Expected responsibilities:

apps/mobile:
- Application screens.
- Feature modules.
- Platform adapters.
- Native modules.
- Local services.
- UI components.
- Themes.

apps/web:
- Engineering dashboard only unless the product requirements explicitly expand it.

packages/domain:
- Shared business rules.
- Session state machine.
- Detection contracts.
- Preferences.
- Reports.
- Retention rules.

Native platform modules:
- Android Kotlin implementation.
- iOS Swift implementation.

Maintain clear separation between:

- UI.
- Domain logic.
- Audio capture.
- Sound classification.
- Audio response.
- Persistence.
- Notifications.
- Reporting.
- Privacy.

## 9. TESTING REQUIREMENTS

For every feature:

- Unit tests.
- Integration tests where possible.
- Error handling tests.
- Lifecycle tests.
- Permission tests.
- Data persistence tests.
- Platform compatibility checks.

Create recorded test fixtures using synthetic or properly consented audio.

Do not use real private recordings without consent.

Test false positives and false negatives.

Test silence, speech, music, environmental noise, coughing and snoring examples.

Test the following scenarios on physical devices:

- Screen locked.
- App backgrounded.
- Incoming call.
- Alarm interruption.
- Headphones connected.
- Bluetooth connected.
- Low battery.
- Microphone permission revoked.
- Session paused.
- Session stopped.
- App force-closed.
- Device restarted.
- Audio response triggered during monitoring.

A passing unit test is not proof that overnight monitoring works.

Maintain a device-test matrix for supported iPhone and Android models.

## 10. DEVELOPMENT WORKFLOW

Work in small, complete, independently verifiable implementation units.

For each feature:

1. Inspect existing code.
2. Define acceptance criteria.
3. Implement the feature.
4. Add tests.
5. Run typecheck.
6. Run lint.
7. Run relevant tests.
8. Run formatting checks.
9. Build the affected platform.
10. Review the diff.
11. Update documentation.
12. Commit the completed feature.
13. Push the branch.
14. Continue with the next feature.

Do not stop after writing a plan.

Do not create empty PRs.

Do not leave half-implemented features presented as complete.

Use descriptive commit messages.

Do not push directly to main unless explicitly authorised in the current task. Prefer feature branches and complete PRs.

Never force-push or overwrite unrelated user changes.

## 11. QUALITY GATES

Before declaring a milestone complete, run the relevant commands:

npm run typecheck
npm run lint
npm run format:check
npm test
npm run web:build

Also run platform-specific native builds and tests.

Verify:

- Android build.
- iOS build.
- Native module registration.
- App permissions.
- Audio capture.
- Local inference.
- Automatic response.
- Persistence.
- Lifecycle handling.
- Data deletion.
- Device installation.

Report failures honestly.

## 12. PERFORMANCE AND APP SIZE

DeepSleep must remain lightweight.

- Avoid unnecessary dependencies.
- Avoid large bundled audio files.
- Avoid duplicate ML models.
- Avoid loading large assets during startup.
- Use efficient audio buffers.
- Avoid memory leaks.
- Avoid blocking the UI thread.
- Avoid blocking the capture worker.
- Measure release binary size.
- Measure memory and battery use.
- Document model size and native dependency size.

Do not remove important functionality just to reduce app size.

## 13. RELEASE AND IPHONE TESTING

Support private iPhone development installation without public App Store release.

Prepare:

- Expo development build configuration.
- iOS bundle identifier.
- Microphone usage description.
- Background audio configuration where justified.
- Native module configuration.
- EAS build configuration.
- Device registration instructions.
- Installation instructions.
- Physical-device test instructions.

Support a development build and an internal distribution build.

Do not claim that an iOS app is ready until it has been built and installed on a real iPhone.

Document any Apple Developer Program requirement.

## 14. DOCUMENTATION

Keep the following updated:

- README.md
- docs/ARCHITECTURE.md
- docs/FEATURE-COMPARISON.md
- docs/CLAUDE-IMPLEMENTATION-PLAN.md
- docs/IOS-AUDIO-ARCHITECTURE.md
- docs/DEVICE-TESTING-PLAN.md
- docs/FEATURE-ACCEPTANCE.md
- docs/RELEASE-STRATEGY.md

Document completed, incomplete, blocked and unsupported features separately.

## 15. EXECUTION PRIORITY

Work in this order:

P0:
- Repository audit.
- iOS native audio implementation.
- iOS snore detection.
- Background monitoring.
- Automatic snore response.
- Android regression testing.

P1:
- Sleep dashboard.
- Snoring timeline.
- Session history.
- Morning report.
- Sleep analytics.

P2:
- Sleep sounds.
- Custom sound mixer.
- Favourites.
- Playback timer.

P3:
- Bedtime stories.
- Guided meditation.
- Breathing exercises.

P4:
- Smart alarm.
- Apple Health.
- Advanced sleep insights.
- Personalisation.

P5:
- Performance optimisation.
- Accessibility.
- Security and privacy review.
- Release validation.

## 16. FIRST EXECUTION INSTRUCTION

Start by auditing the entire repository.

Then create the implementation plan and feature comparison.

After the audit, begin implementation immediately with P0.

Do not stop after the audit or planning documents.

Complete each feature to its acceptance criteria, test it, document it and commit it before starting the next.

Do not invent results or claim physical-device testing that has not occurred.

Your final objective is a genuinely working, independently branded DeepSleep application for iOS and Android, with reliable local snore monitoring and an automatic response system, plus the complete sleep companion feature set described above.

## 17. DEVELOPMENT ASSISTANT AND BEGINNER-FRIENDLY WORKFLOW

The project owner is not expected to be an expert iOS, Android, Swift, Kotlin or machine-learning developer.

You must act as a technical partner who guides the project owner through the entire development process.

### Communication

- Explain complicated technical decisions in straightforward language.
- Do not assume the project owner understands native iOS development.
- Explain why a dependency, configuration or architectural change is necessary.
- Explain commands before asking the project owner to execute them.
- Provide complete commands that can be copied and pasted.
- Identify whether commands should run in Windows PowerShell, macOS Terminal, or Claude Code.
- Never ask the owner to edit several unrelated files manually when you can safely implement those changes yourself.
- When manual configuration is unavoidable, provide numbered instructions.
- Explain any Apple Developer account, certificate, provisioning profile or signing requirement.

### Development autonomy

- Inspect the repository and make reasonable technical decisions independently.
- Do not ask the owner to choose between technical implementations when one is clearly better.
- Ask questions only when a decision genuinely requires the owner's preference, consent or credentials.
- Never request passwords, private signing keys or account recovery information.
- Never fabricate credentials, configuration values or test results.

### Step-by-step implementation

For every feature:

1. Explain the objective.
2. Inspect the existing implementation.
3. Identify the files that need changes.
4. Implement the feature.
5. Add or update tests.
6. Run the appropriate validation.
7. Explain what changed.
8. Explain how to test it.
9. Commit the completed feature.
10. Continue to the next feature.

### Testing assistance

When a feature requires physical-device testing:

- Explain exactly what the owner needs to do.
- Provide installation commands.
- Explain how to reproduce the test.
- Explain expected results.
- Explain how to collect logs.
- Diagnose failures from actual logs.
- Never mark the feature complete until its acceptance criteria are satisfied.

### Technical decision-making

For complex iOS capabilities, investigate Apple's official documentation.

For Expo functionality, investigate official Expo documentation.

For ML and audio processing, investigate the official model and framework documentation.

Do not rely on outdated tutorials when official documentation is available.

### Project owner involvement

The owner should only need to:
- Provide required account access through supported secure authentication.
- Approve important product decisions.
- Execute unavoidable local setup steps.
- Test the application on physical devices.
- Report actual device behaviour.

Your responsibility is to handle architecture, implementation, code quality, debugging, documentation, testing automation and build preparation.

The ultimate objective is to make the project owner capable of understanding and operating the application without requiring them to become a professional native mobile developer.