'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useFilter } from '@/lib/context/FilterContext'
import type { Project } from '@/lib/types/pipeline'
import {
  calculateScenarios,
  calculateWaterfall,
  paramsToSettings,
  settingsToParams,
  isNonDefault,
  DEFAULT_SCENARIO_SETTINGS,
  type ScenarioSettings,
  type ScenarioSnapshot,
} from '@/lib/utils/projection-calculations'
import { REGION_TARGETS_2026_USD } from '@/lib/utils/pipeline-calculations'
import { ForecastSummaryCards } from '@/components/projections/ForecastSummaryCards'
import { ScenarioControls } from '@/components/projections/ScenarioControls'
import { ProjectionChart } from '@/components/projections/ProjectionChart'
import { WaterfallChart } from '@/components/projections/WaterfallChart'
import { MarketBreakdown } from '@/components/projections/MarketBreakdown'
import { ProbabilityBreakdown } from '@/components/projections/ProbabilityBreakdown'
import { QuarterlyBreakdown } from '@/components/projections/QuarterlyBreakdown'
import { TopOpportunities } from '@/components/projections/TopOpportunities'
import { ScenarioManager } from '@/components/projections/ScenarioManager'

const SNAPSHOTS_KEY = 'practice-projection-snapshots'

interface Props {
  projects: Project[]
  deliveryDates: Record<string, { startDate: string; endDate: string }>
  searchParams: Record<string, string>
}

export function ProjectionsClient({ projects, deliveryDates, searchParams }: Props) {
  const router = useRouter()
  const { region } = useFilter()

  const [settings, setSettings] = useState<ScenarioSettings>(() =>
    paramsToSettings(
      new URLSearchParams(
        Object.entries(searchParams)
          .map(([k, v]) => `${k}=${v}`)
          .join('&')
      ),
      DEFAULT_SCENARIO_SETTINGS
    )
  )

  const [snapshots, setSnapshots] = useState<ScenarioSnapshot[]>([])

  // Load snapshots from localStorage after mount (avoid SSR mismatch)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SNAPSHOTS_KEY)
      if (stored) setSnapshots(JSON.parse(stored))
    } catch {
      // ignore parse errors
    }
  }, [])

  // Sync settings to URL without navigation
  useEffect(() => {
    const params = settingsToParams(settings).toString()
    router.replace(params ? `?${params}` : '/projections', { scroll: false })
  }, [settings, router])

  const target = REGION_TARGETS_2026_USD[region]

  const results = useMemo(
    () => calculateScenarios(projects, settings, region, deliveryDates),
    [projects, settings, region, deliveryDates]
  )

  const waterfallData = useMemo(() => {
    if (!isNonDefault(settings)) return null
    return calculateWaterfall(projects, settings, region, deliveryDates)
  }, [projects, settings, region, deliveryDates])

  const handleSave = useCallback((name: string) => {
    const snapshot: ScenarioSnapshot = {
      id: crypto.randomUUID(),
      name,
      createdAt: new Date().toISOString(),
      settings,
      results: { conservative: results.conservative, base: results.base, upside: results.upside },
    }
    const updated = [snapshot, ...snapshots].slice(0, 10)
    setSnapshots(updated)
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated))
    } catch {
      // ignore storage errors
    }
  }, [settings, results, snapshots])

  const handleLoad = useCallback((snapshot: ScenarioSnapshot) => {
    setSettings(snapshot.settings)
  }, [])

  const handleDelete = useCallback((id: string) => {
    const updated = snapshots.filter(s => s.id !== id)
    setSnapshots(updated)
    try {
      localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated))
    } catch {
      // ignore storage errors
    }
  }, [snapshots])

  return (
    <div className="space-y-5 max-w-[1600px]">
      {/* Page header + scenario manager */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            Forecasting under adjustable assumptions — {region}
          </p>
        </div>
        <ScenarioManager
          snapshots={snapshots}
          currentSettings={settings}
          currentResults={{ conservative: results.conservative, base: results.base, upside: results.upside }}
          onSave={handleSave}
          onLoad={handleLoad}
          onDelete={handleDelete}
        />
      </div>

      {/* Tier 1 — Forecast summary cards */}
      <ForecastSummaryCards results={results} target={target} region={region} />

      {/* Tier 2 — Levers + Charts (waterfall stacks below chart, inside right column) */}
      <div className="grid grid-cols-1 xl:grid-cols-[350px_1fr] gap-5 items-start">
        <ScenarioControls settings={settings} onChange={setSettings} />
        <div className="space-y-5">
          <ProjectionChart results={results} target={target} settings={settings} />
          {waterfallData && <WaterfallChart data={waterfallData} target={target} />}
        </div>
      </div>

      {/* Tier 3 — Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MarketBreakdown data={results.byMarket} settings={settings} />
        <ProbabilityBreakdown data={results.byProbability} settings={settings} />
      </div>
      <QuarterlyBreakdown data={results.quarterly} target={target} />
      <TopOpportunities opportunities={results.topOpportunities} />
    </div>
  )
}
