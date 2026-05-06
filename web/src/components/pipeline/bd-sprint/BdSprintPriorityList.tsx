'use client'

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { BdSprintItemCard } from './BdSprintItemCard'
import type { BdSprintItemWithProject } from '@/lib/types/bd-sprint'

interface Props {
  sprintId: string
  items: BdSprintItemWithProject[]
  onReorder: (newOrderIds: string[]) => void
  onRemove: (itemId: string) => void
}

export function BdSprintPriorityList({ sprintId: _sprintId, items, onReorder, onRemove }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      // 5px activation distance prevents accidental drags when clicking the BD ask input
      activationConstraint: { distance: 5 },
    })
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = items.findIndex(i => i.id === active.id)
    const newIndex = items.findIndex(i => i.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = [...items]
    const [moved] = reordered.splice(oldIndex, 1)
    reordered.splice(newIndex, 0, moved)

    onReorder(reordered.map(i => i.id))
  }

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center py-10 rounded-xl border-2 border-dashed border-slate-200">
        <p className="text-sm text-slate-400">
          No opportunities added yet — use the pool above to build this week's priority list
        </p>
      </div>
    )
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {items.map(item => (
            <BdSprintItemCard key={item.id} item={item} onRemove={onRemove} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
