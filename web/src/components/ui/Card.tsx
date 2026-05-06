import { cn } from '@/lib/utils/cn'

interface CardProps {
  children: React.ReactNode
  className?: string
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-slate-200/60',
        'shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)]',
        'p-6',
        className
      )}
    >
      {children}
    </div>
  )
}

interface CardHeaderProps {
  icon: React.ReactNode
  title: string
  meta?: React.ReactNode
}

export function CardHeader({ icon, title, meta }: CardHeaderProps) {
  return (
    <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
      <span className="text-violet-400 shrink-0">{icon}</span>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {meta && <span className="ml-auto shrink-0">{meta}</span>}
    </div>
  )
}
