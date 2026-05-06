import { cn } from '@/lib/utils/cn'

interface Props {
  allocationPct: number
  className?: string
}

export function AllocationBar({ allocationPct, className }: Props) {
  const capped = Math.min(allocationPct, 100)
  const over = allocationPct > 100

  return (
    <div
      className={cn('flex items-center gap-2', className)}
      title={`${allocationPct}% allocated`}
    >
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-300',
            over ? 'bg-rose-500' : allocationPct >= 80 ? 'bg-violet-500' : allocationPct > 0 ? 'bg-amber-400' : 'bg-slate-200'
          )}
          style={{ width: `${capped}%` }}
        />
      </div>
      <span className="text-xs text-slate-500 tabular-nums w-8 shrink-0">{allocationPct}%</span>
    </div>
  )
}
