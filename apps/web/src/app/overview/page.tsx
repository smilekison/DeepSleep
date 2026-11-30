import type { Metadata } from 'next';
import { ArrowUpRight, AudioLines, BatteryCharging, ShieldCheck, Smartphone } from 'lucide-react';
import { PageHeading } from '@/components/ui/page-heading';
import { StatCard } from '@/components/dashboard/stat-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { androidBuildSnapshot, deliveryMilestones, getFeatureSummary, phaseOneFeatures, releaseGates } from '@/features/progress/data';
import { StatusPill } from '@/components/ui/status-pill';

export const metadata: Metadata = { title: 'Overview' };

export default function OverviewPage() {
  const summary = getFeatureSummary();
  const critical = getFeatureSummary(phaseOneFeatures.filter((feature) => feature.priority === 'P0'));
  return <div className="space-y-8">
    <PageHeading eyebrow="PRODUCT CONTROL CENTER" title="Good morning. Here's DeepSleep." description="The mobile product is the centre of delivery. This workspace exposes implementation evidence, engineering gaps and release readiness." action={{ label: 'View all features', href: '/progress' }} />
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard icon={AudioLines} label="Phase 1 capabilities" value={String(summary.total)} hint="Tracked product requirements" />
      <StatCard icon={ShieldCheck} label="Privacy posture" value="Local-first" hint="Encryption and deletion are tracked separately" tone="green" />
      <StatCard icon={BatteryCharging} label="P0 completion" value={`${critical.percent}%`} hint={`${critical.complete} of ${critical.total} critical items complete`} tone="amber" />
      <StatCard icon={Smartphone} label="Platform sequence" value="Android → iOS" hint="Real handset validation required" />
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <div className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold tracking-[.18em] text-[var(--muted)]">LATEST COMMITTED WORK</p><h2 className="mt-2 text-xl font-semibold">Implementation milestones</h2></div><span className="rounded-full bg-[#edf5ef] px-3 py-1 text-xs font-semibold text-[#426b55]">{deliveryMilestones.length} committed increments</span></div>
        <div className="mt-5 space-y-4">{deliveryMilestones.map((milestone) => <div key={milestone.id} className="border-b border-[var(--line)] pb-4 last:border-0 last:pb-0"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{milestone.title}</h3><a href={`https://github.com/smilekison/DeepSleep/commit/${milestone.commit}`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--green)] underline-offset-4 hover:underline">View commit ↗</a></div><p className="mt-1 text-xs leading-5 text-[var(--muted)]">{milestone.detail}</p></div>)}</div>
      </div>
      <div className="rounded-3xl border border-[#eadfc9] bg-[#fff9ef] p-6 shadow-sm sm:p-7">
        <div className="flex items-center justify-between gap-3"><p className="text-xs font-bold tracking-[.18em] text-[#8b744c]">ANDROID APK STATUS</p><StatusPill status={androidBuildSnapshot.status} /></div>
        <h2 className="mt-2 text-xl font-semibold text-[#4d412e]">Not yet verified on current main</h2>
        <p className="mt-3 text-sm leading-6 text-[#76674d]">{androidBuildSnapshot.message}</p>
        <div className="mt-5 flex flex-wrap gap-4"><a href={androidBuildSnapshot.workflowUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[var(--green)] underline-offset-4 hover:underline">Open APK workflow ↗</a><a href={androidBuildSnapshot.previousRunUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#8b744c] underline-offset-4 hover:underline">Inspect previous failure ↗</a></div>
      </div>
    </section>
    <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <div className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold tracking-[.18em] text-[var(--muted)]">PHASE 1 DELIVERY</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Overnight tracking & sound review</h2><p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">Only items explicitly marked complete count toward progress. Unverified capabilities remain open.</p></div><StatusPill status="in-progress" /></div>
        <div className="mt-8 flex items-end justify-between"><div><span className="text-5xl font-semibold tracking-tight">{summary.percent}%</span><span className="ml-2 text-sm text-[var(--muted)]">evidence-complete</span></div><span className="text-sm text-[var(--muted)]">{summary.complete} / {summary.total} items</span></div>
        <ProgressBar value={summary.percent} className="mt-4 h-2.5" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"><div className="rounded-2xl bg-[var(--mint)] p-4"><p className="text-2xl font-semibold">{summary.complete}</p><p className="mt-1 text-xs text-[var(--muted)]">Complete</p></div><div className="rounded-2xl bg-[#f2f5f3] p-4"><p className="text-2xl font-semibold">{summary.inProgress}</p><p className="mt-1 text-xs text-[var(--muted)]">In progress</p></div><div className="rounded-2xl bg-[#fff6e9] p-4"><p className="text-2xl font-semibold">{summary.notStarted}</p><p className="mt-1 text-xs text-[var(--muted)]">Not started</p></div><div className="rounded-2xl bg-[#f2f5f3] p-4"><p className="text-2xl font-semibold">{summary.needsValidation}</p><p className="mt-1 text-xs text-[var(--muted)]">Needs validation</p></div></div>
        <a href="/progress" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--green)]">Explore implementation <ArrowUpRight size={16} /></a>
      </div>
      <div className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-sm sm:p-7"><p className="text-xs font-bold tracking-[.18em] text-[var(--muted)]">RELEASE GATES</p><h2 className="mt-2 text-xl font-semibold">Evidence before launch</h2><div className="mt-5 space-y-4">{releaseGates.slice(0, 5).map((gate) => <div key={gate.id} className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3 last:border-0"><div><p className="text-sm font-medium">{gate.name}</p><p className="mt-1 text-xs text-[var(--muted)]">{gate.description}</p></div><StatusPill status={gate.status} /></div>)}</div><a href="/release-readiness" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--green)]">Open release checklist <ArrowUpRight size={16} /></a></div>
    </section>
    <section className="rounded-3xl border border-[#dce9e0] bg-[#edf5ef] p-6 sm:p-8"><p className="text-xs font-bold tracking-[.18em] text-[#577967]">OUR NON-NEGOTIABLE</p><h2 className="mt-2 max-w-3xl text-2xl font-semibold tracking-tight">A sleep tracker that respects the sleeper — and everyone nearby.</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-[#61756a]">Local-first processing, clear microphone consent, visible recording state, bystander awareness, encrypted audio and verified deletion are foundational requirements—not features to quietly defer.</p></section>
  </div>;
}
