import type { Metadata } from 'next';
import { PageHeading } from '@/components/ui/page-heading';
import { FeatureBoard } from '@/features/progress/feature-board';

export const metadata: Metadata = { title: 'Phase 1 progress' };

export default function ProgressPage() {
  return <div className="space-y-7"><PageHeading eyebrow="DELIVERY TRACKER" title="Phase 1, down to every capability." description="Each item carries an explicit implementation status and evidence note. Planned work is never presented as shipped functionality." /><FeatureBoard /></div>;
}
