import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr'

interface EmptyStateProps {
  title?: string
  description?: string
}

export function EmptyState({
  title = 'No results',
  description = 'Try adjusting your filters.',
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <MagnifyingGlass size={32} className="text-slate-300 mb-3" />
      <p className="text-sm font-medium text-slate-600">{title}</p>
      <p className="text-xs text-slate-400 mt-1">{description}</p>
    </div>
  )
}
