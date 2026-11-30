import type { Metadata } from 'next';
import { PageHeading } from '@/components/ui/page-heading';

export const metadata: Metadata = { title: 'Privacy and security' };

const controls = [
  ['Local-first operation', 'Core tracking is designed to work without an account or network connection.'],
  ['No raw-audio upload', 'No server processing, cloud backup or research reuse in Phase 1.'],
  ['Purpose-specific recording consent', 'Separate from Terms of Service and OS microphone permission; versioned and withdrawable.'],
  ['Bystander awareness', 'Disclosure explains that partners, visitors, children or other people nearby may be captured.'],
  ['No identity inference', 'No transcription, voiceprints, speaker identification or identity inference in Phase 1.'],
  ['Retention and deletion', 'Short retention defaults, session deletion and removal of all audio derivatives are release requirements.'],
  ['No medical claims', 'No diagnosis, apnea screening or clinical sleep-stage reporting.'],
  ['Legal review required', 'Controller identity, lawful basis, Article 9 condition if applicable, DPIA screening and local audio rules require operator review.'],
];

export default function PrivacyPage() {
  return <div className="space-y-7"><PageHeading eyebrow="TRUST IS A FEATURE" title="Privacy is part of the product." description="The controls below are the adopted Phase 1 baseline. A documented requirement is not the same as a shipped security control." /><div className="grid gap-3 md:grid-cols-2">{controls.map(([title, description]) => <article key={title} className="rounded-2xl border border-[var(--line)] bg-white p-5"><h2 className="font-semibold">{title}</h2><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{description}</p></article>)}</div><div className="rounded-2xl border border-[#f0e4cb] bg-[#fff8ec] p-5"><h2 className="font-semibold text-[#755d32]">Release warning</h2><p className="mt-2 text-sm leading-6 text-[#816b43]">This dashboard is not a legal compliance certificate. Do not publish a privacy policy with placeholder controller details. Verify shipped behaviour, actual data flows, vendors and country-specific audio/privacy laws before release.</p></div></div>;
}
