import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

interface PageHeadingProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
}

export function PageHeading({ eyebrow, title, description, action }: PageHeadingProps) {
  return (
    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
      <div>
        <p className="text-[10px] font-bold tracking-[.2em] text-[#63806f]">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-.04em] text-[#172923] sm:text-[38px]">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#71817a]">{description}</p>
      </div>
      {action && <Link href={action.href} className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#245a48] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#194634]">{action.label}<ArrowUpRight size={16} /></Link>}
    </div>
  );
}
