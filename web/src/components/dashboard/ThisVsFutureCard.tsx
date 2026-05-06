'use client'

import { Card } from '@/components/ui/Card'
import { formatCurrency, formatPercent } from '@/lib/utils/formatting'
import type { ThisVsFutureSplit } from '@/lib/types/pipeline'

interface ThisVsFutureCardProps {
  data: ThisVsFutureSplit
}

export function ThisVsFutureCard({ data }: ThisVsFutureCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-sm font-semibold text-slate-800">This Year vs Future</p>
      <div className="space-y-3">
        <div className="flex overflow-hidden rounded-lg h-3">
          <div
            className="bg-indigo-500 transition-all duration-700"
            style={{ width: `${data.thisYearPct}%` }}
          />
          <div
            className="bg-indigo-200 transition-all duration-700"
            style={{ width: `${data.futureYearPct}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span className="text-xs text-slate-500">This Year</span>
            </div>
            <p className="text-base font-bold text-slate-900">{formatCurrency(data.thisYear)}</p>
            <p className="text-xs text-slate-400">{formatPercent(data.thisYearPct)}</p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-indigo-200" />
              <span className="text-xs text-slate-500">Future</span>
            </div>
            <p className="text-base font-bold text-slate-900">{formatCurrency(data.futureYear)}</p>
            <p className="text-xs text-slate-400">{formatPercent(data.futureYearPct)}</p>
          </div>
        </div>
      </div>
    </Card>
  )
}
