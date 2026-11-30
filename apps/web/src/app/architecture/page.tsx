import type { Metadata } from 'next';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Architecture' };

const layers = [
  ['Mobile application', 'Expo SDK 58 / React Native 0.88', 'Onboarding, consent, session UX, event review, reports and history.'],
  ['Shared domain', 'TypeScript workspace package', 'Pure session state machine, event rules, consent contracts, retention policies and report aggregation.'],
  ['Native capture', 'Swift + Kotlin Expo modules', 'Long-running microphone lifecycle, background execution, interruption events and durable capture status.'],
  ['Audio pipeline', 'Bounded native/JSI pipeline', 'PCM validation, chunking, resampling, integrity, preprocessing and back-pressure.'],
  ['On-device intelligence', 'Versioned model adapter', 'Snoring-candidate inference, temporal smoothing, model provenance and user feedback.'],
  ['Persistence', 'Encrypted files + local database', 'Platform-backed keys, authenticated chunks, segment manifest, metadata migrations and cascading deletion.'],
  ['Web workspace', 'Next.js App Router', 'Development progress, release evidence, architecture and privacy decision visibility.'],
];

export default function ArchitecturePage() {
  return <div className="space-y-7"><PageHeading eyebrow="ENGINEERING MAP" title="Modular by design. Native where it matters." description="The mobile recording lifecycle stays native; business rules are shared, testable TypeScript; the web dashboard is an independent application." /><div className="grid gap-3">{layers.map(([name, stack, description], index) => <div key={name} className="grid gap-2 rounded-2xl border border-[var(--line)] bg-white p-5 sm:grid-cols-[48px_1fr] sm:gap-4 sm:p-6"><div className="grid size-10 place-items-center rounded-xl bg-[#edf4ef] text-sm font-semibold text-[#3c6a51]">{String(index + 1).padStart(2, '0')}</div><div><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{name}</h2><span className="rounded-lg bg-[#f3f6f4] px-2.5 py-1 text-[11px] text-[#607168]">{stack}</span></div><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{description}</p></div></div>)}</div><p className="rounded-2xl border border-[#f0e4cb] bg-[#fff8ec] p-4 text-sm leading-6 text-[#816b43]">Architecture target only: native modules, encrypted persistence and model runtime remain work items until implemented and tested.</p></div>;
}
