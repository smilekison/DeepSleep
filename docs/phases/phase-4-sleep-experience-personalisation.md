# Phase 4 — Sleep Experience & Personalisation

**Priority:** P2  
**Dependency:** Core tracking stable and session/report contracts versioned.  
**Goal:** Help users prepare for sleep and maintain routines without harming recording reliability.

## Scope

### Sound library
- Licensed white/pink/brown noise, rain, ocean, forest and ambience.
- Metadata for title, category, language, duration, source/licence and version.
- Streaming and optional offline download.
- Search, favourites and recently played.
- Accessible labels and content controls.

### Sound mixer
- Combine tracks with individual volume.
- Save, rename, duplicate and delete mixes.
- Prevent clipping; provide master volume, fade and sleep timer.
- Respect OS audio focus and interruption behaviour.
- Test simultaneous playback and microphone capture per device.
- If playback masks or degrades detection, warn the user and mark affected analysis intervals.

### Stories and relaxation
- Licensed bedtime stories and sleep music.
- Meditation and breathing exercises.
- Player progress, saved items and offline playback.
- No claim that content treats insomnia or a disorder.

### Alarm and schedule
- Bedtime/wake schedule.
- Reliable fixed-time alarm using native platform capabilities.
- Optional wake window only where OS scheduling and estimation are validated.
- Preserve the user's hard latest-wake deadline.
- Document force-stop, power-off and OS limitations.
- Do not rely on uncertain stage estimates to guarantee a smart alarm.

### Journal and personalisation
- Sleep and optional dream journal.
- User-selected goals and reminders.
- Favourites, custom routines and recommendation feedback.
- Export and deletion.

## Data additions
- `content_assets`, `content_licences`, `content_categories`.
- `playback_history`, `downloads`, `favourites`.
- `sound_mixes`, `sound_mix_items`.
- `alarms`, `sleep_schedules`, `reminders`.
- `journal_entries`, `dream_entries`, `user_preferences`.

## Acceptance criteria
- Shipped content has documented usage rights.
- Offline playback and deletion work.
- Mixing does not clip and volume behaviour is predictable.
- Playback/tracking coexistence is tested and degraded analysis disclosed.
- Alarms pass physical-device testing; limitations are documented.
- Journal and personalisation data can be exported/deleted.
- Recommendations remain non-diagnostic.

## Deliverables
1. Licensed content catalogue.
2. Player, downloads and favourites.
3. Custom mixer and sleep timer.
4. Stories, meditation and breathing content.
5. Native alarm and schedule management.
6. Journal and personalisation.

## Exit gate
Licensing, playback, tracking coexistence, alarm reliability and data-control tests pass on the supported device matrix.
