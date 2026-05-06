'use client'

import { useState } from 'react'
import { BdSprintHeader } from './BdSprintHeader'
import { BdSprintPoolCard } from './BdSprintPoolCard'
import { BdSprintPriorityList } from './BdSprintPriorityList'
import { addToSprint, updateSprintItemRanks } from '@/app/actions/bd-sprint'
import type { BdSprint, BdSprintItemWithProject } from '@/lib/types/bd-sprint'
import type { RawProject } from '@/lib/types/pipeline'

interface Props {
  sprint: BdSprint
  items: BdSprintItemWithProject[]
  eligibleOpportunities: RawProject[]
}

export function BdSprintView({ sprint, items: initialItems, eligibleOpportunities }: Props) {
  // Optimistic state — source of truth for the priority list during this session
  const [optimisticItems, setOptimisticItems] = useState<BdSprintItemWithProject[]>(initialItems)

  // Pool = eligible opportunities not already in the priority list
  const pool = eligibleOpportunities.filter(
    p => !optimisticItems.some(i => i.projectId === p.id)
  )

  async function handleAdd(projectId: string) {
    const project = eligibleOpportunities.find(p => p.id === projectId)
    if (!project) return

    // Optimistic: append to list with next rank
    const nextRank = (optimisticItems[optimisticItems.length - 1]?.rank ?? 0) + 1
    const optimisticItem: BdSprintItemWithProject = {
      id: `optimistic-${projectId}`,
      sprintId: sprint.id,
      projectId,
      rank: nextRank,
      bdAsk: '',
      addedAt: new Date().toISOString(),
      projectName: project.name,
      client: project.client,
      location: project.location,
      stage: project.stage,
    }
    setOptimisticItems(prev => [...prev, optimisticItem])

    try {
      await addToSprint(sprint.id, projectId)
      // Server revalidates — on next navigation the real ID will be present
      // For now, replace optimistic item with a version that has the projectId as key
    } catch {
      // Rollback on failure
      setOptimisticItems(prev => prev.filter(i => i.id !== optimisticItem.id))
    }
  }

  function handleRemove(itemId: string) {
    setOptimisticItems(prev => {
      const filtered = prev.filter(i => i.id !== itemId)
      // Re-sequence ranks
      return filtered.map((item, i) => ({ ...item, rank: i + 1 }))
    })
  }

  async function handleReorder(newOrderIds: string[]) {
    // Optimistic: apply new order immediately
    setOptimisticItems(prev => {
      const byId = new Map(prev.map(i => [i.id, i]))
      return newOrderIds
        .map((id, idx) => {
          const item = byId.get(id)
          if (!item) return null
          return { ...item, rank: idx + 1 }
        })
        .filter(Boolean) as BdSprintItemWithProject[]
    })

    try {
      await updateSprintItemRanks(sprint.id, newOrderIds)
    } catch {
      // Rollback to server-provided items
      setOptimisticItems(initialItems)
    }
  }

  return (
    <div className="space-y-5">
      {/* Sprint header */}
      <BdSprintHeader sprint={sprint} items={optimisticItems} />

      {/* Two-column layout for meeting legibility */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-5 items-start">

        {/* Left: Unassigned pool */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Unassigned pool
            </h3>
            {pool.length > 0 && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                {pool.length}
              </span>
            )}
          </div>

          {pool.length === 0 ? (
            <div className="flex items-center justify-center py-10 rounded-xl border-2 border-dashed border-slate-200">
              <p className="text-sm text-slate-400">All eligible opportunities have been assessed</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pool.map(project => (
                <BdSprintPoolCard
                  key={project.id}
                  project={project}
                  sprintId={sprint.id}
                  onAdd={handleAdd}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right: Priority list */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              This week's BD priorities
            </h3>
            {optimisticItems.length > 0 && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-semibold">
                {optimisticItems.length}
              </span>
            )}
          </div>

          <BdSprintPriorityList
            sprintId={sprint.id}
            items={optimisticItems}
            onReorder={handleReorder}
            onRemove={handleRemove}
          />
        </div>
      </div>
    </div>
  )
}
