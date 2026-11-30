import type { Status } from '@/components/ui/status-pill';

export interface PhaseOneFeature {
  id: string; name: string; description: string; category: string;
  status: Status; evidence: string; priority: 'P0' | 'P1';
}

export const phaseOneFeatures: PhaseOneFeature[] = [
  { id: 'workspace', name: 'Modular monorepo workspace', description: 'Separated mobile, web and shared domain workspaces.', category: 'Foundation', status: 'in-progress', evidence: 'Workspace source has been structured; full dependency install and runtime verification remain.', priority: 'P0' },
  { id: 'dashboard', name: 'Web project dashboard', description: 'Overview, searchable progress, release gates, architecture and privacy pages.', category: 'Product tooling', status: 'in-progress', evidence: 'Page and component source committed; Next.js build and browser QA remain.', priority: 'P0' },
  { id: 'domain', name: 'Shared Phase 1 domain package', description: 'Sessions, consent, retention, events and morning report contracts.', category: 'Foundation', status: 'in-progress', evidence: 'Pure TypeScript modules moved into packages/domain; test/build wiring still required.', priority: 'P0' },
  { id: 'mobile-shell', name: 'Modular mobile app shell', description: 'Expo Router navigation with dedicated consent, session, report and settings pages.', category: 'Mobile UX', status: 'in-progress', evidence: 'Screen source exists; native workspace build not yet validated.', priority: 'P0' },
  { id: 'consent', name: 'Purpose-specific recording consent', description: 'Explicit, versioned, withdrawable consent stored using platform secure storage.', category: 'Privacy', status: 'in-progress', evidence: 'Shared validation and SecureStore adapter added; lifecycle and migration tests remain.', priority: 'P0' },
  { id: 'session', name: 'Session lifecycle state machine', description: 'Prepare, record, pause, interrupt, recover, finalise and delete.', category: 'Recording', status: 'in-progress', evidence: 'Shared transition model and unit tests added; durable state repository not implemented.', priority: 'P0' },
  { id: 'android-capture', name: 'Android background recording', description: 'Microphone foreground service, notification, AudioRecord and interruption handling.', category: 'Native capture', status: 'not-started', evidence: 'Expo audio config declares background capability; custom recorder reliability and handset validation are pending.', priority: 'P0' },
  { id: 'ios-capture', name: 'iOS background recording', description: 'AVAudioSession/AVAudioEngine and supported background recording behaviour.', category: 'Native capture', status: 'not-started', evidence: 'Expo config declares audio background mode; physical iPhone validation remains mandatory.', priority: 'P0' },
  { id: 'audio-store', name: 'Encrypted audio segment storage', description: 'Bounded chunks, authenticated encryption, checksums and recoverable manifest.', category: 'Storage', status: 'not-started', evidence: 'No ciphertext store, chunk writer or durable manifest yet.', priority: 'P0' },
  { id: 'metadata-store', name: 'Local metadata database', description: 'Transactional sessions, event metadata, migrations and deletion lifecycle.', category: 'Storage', status: 'not-started', evidence: 'Expo SQLite dependency included; repositories, schema and migrations remain.', priority: 'P0' },
  { id: 'preprocessing', name: 'Audio preprocessing', description: 'Validated PCM, bounded chunk pipeline, resampling and signal quality checks.', category: 'Audio intelligence', status: 'not-started', evidence: 'No DSP pipeline or preprocessing fixtures committed.', priority: 'P0' },
  { id: 'snoring-model', name: 'On-device snoring inference', description: 'Versioned model interface, licensed data and temporal event processing.', category: 'Audio intelligence', status: 'not-started', evidence: 'No model or independently evaluated dataset committed.', priority: 'P0' },
  { id: 'event-review', name: 'Event review and correction', description: 'Candidate labels, confidence, confirm/dismiss/uncertain and audit history.', category: 'Events', status: 'in-progress', evidence: 'Shared event contract and validation exist; screen and persistence are pending.', priority: 'P0' },
  { id: 'clip-playback', name: 'Encrypted event clip playback', description: 'Optional pre/post-roll clips, playback and user deletion.', category: 'Events', status: 'not-started', evidence: 'Requires secure clip lifecycle and player UI.', priority: 'P0' },
  { id: 'morning-report', name: 'Morning report', description: 'Session elapsed time, actual coverage, gaps and candidate event summary.', category: 'Reports', status: 'in-progress', evidence: 'Shared aggregation and preview screen exist; real session data and visual timeline are pending.', priority: 'P0' },
  { id: 'history', name: 'Session history', description: 'Night list, details, search/filter and deletion.', category: 'Sessions', status: 'not-started', evidence: 'No persistence-backed screens yet.', priority: 'P1' },
  { id: 'readiness', name: 'Device readiness checks', description: 'Permission, storage, battery, microphone route and placement guidance.', category: 'Onboarding', status: 'not-started', evidence: 'No live hardware checks implemented.', priority: 'P0' },
  { id: 'recovery', name: 'Interruption and crash recovery', description: 'Call, alarm, route, process death and low-storage state reconciliation.', category: 'Reliability', status: 'not-started', evidence: 'State transitions defined; recovery service and tests pending.', priority: 'P0' },
  { id: 'retention', name: 'Retention and deletion controls', description: 'Short local retention, whole-session deletion and verified derivative cleanup.', category: 'Privacy', status: 'in-progress', evidence: 'Policy constants and expiry utility exist; deletion executor is absent.', priority: 'P0' },
  { id: 'offline', name: 'Offline-only operation', description: 'Core capture, inference, review and report without network connectivity.', category: 'Reliability', status: 'needs-validation', evidence: 'No backend dependency is planned; runtime offline test is pending.', priority: 'P0' },
  { id: 'diagnostics', name: 'Privacy-safe diagnostics', description: 'Optional minimal diagnostics without audio, identifiers or sensitive content.', category: 'Operations', status: 'not-started', evidence: 'No diagnostics SDK selected or configured.', priority: 'P1' },
  { id: 'accessibility', name: 'Accessibility and localisation baseline', description: 'Screen-reader labels, contrast, scalable type and language-ready strings.', category: 'Quality', status: 'not-started', evidence: 'A few app actions have accessibility labels; full audit pending.', priority: 'P1' },
  { id: 'device-test', name: 'Physical device and overnight validation', description: '8-hour locked-screen soak, interruption injection, memory, battery and thermals.', category: 'Testing', status: 'not-started', evidence: 'No overnight run evidence recorded.', priority: 'P0' },
  { id: 'store-readiness', name: 'Store policy and legal readiness', description: 'Privacy notices, Data safety/App Privacy, permissions, bystander and market review.', category: 'Release', status: 'not-started', evidence: 'Draft documents exist; controller details/legal sign-off required.', priority: 'P0' },
];

export const releaseGates = [
  { id: 'capture', name: 'Capture reliability', description: 'Locked-screen overnight capture and explicit gap reporting.', status: 'not-started' as Status },
  { id: 'privacy', name: 'Privacy and deletion', description: 'Consent, encryption, retention and verified deletion.', status: 'in-progress' as Status },
  { id: 'model', name: 'Snoring model quality', description: 'Independent speaker/device/environment holdout evaluation.', status: 'not-started' as Status },
  { id: 'recovery', name: 'Interruption recovery', description: 'Process death, calls, low power/storage and route changes.', status: 'not-started' as Status },
  { id: 'store', name: 'Store and legal review', description: 'Policy disclosures and market-specific legal approval.', status: 'not-started' as Status },
  { id: 'accessibility', name: 'Accessibility', description: 'Screen-reader and visual accessibility tests.', status: 'not-started' as Status },
];
