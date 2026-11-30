import type { Metadata } from 'next';
import { PageHeading } from '@/components/ui/page-heading';
import { StatusPill } from '@/components/ui/status-pill';
import { releaseGates } from '@/features/progress/data';

export const metadata: Metadata = { title: 'Release readiness' };

export default function ReleaseReadinessPage() {
  return <div className="space-y-7"><PageHeading eyebrow="GO / NO-GO" title="Evidence, not optimism." description="Phase 1 remains in development until each gate has objective evidence, physical-device results and privacy/legal sign-off." /><div className="grid gap-4">{releaseGates.map((gate) => <section key={gate.id} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{gate.name}</h2><p className="mt-1 text-sm text-[var(--muted)]">{gate.description}</p></div><StatusPill status={gate.status} /></div><p className="mt-4 border-t border-[var(--line)] pt-3 text-xs leading-5 text-[#86928c]">Evidence required: owner, test report, date, supported device/OS matrix and unresolved defects.</p></section>)}</div></div>;
}
