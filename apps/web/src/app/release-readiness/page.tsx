import type { Metadata } from 'next';
import { PageHeading } from '@/components/ui/page-heading';
import { StatusPill } from '@/components/ui/status-pill';
import { releaseGates } from '@/features/progress/data';

export const metadata: Metadata = { title: 'Release readiness' };

export default function ReleaseReadinessPage() {
  return <div className="space-y-7">
    <PageHeading eyebrow="GO / NO-GO" title="Evidence, not optimism." description="A gate moves only when an implementation artifact, automated test or real-device result supports it." />
    <div className="grid gap-4">{releaseGates.map((gate) => <section key={gate.id} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{gate.name}</h2><p className="mt-1 text-sm text-[var(--muted)]">{gate.description}</p></div><StatusPill status={gate.status} /></div>
      <p className="mt-4 border-t border-[var(--line)] pt-3 text-xs leading-5 text-[#86928c]">Required evidence: owner, test report, date, supported device/OS matrix and unresolved defects.</p>
    </section>)}</div>
    <section className="rounded-2xl border border-[#f0e4cb] bg-[#fff8ec] p-5"><h2 className="font-semibold text-[#755d32]">Current release decision: not ready</h2><p className="mt-2 text-sm leading-6 text-[#816b43]">The snoring model, encrypted audio persistence and overnight device evidence are not complete. A debug APK is a development build, not a store release.</p></section>
  </div>;
}
