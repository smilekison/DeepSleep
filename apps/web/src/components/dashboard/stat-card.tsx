import type { LucideIcon } from 'lucide-react';

export function StatCard({ icon: Icon, label, value, hint, tone = 'default' }: { icon: LucideIcon; label: string; value: string; hint: string; tone?: 'default' | 'green' | 'amber' }) {
  const iconTone = tone === 'green' ? 'bg-[#e7f3eb] text-[#367454]' : tone === 'amber' ? 'bg-[#fff4e1] text-[#9b762d]' : 'bg-[#eff3f0] text-[#566c60]';
  return <div className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-xs font-semibold text-[#77857e]">{label}</p><span className={`grid size-9 place-items-center rounded-xl ${iconTone}`}><Icon size={18} /></span></div><p className="mt-4 text-2xl font-semibold tracking-tight text-[#1b3027]">{value}</p><p className="mt-1 text-xs text-[#89958f]">{hint}</p></div>;
}
