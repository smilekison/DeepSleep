'use client';

import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { phaseOneFeatures } from './data';
import { StatusPill, type Status } from '@/components/ui/status-pill';

type Filter = 'all' | Status;
const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All features' }, { value: 'complete', label: 'Complete' },
  { value: 'in-progress', label: 'In progress' }, { value: 'not-started', label: 'Not started' },
  { value: 'blocked', label: 'Blocked' }, { value: 'needs-validation', label: 'Needs validation' },
];

function FeatureCard({ feature }: { feature: (typeof phaseOneFeatures)[number] }) {
  return <article className="rounded-2xl border border-[var(--line)] bg-white p-5 transition hover:shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-[#20342a]">{feature.name}</h2><span className="rounded-md bg-[#f3f6f4] px-2 py-1 text-[9px] font-bold tracking-wider text-[#738178]">{feature.priority}</span></div><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{feature.description}</p></div><StatusPill status={feature.status} /></div>
    <div className="mt-4 flex flex-wrap items-start justify-between gap-2 border-t border-[var(--line)] pt-3"><p className="max-w-3xl text-xs leading-5 text-[#84918a]"><strong className="font-semibold text-[#66766d]">Evidence: </strong>{feature.evidence}</p><span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#8b9891]">{feature.category}</span></div>
    {feature.evidenceLinks?.length ? <div className="mt-3 flex flex-wrap gap-3">{feature.evidenceLinks.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[var(--green)] underline-offset-4 hover:underline">{link.label} ↗</a>)}</div> : null}
  </article>;
}

export function FeatureBoard() {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const categories = useMemo(() => ['all', ...new Set(phaseOneFeatures.map((feature) => feature.category))], []);
  const visible = useMemo(() => phaseOneFeatures.filter((feature) => {
    const matchesStatus = filter === 'all' || feature.status === filter;
    const matchesCategory = category === 'all' || feature.category === category;
    const search = query.trim().toLowerCase();
    const matchesSearch = !search || `${feature.name} ${feature.description} ${feature.evidence}`.toLowerCase().includes(search);
    return matchesStatus && matchesCategory && matchesSearch;
  }), [filter, category, query]);

  return <div className="space-y-5">
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-white p-4 sm:flex-row">
      <label className="flex flex-1 items-center gap-2 rounded-xl border border-[var(--line)] px-3"><Search size={16} className="text-[#8a9890]" /><input aria-label="Search Phase 1 features" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Phase 1 features…" className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-[#a0aaa4]" /></label>
      <label className="flex items-center gap-2 rounded-xl border border-[var(--line)] px-3"><SlidersHorizontal size={15} className="text-[#8a9890]" /><select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)} className="h-11 bg-transparent text-sm outline-none"><option value="all">All categories</option>{categories.filter((item) => item !== 'all').map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
    </div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by delivery status">{filters.map((item) => <button type="button" key={item.value} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)} className={`rounded-full px-3 py-2 text-xs font-semibold transition ${filter === item.value ? 'bg-[#245a48] text-white' : 'border border-[var(--line)] bg-white text-[#67776e] hover:bg-[#f3f6f4]'}`}>{item.label}</button>)}</div>
    <div className="flex items-center justify-between text-xs text-[#84918a]"><span>{visible.length} of {phaseOneFeatures.length} capabilities</span><span>Status reflects committed implementation evidence</span></div>
    <div className="grid gap-3">{visible.map((feature) => <FeatureCard key={feature.id} feature={feature} />)}</div>
    {visible.length === 0 && <div className="rounded-2xl border border-dashed border-[#ccd8d0] bg-white p-10 text-center"><p className="font-semibold">No matching features</p><p className="mt-1 text-sm text-[var(--muted)]">Change the filter or try a different search.</p></div>}
  </div>;
}
