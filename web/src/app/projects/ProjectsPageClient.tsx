'use client'

import { useMemo } from 'react'
import { useFilter } from '@/lib/context/FilterContext'
import { filterProjectsByRegion } from '@/lib/utils/pipeline-calculations'
import { ProjectsKpiBar } from '@/components/projects/ProjectsKpiBar'
import { ProjectsTable } from '@/components/projects/ProjectsTable'
import type { ActiveProject } from '@/lib/types/projects'

interface Props {
  projects: ActiveProject[]
}

export function ProjectsPageClient({ projects }: Props) {
  const { region } = useFilter()

  const filtered = useMemo(
    () => filterProjectsByRegion(projects, region),
    [projects, region]
  )

  const kpis = useMemo(() => {
    const inProgress = filtered.filter((p) => p.delivery.deliveryStatus === 'In Progress')
    const memberIds = new Set(inProgress.flatMap((p) => p.team.map((t) => t.teamMemberId)))
    return {
      activeCount: inProgress.length,
      totalConfirmedRevenueUSD: filtered.reduce((s, p) => s + p.practiceTotalUSD, 0),
      revenueInvoicedToDateUSD: filtered.reduce((s, p) => s + p.delivery.revenueInvoicedToDateUSD, 0),
      teamMembersEngaged: memberIds.size,
    }
  }, [filtered])

  return (
    <>
      <p className="text-sm text-slate-500 -mt-3">
        {filtered.length} {filtered.length === 1 ? 'project' : 'projects'} in delivery
      </p>
      <ProjectsKpiBar kpis={kpis} />
      <ProjectsTable projects={filtered} />
    </>
  )
}
