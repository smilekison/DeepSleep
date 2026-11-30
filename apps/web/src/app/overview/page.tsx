import type { Metadata } from 'next';
import { ArrowUpRight, AudioLines, BatteryCharging, ShieldCheck, Smartphone } from 'lucide-react';
import { PageHeading } from '@/components/ui/page-heading';
import { StatCard } from '@/components/dashboard/stat-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { phaseOneFeatures, releaseGates } from '@/features/progress/data';
import { StatusPill } from '@/components/ui/status-pill';

export const metadata: Metadata = { title: 'Overview' };

export default function OverviewPage() {
  const completed = phaseOneFeatures.filter((feature) => feature.status === 'complete').length;
  const inProgress = phaseOneFeatures.filter((feature) => feature.status === 'in-progress').length;
  const remaining = phaseOneFeatures.filter((feature) => feature.status === 'not-started' || feature.status === 'blocked').length;
  const percent = Math.round((completed / phaseOneFeatures.length) * 100);

  return (
    <div className="space-y-8">
      <PageHeading eyebrow="PRODUCT CONTROL CENTER" title="Good morning. Here's DeepSleep." description="A transparent view of Phase 1 engineering, privacy and release readiness." action={{ label: 'View all features', href: '/progress' }} />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={AudioLines} label="Phase 1 features" value={String(phaseOneFeatures.length)} hint="Tracked engineering capabilities" />
        <StatCard icon={ShieldCheck} label="Privacy controls" value="Baseline" hint="Local-first policies documented" tone="green" />
        <StatCard icon={BatteryCharging} label="Device validation" value="Pending" hint="Physical overnight tests required" tone="amber" />
        <StatCard icon={Smartphone} label="Platforms" value="iOS + Android" hint="Shared app, native capture" />
      </section>
      <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold tracking-[.18em] text-[var(--muted)]">PHASE 1 DELIVERY</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Overnight tracking & snoring</h2><p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">Progress is calculated from explicit feature statuses, not estimated timelines.</p></div><StatusPill status="in-progress" /></div>
          <div className="mt-8 flex items-end justify-between"><div><span className="text-5xl font-semibold tracking-tight">{percent}%</span><span className="ml-2 text-sm text-[var(--muted)]">tracked complete</span></div><span className="text-sm text-[var(--muted)]">{completed} / {phaseOneFeatures.length} items</span></div>
          <ProgressBar value={percent} className="mt-4 h-2.5" />
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[var(--mint)] p-4"><p className="text-2xl font-semibold">{completed}</p><p className="mt-1 text-xs text-[var(--muted)]">Complete</p></div>
            <div className="rounded-2xl bg-[#f2f5f3] p-4"><p className="text-2xl font-semibold">{inProgress}</p><p className="mt-1 text-xs text-[var(--muted)]">In progress</p></div>
            <div className="rounded-2xl bg-[#fff6e9] p-4"><p className="text-2xl font-semibold">{remaining}</p><p className="mt-1 text-xs text-[var(--muted)]">Not started</p></div>
          </div>
          <a href="/progress" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--green)]">Explore implementation <ArrowUpRight size={16} /></a>
        </div>
        <div className="rounded-3xl border border-[var(--line)] bg-white p-6 shadow-sm sm:p-7">
          <p className="text-xs font-bold tracking-[.18em] text-[var(--muted)]">RELEASE GATES</p><h2 className="mt-2 text-xl font-semibold">Evidence before launch</h2>
          <div className="mt-5 space-y-4">{releaseGates.slice(0, 5).map((gate) => <div key={gate.id} className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3 last:border-0"><div><p className="text-sm font-medium">{gate.name}</p><p className="mt-1 text-xs text-[var(--muted)]">{gate.description}</p></div><StatusPill status={gate.status} /></div>)}</div>
          <a href="/release-readiness" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[var(--green)]">Open release checklist <ArrowUpRight size={16} /></a>
        </div>
      </section>
      <section className="rounded-3xl border border-[#dce9e0] bg-[#edf5ef] p-6 sm:p-8"><p className="text-xs font-bold tracking-[.18em] text-[#577967]">OUR NON-NEGOTIABLE</p><h2 className="mt-2 max-w-3xl text-2xl font-semibold tracking-tight">A sleep tracker that respects the sleeper — and everyone nearby.</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-[#61756a]">Local-first processing, clear microphone consent, visible recording state, bystander awareness, encrypted audio and verified deletion are foundational product behaviour — not premium features.</p></section>
    </div>
  );
}
