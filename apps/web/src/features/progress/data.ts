import type { Status } from '@/components/ui/status-pill';

export interface PhaseOneFeature {
  id: string;
  name: string;
  description: string;
  category: string;
  status: Status;
  evidence: string;
  priority: 'P0' | 'P1';
  /** Optional source references for implementation or validation evidence. */
  evidenceLinks?: readonly { label: string; href: string }[];
}

export const phaseOneFeatures: PhaseOneFeature[] = [
  { id: 'workspace', name: 'Modular monorepo workspace', description: 'Separated mobile, web and shared domain workspaces.', category: 'Foundation', status: 'in-progress', evidence: 'Workspace source has been structured; full dependency install and runtime verification remain.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/d9f20f0cf0b8f3e0b20ed06a0e75c06284e747d0' }] },
  { id: 'dashboard', name: 'Web project dashboard', description: 'Overview, searchable progress, release gates, architecture and privacy pages.', category: 'Product tooling', status: 'in-progress', evidence: 'Page and component source committed; Next.js build and browser QA remain.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/0a83d6a303e5af6b3caabd6951e738a73145950b' }] },
  { id: 'domain', name: 'Shared Phase 1 domain package', description: 'Sessions, consent, retention, events and morning report contracts.', category: 'Foundation', status: 'in-progress', evidence: 'Pure TypeScript modules exist; quality pipeline is being wired.', priority: 'P0' },
  { id: 'mobile-shell', name: 'Modular mobile app shell', description: 'Expo Router consent, session, report, settings and history pages.', category: 'Mobile UX', status: 'in-progress', evidence: 'Route screens exist; native workspace build remains to be validated.', priority: 'P0' },
  { id: 'consent', name: 'Purpose-specific recording consent', description: 'Explicit, versioned, withdrawable consent stored securely.', category: 'Privacy', status: 'in-progress', evidence: 'SecureStore consent adapter and disclosure exist; lifecycle QA remains.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/6985bf0cf748b360b1b45e098cc7b879a1d7c7d0' }] },
  { id: 'session', name: 'Session lifecycle state machine', description: 'Prepare, record, pause, interrupt, recover, finalise and delete.', category: 'Recording', status: 'in-progress', evidence: 'Domain state machine and recorder flow are present; recovery coverage remains.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/15d5646533a5aa58716ccbfee3335d68ef28c543' }] },
  { id: 'android-capture', name: 'Android background recording', description: 'Reliable locked-screen microphone capture and interruption reporting.', category: 'Native capture', status: 'in-progress', evidence: 'expo-audio recorder and background permission configuration are wired; handset soak testing remains.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/15d5646533a5aa58716ccbfee3335d68ef28c543' }] },
  { id: 'ios-capture', name: 'iOS background recording', description: 'AVAudioSession-compatible background recording behaviour.', category: 'Native capture', status: 'needs-validation', evidence: 'Audio background mode is configured; signed physical iPhone testing is required.', priority: 'P0' },
  { id: 'audio-store', name: 'Encrypted audio segment storage', description: 'Authenticated encryption, checksums and recoverable audio manifest.', category: 'Storage', status: 'not-started', evidence: 'Audio is currently stored as a local file; encryption is not implemented.', priority: 'P0' },
  { id: 'metadata-store', name: 'Local metadata database', description: 'Transactional sessions, event metadata, migrations and deletion lifecycle.', category: 'Storage', status: 'in-progress', evidence: 'SQLite session metadata store and seven-day history query are committed; migration and deletion coverage remain.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/6086ef79fd0f23855fd9f4f636b285807ff26071' }] },
  { id: 'preprocessing', name: 'Audio preprocessing', description: 'Validated PCM, bounded chunk pipeline, resampling and signal quality checks.', category: 'Audio intelligence', status: 'not-started', evidence: 'No PCM pipeline or DSP fixtures are integrated.', priority: 'P0' },
  { id: 'snoring-model', name: 'On-device snoring inference', description: 'Versioned model interface, licensed data and temporal event processing.', category: 'Audio intelligence', status: 'not-started', evidence: 'No classifier is connected; a recording is not a snoring detection result.', priority: 'P0' },
  { id: 'event-review', name: 'Event review and correction', description: 'Confirm, dismiss or mark candidate sound events uncertain.', category: 'Events', status: 'not-started', evidence: 'Domain event types exist; inference, persistence and review UI are incomplete.', priority: 'P0' },
  { id: 'clip-playback', name: 'Optional event clip playback', description: 'Encrypted pre/post-roll clips with explicit opt-in and deletion.', category: 'Events', status: 'not-started', evidence: 'No secure clip writer or review player is integrated.', priority: 'P0' },
  { id: 'morning-report', name: 'Coverage-aware morning report', description: 'Elapsed session time, actual capture coverage, gaps and candidate events.', category: 'Reports', status: 'in-progress', evidence: 'Basic session metadata screen exists; detailed coverage and event views are incomplete.', priority: 'P0' },
  { id: 'history', name: 'Seven-day session history', description: 'A local list of recent completed and interrupted sessions.', category: 'Sessions', status: 'in-progress', evidence: 'SQLite-backed history route and query are committed; device QA remains.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/6086ef79fd0f23855fd9f4f636b285807ff26071' }] },
  { id: 'readiness', name: 'Device readiness checks', description: 'Permission, storage, battery and microphone readiness guidance.', category: 'Onboarding', status: 'not-started', evidence: 'No live hardware readiness checks are implemented.', priority: 'P0' },
  { id: 'recovery', name: 'Interruption and crash recovery', description: 'Calls, process death, low storage and route changes.', category: 'Reliability', status: 'in-progress', evidence: 'Latest session restores as interrupted; audio recovery and process-death tests remain.', priority: 'P0' },
  { id: 'retention', name: 'Retention and deletion controls', description: 'Configurable local retention and verified deletion of recordings and derivatives.', category: 'Privacy', status: 'not-started', evidence: 'Preference values exist but cleanup worker and deletion verification are missing.', priority: 'P0' },
  { id: 'offline', name: 'Offline-only operation', description: 'Capture, inference, review and reports without network access.', category: 'Reliability', status: 'needs-validation', evidence: 'No backend is planned; airplane-mode runtime tests remain.', priority: 'P0' },
  { id: 'accessibility', name: 'Accessibility and localisation baseline', description: 'Screen-reader labels, scalable type, contrast and string catalogue.', category: 'Quality', status: 'not-started', evidence: 'Some controls are labelled; full audit and localisation extraction remain.', priority: 'P1' },
  { id: 'device-test', name: 'Physical device and overnight validation', description: 'Locked-screen soak, interruptions, battery and thermal measurements.', category: 'Testing', status: 'not-started', evidence: 'No overnight test evidence is recorded.', priority: 'P0' },
  { id: 'store-readiness', name: 'Store and legal readiness', description: 'Policy disclosures, bystander awareness and market-specific legal review.', category: 'Release', status: 'not-started', evidence: 'Draft policy artefacts exist; legal review and store evidence remain.', priority: 'P0' },
  { id: 'scheduled-start', name: 'Optional scheduled session start', description: 'Manual start by default with optional local scheduling.', category: 'Recording', status: 'not-started', evidence: 'No scheduling task or execution workflow is connected.', priority: 'P0' },
  { id: 'duration', name: 'Configurable maximum duration', description: 'Enforce a user-selected duration between one and twelve hours.', category: 'Recording', status: 'in-progress', evidence: 'Preference validation exists; automatic stop enforcement is not connected.', priority: 'P0', evidenceLinks: [{ label: 'Implementation commit', href: 'https://github.com/smilekison/DeepSleep/commit/6694eb6391d1607d2d953b3c3967e477ecda2461' }] },
  { id: 'environmental', name: 'Environmental sound candidates', description: 'On-device ambient sound taxonomy with confidence and provenance.', category: 'Audio intelligence', status: 'not-started', evidence: 'No sound model or held-out evaluation is shipped.', priority: 'P0' },
  { id: 'calibration', name: 'Personal sensitivity calibration', description: 'Bounded, reversible room and device noise calibration.', category: 'Audio intelligence', status: 'not-started', evidence: 'No calibration pipeline is implemented.', priority: 'P0' },
  { id: 'weekly-trends', name: 'Nightly and weekly trends', description: 'Coverage-aware trends with sample counts and missing-data handling.', category: 'Reports', status: 'not-started', evidence: 'Trend calculations and visualisations are not implemented.', priority: 'P1' },
  { id: 'exports', name: 'Local PDF and CSV exports', description: 'Generate user-requested exports locally and share through the OS.', category: 'Reports', status: 'not-started', evidence: 'Export service and share flow are not implemented.', priority: 'P1' },
  { id: 'notifications', name: 'Configurable local notifications', description: 'Separate local session and morning reminders.', category: 'Engagement', status: 'in-progress', evidence: 'Local daily reminders and settings exist; reboot and permission QA remain.', priority: 'P1' },
  { id: 'theme', name: 'Automatic light and dark appearance', description: 'Follow system appearance with accessible token contrast.', category: 'Experience', status: 'in-progress', evidence: 'System theme hook and tokens are present; screen-wide token migration remains.', priority: 'P1' },
  { id: 'localisation', name: 'Localisation-ready English UI', description: 'English-first string catalogue and locale-aware formatting.', category: 'Quality', status: 'not-started', evidence: 'Strings are currently embedded in screen components.', priority: 'P1' },
  { id: 'privacy-controls', name: 'Audio and clip retention preferences', description: 'Independent raw-audio and event-clip retention controls.', category: 'Privacy', status: 'in-progress', evidence: 'Settings are persisted; audio files are not yet encrypted or automatically pruned.', priority: 'P0' },
];

export const releaseGates = [
  { id: 'capture', name: 'Capture reliability', description: 'Locked-screen overnight capture and explicit gap reporting.', status: 'not-started' as Status },
  { id: 'privacy', name: 'Privacy and deletion', description: 'Consent, encryption, retention and verified deletion.', status: 'not-started' as Status },
  { id: 'model', name: 'Snoring model quality', description: 'Independent speaker, device and environment holdout evaluation.', status: 'not-started' as Status },
  { id: 'recovery', name: 'Interruption recovery', description: 'Process death, calls, low power/storage and route changes.', status: 'not-started' as Status },
  { id: 'store', name: 'Store and legal review', description: 'Policy disclosures and market-specific legal approval.', status: 'not-started' as Status },
  { id: 'accessibility', name: 'Accessibility', description: 'Screen-reader and visual accessibility tests.', status: 'not-started' as Status },
];

export function getFeatureSummary(features: readonly PhaseOneFeature[] = phaseOneFeatures) {
  const complete = features.filter((feature) => feature.status === 'complete').length;
  const inProgress = features.filter((feature) => feature.status === 'in-progress').length;
  const blocked = features.filter((feature) => feature.status === 'blocked').length;
  const needsValidation = features.filter((feature) => feature.status === 'needs-validation').length;
  const notStarted = features.filter((feature) => feature.status === 'not-started').length;
  const total = features.length;
  return { total, complete, inProgress, blocked, needsValidation, notStarted, percent: total === 0 ? 0 : Math.round((complete / total) * 100) };
}
