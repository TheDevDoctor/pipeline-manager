'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '@/lib/utils/formatting'

interface DataItem {
  label: string
  value: number
  color: string
  count?: number
}

interface DonutChartProps {
  data: DataItem[]
  innerLabel?: string
  innerSubLabel?: string
  height?: number
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: DataItem }> }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-3 text-sm">
      <p className="font-medium text-slate-800">{item.label}</p>
      <p className="text-slate-600 mt-0.5">{formatCurrency(item.value)}</p>
      {item.count !== undefined && (
        <p className="text-slate-400 text-xs mt-0.5">{item.count} project{item.count !== 1 ? 's' : ''}</p>
      )}
    </div>
  )
}

export function DonutChart({ data, innerLabel, innerSubLabel, height = 220 }: DonutChartProps) {
  const nonZeroData = data.filter((d) => d.value > 0)
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={nonZeroData}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius="58%"
            outerRadius="78%"
            paddingAngle={2}
            strokeWidth={0}
          >
            {nonZeroData.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      {innerLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-lg font-bold text-slate-900 leading-none">{innerLabel}</span>
          {innerSubLabel && <span className="text-xs text-slate-500 mt-1">{innerSubLabel}</span>}
        </div>
      )}
    </div>
  )
}
