import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: { default: 'DeepSleep — Sleep intelligence, privately', template: '%s · DeepSleep' },
  description: 'Privacy-first overnight sound tracking and Phase 1 product progress.',
  applicationName: 'DeepSleep',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
