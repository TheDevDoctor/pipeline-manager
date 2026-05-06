'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils/cn'

interface ProgressBarProps {
  value: number  // 0–1
  color?: string
  className?: string
}

export function ProgressBar({ value, color = '#10b981', className }: ProgressBarProps) {
  const [width, setWidth] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = setTimeout(() => setWidth(Math.min(value, 1) * 100), 100)
    return () => clearTimeout(timer)
  }, [value])

  return (
    <div ref={ref} className={cn('w-full bg-slate-100 rounded-full h-2 overflow-hidden', className)}>
      <div
        className="h-full rounded-full transition-all duration-1000 ease-out"
        style={{ width: `${width}%`, backgroundColor: color }}
      />
    </div>
  )
}
