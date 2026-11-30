import { cn } from '@/lib/cn';

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const safeValue = Math.min(100, Math.max(0, value));
  return <div className={cn('h-2 overflow-hidden rounded-full bg-[#e9efeb]', className)} role="progressbar" aria-valuenow={safeValue} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-[#36775b] transition-all" style={{ width: `${safeValue}%` }} /></div>;
}
