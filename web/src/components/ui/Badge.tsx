import { cn } from '@/lib/utils/cn'
import type { PipelineStage, ProbabilityCategory } from '@/lib/types/pipeline'

const STAGE_STYLES: Record<PipelineStage, string> = {
  'Exploratory Discussions': 'bg-purple-50 text-purple-700',
  'Proposal Under Development': 'bg-slate-100 text-slate-700',
  'Proposal Submitted': 'bg-blue-50 text-blue-700',
  'Invited to Pitch': 'bg-violet-50 text-violet-700',
  'Project Won': 'bg-emerald-50 text-emerald-700',
  'Project Lost': 'bg-rose-50 text-rose-700',
  'RfP Delayed/Cancelled': 'bg-orange-50 text-orange-700',
}

const PROBABILITY_STYLES: Record<ProbabilityCategory, string> = {
  'Confirmed Revenue': 'bg-emerald-50 text-emerald-700',
  'High Probability': 'bg-blue-50 text-blue-700',
  'Moderate Probability': 'bg-amber-50 text-amber-700',
  'Low Probability': 'bg-rose-50 text-rose-700',
}

interface StageBadgeProps {
  stage: PipelineStage
  className?: string
}

export function StageBadge({ stage, className }: StageBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium',
        STAGE_STYLES[stage],
        className
      )}
    >
      {stage}
    </span>
  )
}

interface ProbabilityBadgeProps {
  category: ProbabilityCategory
  className?: string
}

export function ProbabilityBadge({ category, className }: ProbabilityBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium',
        PROBABILITY_STYLES[category],
        className
      )}
    >
      {category}
    </span>
  )
}
