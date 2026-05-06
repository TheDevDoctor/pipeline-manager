'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash, Pencil } from '@phosphor-icons/react/dist/ssr'
import { cn } from '@/lib/utils/cn'
import { updateMarketStrategy } from '@/app/actions/clients'

const inputCls =
  'text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300 w-full transition-colors'

interface Props {
  marketId: string
  strategyTrends: string[]
  consultingImplications: string[]
}

export function StrategyContextEditor({ marketId, strategyTrends, consultingImplications }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isEditing, setIsEditing] = useState(false)
  const [trends, setTrends] = useState(strategyTrends)
  const [implications, setImplications] = useState(consultingImplications)

  const hasContent = strategyTrends.length > 0 || consultingImplications.length > 0

  function handleSave() {
    startTransition(async () => {
      await updateMarketStrategy(marketId, { strategyTrends: trends, consultingImplications: implications })
      router.refresh()
      setIsEditing(false)
    })
  }

  function handleCancel() {
    setTrends(strategyTrends)
    setImplications(consultingImplications)
    setIsEditing(false)
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
        <h3 className="text-sm font-semibold text-slate-800">Strategy Context</h3>
        {!isEditing ? (
          <button onClick={() => setIsEditing(true)} className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600 transition-colors">
            <Pencil size={11} />Edit
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button onClick={handleCancel} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
            <button onClick={handleSave} disabled={isPending} className="text-xs font-semibold text-violet-600 hover:text-violet-700 transition-colors disabled:opacity-60">
              {isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        )}
      </div>

      {!isEditing ? (
        !hasContent ? (
          <p className="px-5 py-6 text-sm text-slate-400">No strategy context added yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            <div className="px-5 py-4">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-3">Key Market Trends</p>
              {strategyTrends.length === 0 ? (
                <p className="text-sm text-slate-400">No trends added yet.</p>
              ) : (
                <ul className="space-y-2">
                  {strategyTrends.map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-300 shrink-0" />
                      <span className="text-sm text-slate-700 leading-relaxed">{t}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="px-5 py-4">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-3">Consulting Implications</p>
              {consultingImplications.length === 0 ? (
                <p className="text-sm text-slate-400">No implications added yet.</p>
              ) : (
                <ul className="space-y-2">
                  {consultingImplications.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-300 shrink-0" />
                      <span className="text-sm text-slate-700 leading-relaxed">{c}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          {/* Edit trends */}
          <div className="px-5 py-4 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Key Market Trends</p>
            {trends.map((t, i) => (
              <div key={i} className="flex items-start gap-2">
                <input
                  value={t}
                  onChange={(e) => setTrends((prev) => prev.map((v, j) => j === i ? e.target.value : v))}
                  className={cn(inputCls, 'flex-1')}
                />
                <button onClick={() => setTrends((prev) => prev.filter((_, j) => j !== i))} className="mt-1.5 text-slate-300 hover:text-rose-500 transition-colors shrink-0">
                  <Trash size={13} />
                </button>
              </div>
            ))}
            <button onClick={() => setTrends((prev) => [...prev, ''])} className="flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700 transition-colors">
              <Plus size={12} />Add trend
            </button>
          </div>
          {/* Edit implications */}
          <div className="px-5 py-4 space-y-2">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">Consulting Implications</p>
            {implications.map((c, i) => (
              <div key={i} className="flex items-start gap-2">
                <input
                  value={c}
                  onChange={(e) => setImplications((prev) => prev.map((v, j) => j === i ? e.target.value : v))}
                  className={cn(inputCls, 'flex-1')}
                />
                <button onClick={() => setImplications((prev) => prev.filter((_, j) => j !== i))} className="mt-1.5 text-slate-300 hover:text-rose-500 transition-colors shrink-0">
                  <Trash size={13} />
                </button>
              </div>
            ))}
            <button onClick={() => setImplications((prev) => [...prev, ''])} className="flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700 transition-colors">
              <Plus size={12} />Add implication
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
