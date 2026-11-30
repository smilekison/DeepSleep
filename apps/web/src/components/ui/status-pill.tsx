import { cn } from '@/lib/cn';

export type Status = 'complete' | 'in-progress' | 'not-started' | 'blocked' | 'needs-validation';
const labels: Record<Status, string> = {
  complete: 'Complete', 'in-progress': 'In progress', 'not-started': 'Not started',
  blocked: 'Blocked', 'needs-validation': 'Needs validation',
};
const classes: Record<Status, string> = {
  complete: 'bg-[#e8f4ec] text-[#2e7450]', 'in-progress': 'bg-[#eaf0fa] text-[#4b6d9b]',
  'not-started': 'bg-[#f0f2f1] text-[#74817b]', blocked: 'bg-[#fff0e8] text-[#a75a32]',
  'needs-validation': 'bg-[#fff6e5] text-[#96702b]',
};
export function StatusPill({ status }: { status: Status }) {
  return <span className={cn('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide', classes[status])}>{labels[status]}</span>;
}
