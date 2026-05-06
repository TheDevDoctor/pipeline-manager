'use client'

import { useState, useTransition } from 'react'
import { CalendarBlank, ArrowCounterClockwise, ClipboardText } from '@phosphor-icons/react'
import { startNewWeek } from '@/app/actions/bd-sprint'
import type { BdSprint } from '@/lib/types/bd-sprint'
import type { BdSprintItemWithProject } from '@/lib/types/bd-sprint'
import { MARKET_META, ACTIVE_STAGE_SHORT } from '@/lib/constants/pipeline'

interface Props {
  sprint: BdSprint
  items: BdSprintItemWithProject[]
}

function mktCode(location: string): string {
  return MARKET_META[location as keyof typeof MARKET_META]?.code ?? location
}

function shortStage(stage: string): string {
  return ACTIVE_STAGE_SHORT[stage] ?? stage
}

export function BdSprintHeader({ sprint, items }: Props) {
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isPending, startTransition] = useTransition()

  function handleStartNewWeek() {
    startTransition(async () => {
      await startNewWeek(sprint.id)
      setConfirming(false)
    })
  }

  function handleCopySummary() {
    const lines = [
      `BD Sprint — ${sprint.weekLabel}`,
      '',
      ...items.map(
        (item, i) =>
          `${i + 1}. ${item.projectName} · ${item.client} · ${mktCode(item.location)} · ${shortStage(item.stage)} · BD Ask: ${item.bdAsk || '—'}`
      ),
    ]
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4 bg-white rounded-2xl border border-slate-200/60 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)]">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-violet-50">
          <CalendarBlank size={16} weight="bold" className="text-violet-500" />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-400 leading-none mb-0.5">BD Sprint</p>
          <p className="text-sm font-semibold text-slate-900">{sprint.weekLabel}</p>
        </div>
        {items.length > 0 && (
          <span className="ml-1 inline-flex items-center px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold">
            {items.length} prioritised
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Copy summary */}
        <button
          onClick={handleCopySummary}
          disabled={items.length === 0}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 bg-white hover:border-slate-300 hover:text-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ClipboardText size={13} weight="bold" />
          {copied ? 'Copied!' : 'Copy summary'}
        </button>

        {/* Start new week */}
        {!confirming ? (
          <button
            onClick={() => setConfirming(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 bg-white hover:border-slate-300 hover:text-slate-800 transition-colors"
          >
            <ArrowCounterClockwise size={13} weight="bold" />
            Start new week
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50">
            <span className="text-xs font-medium text-amber-800">Reset sprint?</span>
            <button
              onClick={() => setConfirming(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-700 px-1.5 py-0.5 rounded hover:bg-white/60 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleStartNewWeek}
              disabled={isPending}
              className="text-xs font-semibold text-amber-800 hover:text-amber-900 px-1.5 py-0.5 rounded bg-amber-200/60 hover:bg-amber-200 transition-colors disabled:opacity-50"
            >
              {isPending ? 'Resetting…' : 'Confirm'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
