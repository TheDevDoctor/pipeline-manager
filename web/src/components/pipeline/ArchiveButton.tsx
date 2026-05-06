'use client'

import { useTransition } from 'react'
import { archiveProject, unarchiveProject } from '@/app/actions/pipeline'
import { Archive, ArrowCounterClockwise } from '@phosphor-icons/react'

export function ArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      if (archived) {
        await unarchiveProject(id)
      } else {
        await archiveProject(id)
      }
    })
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
    >
      {archived
        ? <><ArrowCounterClockwise size={14} /> {isPending ? 'Restoring…' : 'Restore'}</>
        : <><Archive size={14} /> {isPending ? 'Archiving…' : 'Archive'}</>
      }
    </button>
  )
}
