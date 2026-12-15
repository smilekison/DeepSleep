'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity, AudioLines, CircleHelp, ClipboardCheck, LayoutDashboard, Menu,
  MoonStar, ShieldCheck, Smartphone, X,
} from 'lucide-react';
import { cn } from '@/lib/cn';

/** Injected from package.json at build time; `npm run check:versions` keeps it equal to the mobile app. */
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? 'unknown';

const navigation = [
  { label: 'Overview', href: '/overview', icon: LayoutDashboard },
  { label: 'Phase 1 progress', href: '/progress', icon: Activity },
  { label: 'Release readiness', href: '/release-readiness', icon: ClipboardCheck },
  { label: 'Architecture', href: '/architecture', icon: Smartphone },
  { label: 'Privacy & security', href: '/privacy', icon: ShieldCheck },
];

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/overview" className="flex items-center gap-3 px-6 py-7" onClick={() => setMobileOpen(false)}>
        <div className="grid size-10 place-items-center rounded-2xl bg-[#2f3c7e] text-white"><MoonStar size={21} /></div>
        <div><p className="text-lg font-semibold tracking-tight">DeepSleep</p><p className="text-[10px] font-bold tracking-[.2em] text-[var(--muted)]">SLEEP INTELLIGENCE</p></div>
      </Link>
      <div className="px-4 pt-3">
        <p className="px-3 pb-3 text-[10px] font-bold tracking-[.18em] text-[#91a099]">WORKSPACE</p>
        <nav className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== '/overview' && pathname.startsWith(item.href));
            return <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={cn('flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors', active ? 'bg-[#e6e9f6] text-[#2f3c7e]' : 'text-[#64736d] hover:bg-[#f4f7f5] hover:text-[#19352a]')}><Icon size={17} strokeWidth={1.8} />{item.label}</Link>;
          })}
        </nav>
      </div>
      <div className="mt-auto p-4">
        <div className="rounded-2xl bg-[#f3f6f4] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><AudioLines size={16} /> Phase 1 MVP</div>
          <p className="mt-2 text-xs leading-5 text-[#75837d]">Reliable overnight capture. Honest insights. Privacy first.</p>
          <p className="mt-2 text-[10px] text-[#87948e]">Engineering workspace preview</p>
        </div>
        <p className="px-2 pt-4 text-[10px] text-[#6f7792]" data-testid="app-version">Version {APP_VERSION} (same as the mobile app)</p>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen lg:flex">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-[var(--line)] bg-white lg:block">{sidebar}</aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setMobileOpen(false)}><aside className="h-full w-[290px] bg-white" onClick={(event) => event.stopPropagation()}>{sidebar}</aside></div>}
      <main className="min-w-0 flex-1 lg:ml-[260px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[var(--line)] bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <button className="rounded-lg p-2 text-[#53665d] hover:bg-[#f2f5f3] lg:hidden" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMobileOpen((open) => !open)}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="hidden items-center gap-2 text-xs text-[#84918a] sm:flex"><span>Workspace</span><span>/</span><span className="font-semibold text-[#43564c]">{navigation.find((item) => pathname.startsWith(item.href))?.label ?? 'Overview'}</span></div>
          <div className="ml-auto flex items-center gap-3"><span className="rounded-full border border-[#e2eae5] bg-[#f6faf7] px-3 py-1.5 text-[10px] font-bold tracking-[.12em] text-[#47725c]">PHASE 1</span><span className="grid size-9 place-items-center rounded-full bg-[#eaf1ed] text-[#35614c]"><CircleHelp size={17} /></span></div>
        </header>
        <div className="mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10 xl:px-12">{children}</div>
      </main>
    </div>
  );
}
