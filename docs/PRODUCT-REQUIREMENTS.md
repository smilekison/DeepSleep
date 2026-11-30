# Product Requirements and Non-Goals

## Vision
DeepSleep helps users understand overnight sleep-related sounds, starting with dependable recording and snoring-event review. It prioritises trustworthy evidence, transparent estimates and privacy.

## Primary Phase 1 journey
1. User reads the recording disclosure.
2. User grants microphone permission and gives session consent.
3. User checks device readiness and starts a session.
4. Native service captures audio under supported OS constraints.
5. Local inference identifies snoring candidates.
6. App stores event metadata and optional encrypted clips.
7. User completes the session and reviews the timeline/report.
8. User can confirm, dismiss, play or delete candidate events and recordings.

## Principles
- Reliability before feature breadth.
- Offline-first by default.
- Visible, consensual and stoppable recording.
- User control over retention.
- Explainable results with confidence and limitations.
- Recording duration is not sleep duration.
- Audio detection is not medical diagnosis.

## Phase 1 success measures
- Session-start success rate.
- Session completion and recovery rate.
- Capture coverage and gap rate.
- Crash/interruption rate.
- Battery and thermal impact over overnight sessions.
- Snoring precision, recall, F1 and false positives/hour.
- Event playback success rate.
- User correction/dismissal rate.
- Local-only operation and deletion verification.

Set numeric launch targets after baseline measurement on the declared device matrix.

## Initial non-goals
- Clinical sleep-stage scoring.
- Sleep-apnea diagnosis or definitive screening.
- Oxygen, airflow or respiratory-effort measurement.
- Full wellness content library.
- Social community.
- Subscription gating of core recording.
- Mandatory account or cloud connection for local tracking.

## Terms
- **Audio event:** model output for a sound class.
- **Candidate event:** prediction not yet user-confirmed.
- **Confirmed event:** user-reviewed event.
- **Capture coverage:** time with valid audio capture.
- **Recording duration:** elapsed capture time, not sleep duration.
- **Sleep estimate:** algorithmic estimate with uncertainty, not clinical measurement.
