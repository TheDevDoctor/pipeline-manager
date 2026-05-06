import { Card } from '@/components/ui/Card'
import type { ProbabilityAggregate } from '@/lib/types/pipeline'

interface ProjectCountsCardProps {
  data: ProbabilityAggregate[]
  totalActive: number
}

export function ProjectCountsCard({ data, totalActive }: ProjectCountsCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-slate-800">Active Projects</p>
      <div className="text-3xl font-bold text-slate-900 tracking-tight">{totalActive}</div>
      <ul className="space-y-2">
        {data.map((d) => (
          <li key={d.category} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
              <span className="text-slate-500">{d.category}</span>
            </span>
            <span className="font-semibold text-slate-700">{d.count}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
