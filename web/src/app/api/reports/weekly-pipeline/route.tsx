import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import { getProjects } from '@/lib/data/pipeline'
import { getTeamRosterWithWorkload } from '@/lib/data/team'
import { getCurrentBdSprint, getSprintItems } from '@/lib/data/bd-sprint'
import { db } from '@/lib/db'
import { projects as projectsTable } from '@/lib/db/schema'
import { ACTIVE_STAGES } from '@/lib/constants/pipeline'
import { WeeklyPipelineDocument } from '@/lib/pdf/weekly-pipeline-document'
import type { WeeklyPdfData, MovementEntry } from '@/lib/pdf/weekly-pipeline-document'
import type { Project } from '@/lib/types/pipeline'

// Force Node.js runtime — @react-pdf/renderer requires Node, not Edge
export const runtime = 'nodejs'

// Exit stages are the complement of ACTIVE_STAGES
const EXIT_STAGES = new Set<string>(['Project Won', 'Project Lost', 'RfP Delayed/Cancelled'])

/** Format a Date as "28 March 2026" */
function formatWeekEnding(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Format as YYYY-MM-DD for the filename */
function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export async function POST(): Promise<Response> {
  try {
    const now = new Date()
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    // ── Fetch all data in parallel ─────────────────────────────────────────
    const activeSprint = await getCurrentBdSprint()
    const [allProjects, roster, sprintItems] = await Promise.all([
      getProjects(),
      getTeamRosterWithWorkload(),
      activeSprint ? getSprintItems(activeSprint.id) : Promise.resolve([]),
    ])

    // ── Derive active pipeline (4 funnel stages + won projects still in delivery) ─
    const activeProjects: Project[] = allProjects.filter(
      p => !p.archived && (
        ACTIVE_STAGES.includes(p.stage as typeof ACTIVE_STAGES[number]) ||
        p.stage === 'Project Won'
      )
    )

    // ── Derive "This Week's Movements" via raw query for createdAt/updatedAt ──
    const rawRows = (await db
      .select({
        id: projectsTable.id,
        client: projectsTable.client,
        location: projectsTable.location,
        stage: projectsTable.stage,
        createdAt: projectsTable.createdAt,
        updatedAt: projectsTable.updatedAt,
      })
      .from(projectsTable)
      )

    const oneWeekAgoIso = oneWeekAgo.toISOString()

    // Join with enriched project data for revenue figures
    const projectMap = new Map(allProjects.map(p => [p.id, p]))

    function toEntry(p: Project): MovementEntry {
      return {
        client: p.client,
        location: p.location,
        stage: p.stage,
        practiceFixedUSD: p.practiceFixedUSD,
        practiceVariableUSD: p.practiceVariableUSD,
      }
    }

    const newOpportunities: MovementEntry[] = []
    const stageProgressions: MovementEntry[] = []
    const outcomes: MovementEntry[] = []

    for (const raw of rawRows) {
      const project = projectMap.get(raw.id)
      if (!project) continue

      const createdAt = raw.createdAt ?? ''
      const updatedAt = raw.updatedAt ?? ''
      const isNew = createdAt >= oneWeekAgoIso
      const isUpdated = updatedAt >= oneWeekAgoIso && !isNew
      const isExitStage = EXIT_STAGES.has(raw.stage)

      if (isNew && !isExitStage) {
        newOpportunities.push(toEntry(project))
      } else if (isUpdated && !isExitStage) {
        stageProgressions.push(toEntry(project))
      } else if (isUpdated && isExitStage) {
        outcomes.push(toEntry(project))
      }
    }

    // ── Assemble PDF data ──────────────────────────────────────────────────
    const data: WeeklyPdfData = {
      weekEnding: formatWeekEnding(now),
      activeProjects,
      allProjects,
      roster,
      movements: { newOpportunities, stageProgressions, outcomes },
      bdSprint: activeSprint && sprintItems.length > 0
        ? { weekLabel: activeSprint.weekLabel, items: sprintItems }
        : null,
    }

    // ── Render PDF ─────────────────────────────────────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const buffer = await renderToBuffer(<WeeklyPipelineDocument data={data} /> as any)

    const filename = `Weekly_Pipeline_${isoDate(now)}.pdf`
    // Convert Node Buffer → Uint8Array for Response BodyInit compatibility
    const bytes = new Uint8Array(buffer)

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(bytes.byteLength),
      },
    })
  } catch (err) {
    console.error('[weekly-pipeline] PDF generation failed:', err)
    return new Response(
      JSON.stringify({ error: 'PDF generation failed', detail: String(err) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
