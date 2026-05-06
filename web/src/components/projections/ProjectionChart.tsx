'use client'

import { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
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
import { ChartBar } from '@phosphor-icons/react'
import { Card, CardHeader } from '@/components/ui/Card'
import { formatCurrency } from '@/lib/utils/formatting'
import type { ScenarioResult, ScenarioSettings } from '@/lib/utils/projection-calculations'

interface Props {
  results: ScenarioResult
  target: number
  settings: ScenarioSettings
}

const SCENARIO_BARS = [
  { key: 'conservative', label: 'Floor', fill: '#94a3b8' },
  { key: 'base', label: 'Base Case', fill: '#7c3aed' },
  { key: 'upside', label: 'Upside', fill: '#10b981' },
] as const

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="bg-white border border-slate-200/60 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.12)] p-3 text-xs">
      <p className="font-semibold text-slate-800 mb-1">{label}</p>
      <p style={{ color: item.fill }} className="font-bold text-sm">{formatCurrency(item.value)}</p>
    </div>
  )
}

export function ProjectionChart({ results, target, settings }: Props) {
  const chartData = useMemo(() => SCENARIO_BARS.map(s => ({
    name: s.label,
    value: results[s.key],
    fill: s.fill,
  })), [results])

  return (
    <Card>
      <CardHeader
        icon={<ChartBar size={15} weight="bold" />}
        title="Scenario Comparison"
        meta={
          <span className="text-xs text-slate-400">
            Target: {formatCurrency(target)}
          </span>
        }
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={`${settings.variableRealisationPct}-${settings.winRateAdjustmentPct}-${settings.timeHorizonMonths}`}
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
          className="mt-4 h-64"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={v => formatCurrency(v)}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
                width={56}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
              <ReferenceLine
                y={target}
                stroke="#7c3aed"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{ value: 'Target', position: 'insideTopRight', fontSize: 10, fill: '#7c3aed', fontWeight: 600 }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={80}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </motion.div>
      </AnimatePresence>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100">
        {SCENARIO_BARS.map(s => (
          <div key={s.key} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.fill }} />
            <span className="text-xs text-slate-500">{s.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 ml-auto">
          <div className="w-6 border-t-2 border-dashed border-violet-400" />
          <span className="text-xs text-slate-500">Target</span>
        </div>
      </div>
    </Card>
  )
}
