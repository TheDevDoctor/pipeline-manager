'use client'

import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  ReferenceLine,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts'
import { ArrowsDownUp } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils/formatting'
import type { WaterfallStep } from '@/lib/utils/projection-calculations'

interface Props {
  data: WaterfallStep[]
  target: number
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const step = payload[0]?.payload as WaterfallStep
  const delta = step.delta * (step.isNegative ? -1 : 1)
  return (
    <div className="bg-white border border-slate-200/60 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.12)] p-3 text-xs space-y-1">
      <p className="font-semibold text-slate-800">{label}</p>
      <p className={`font-bold text-sm ${step.isNegative ? 'text-rose-600' : 'text-violet-700'}`}>
        {delta >= 0 ? '+' : ''}{formatCurrency(delta)}
      </p>
      <p className="text-slate-500">Running total: {formatCurrency(step.total)}</p>
    </div>
  )
}

export function WaterfallChart({ data, target }: Props) {
  // For waterfall, the last bar (Adjusted Total) is a full bar from 0
  // Intermediate bars use a transparent spacer + colored delta
  const chartData = data.map((step, i) => ({
    ...step,
    // For total bars (first and last), base=0 so the full colored bar shows
    spacer: i === 0 || i === data.length - 1 ? 0 : step.base,
    bar: step.delta,
  }))

  return (
    <Card>
      <CardHeader
        icon={<ArrowsDownUp size={15} weight="bold" />}
        title="Scenario Impact Breakdown"
        meta={<span className="text-xs text-slate-400">Effect of each lever adjustment</span>}
      />
      <div className="mt-4 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={v => formatCurrency(v)}
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip content={<CustomTooltip />} cursor={false} />
            <ReferenceLine
              y={target}
              stroke="#7c3aed"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{ value: 'Target', position: 'insideTopRight', fontSize: 10, fill: '#7c3aed', fontWeight: 600 }}
            />
            {/* Transparent spacer bar */}
            <Bar dataKey="spacer" stackId="wf" fill="transparent" isAnimationActive={false} />
            {/* Visible delta bar */}
            <Bar dataKey="bar" stackId="wf" radius={[4, 4, 0, 0]} maxBarSize={80}>
              {chartData.map((entry, i) => {
                // First and last bars: violet (total bars)
                if (i === 0 || i === data.length - 1) return <Cell key={i} fill="#7c3aed" />
                return <Cell key={i} fill={entry.isNegative ? '#f43f5e' : '#10b981'} />
              })}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
