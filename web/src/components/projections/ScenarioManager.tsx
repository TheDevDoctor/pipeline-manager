'use client'

import { useState, useRef, useEffect } from 'react'
import { FloppyDisk, CaretDown, Trash, Check } from '@phosphor-icons/react'
import { formatCurrency } from '@/lib/utils/formatting'
import { cn } from '@/lib/utils/cn'
import type { ScenarioSettings, ScenarioSnapshot, ScenarioTotals } from '@/lib/utils/projection-calculations'

interface Props {
  snapshots: ScenarioSnapshot[]
  currentSettings: ScenarioSettings
  currentResults: ScenarioTotals
  onSave: (name: string) => void
  onLoad: (snapshot: ScenarioSnapshot) => void
  onDelete: (id: string) => void
}

export function ScenarioManager({ snapshots, currentSettings, currentResults, onSave, onLoad, onDelete }: Props) {
  const [saving, setSaving] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Focus input when save mode opens
  useEffect(() => {
    if (saving) inputRef.current?.focus()
  }, [saving])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setListOpen(false)
      }
    }
    if (listOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [listOpen])

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave(trimmed)
    setName('')
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave()
    if (e.key === 'Escape') { setSaving(false); setName('') }
  }

  return (
    <div className="flex items-center gap-2">
      {/* Saved snapshots dropdown */}
      {snapshots.length > 0 && (
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setListOpen(v => !v)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
              'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/20'
            )}
          >
            Saved Scenarios ({snapshots.length})
            <CaretDown size={10} className={cn('transition-transform duration-150', listOpen && 'rotate-180')} />
          </button>

          {listOpen && (
            <div className="absolute right-0 top-full mt-1 w-72 bg-white border border-slate-200/60 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.12)] z-50 overflow-hidden">
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {snapshots.map(snap => (
                  <div key={snap.id} className="flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 group">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-slate-800 truncate">{snap.name}</div>
                      <div className="text-[10px] text-slate-400 flex gap-2 mt-0.5">
                        <span>Base: {formatCurrency(snap.results.base)}</span>
                        <span>·</span>
                        <span>{new Date(snap.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => { onLoad(snap); setListOpen(false) }}
                      className="text-[10px] text-violet-600 hover:text-violet-800 font-semibold px-2 py-1 rounded-lg hover:bg-violet-50 shrink-0"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => onDelete(snap.id)}
                      className="text-slate-300 hover:text-rose-500 transition-colors p-1 rounded opacity-0 group-hover:opacity-100"
                      title="Delete snapshot"
                    >
                      <Trash size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Save current scenario */}
      {saving ? (
        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Scenario name…"
            className={cn(
              'text-xs px-3 py-1.5 rounded-lg border border-violet-300 w-40',
              'focus:outline-none focus:ring-2 focus:ring-violet-500/20',
              'placeholder:text-slate-400'
            )}
          />
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className={cn(
              'text-xs px-2.5 py-1.5 rounded-lg font-medium transition-colors',
              name.trim()
                ? 'bg-violet-600 text-white hover:bg-violet-700'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            )}
          >
            Save
          </button>
          <button
            onClick={() => { setSaving(false); setName('') }}
            className="text-xs text-slate-500 hover:text-slate-700 px-2 py-1.5"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setSaving(true)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
            saved
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-violet-600 text-white hover:bg-violet-700',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/20'
          )}
        >
          {saved ? (
            <><Check size={12} /> Saved</>
          ) : (
            <><FloppyDisk size={12} /> Save Scenario</>
          )}
        </button>
      )}
    </div>
  )
}
