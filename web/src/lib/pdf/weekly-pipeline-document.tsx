import React from 'react'
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'

// Disable hyphenation globally — prevents react-pdf from breaking numbers like "$39.0M"
Font.registerHyphenationCallback((word) => [word])
import type { Project } from '../types/pipeline'
import type { BdSprintItemWithProject } from '../types/bd-sprint'
import type { TeamMemberWithWorkload } from '../types/team'
import { ACTIVE_STAGES, MARKET_META, STAGE_ORDER, GCC_MARKETS, SOUTH_ASIA_MARKETS } from '../constants/pipeline'
import { formatCurrency, formatCurrencyOrDash } from '../utils/formatting'
import { BRAND, STAGE_COLOURS } from './pdf-styles'
import { ANNUAL_REVENUE_TARGET_2026_USD, REGION_TARGETS_2026_USD } from '../utils/pipeline-calculations'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MovementEntry {
  client: string
  location: string
  stage: string
  practiceFixedUSD: number
  practiceVariableUSD: number
}

export interface BdSprintPdfData {
  weekLabel: string
  items: BdSprintItemWithProject[]
}

export interface WeeklyPdfData {
  weekEnding: string
  activeProjects: Project[]
  allProjects: Project[]
  roster: TeamMemberWithWorkload[]
  movements: {
    newOpportunities: MovementEntry[]
    stageProgressions: MovementEntry[]
    outcomes: MovementEntry[]
  }
  bdSprint: BdSprintPdfData | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mkt(location: string): string {
  return MARKET_META[location as keyof typeof MARKET_META]?.code ?? location
}

function probColour(cat: string): string {
  if (cat === 'Confirmed Revenue')    return BRAND.PROB_CONFIRMED
  if (cat === 'High Probability')     return BRAND.PROB_HIGH
  if (cat === 'Moderate Probability') return BRAND.PROB_MODERATE
  return BRAND.PROB_LOW
}

function shortStage(stage: string): string {
  const m: Record<string, string> = {
    'Exploratory Discussions':    'Exploratory',
    'Proposal Under Development': 'Under Development',
    'Proposal Submitted':         'Submitted',
    'Invited to Pitch':           'Invited to Pitch',
    'Project Won':                'Won',
    'Project Lost':               'Lost',
    'RfP Delayed/Cancelled':      'Delayed/Cancelled',
  }
  return m[stage] ?? stage
}

function levelLabel(level: string): string {
  const m: Record<string, string> = {
    partner:   'Partner',
    principal: 'Principal',
    director:  'Director',
    em:        'Engagement Manager',
    sc:        'Senior Consultant',
    associate: 'Associate',
  }
  return m[level] ?? level
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: BRAND.BLACK,
    backgroundColor: BRAND.WHITE,
    paddingBottom: 42,
  },

  // ── Cover
  coverPage: { backgroundColor: BRAND.NAVY_DEEP, paddingBottom: 0 },
  coverBody: { flex: 1, padding: 52, justifyContent: 'flex-end', paddingBottom: 72 },
  coverEyebrow: { fontFamily: 'Helvetica', fontSize: 9, color: BRAND.CYAN, letterSpacing: 3, marginBottom: 20 },
  coverTitle: { fontFamily: 'Helvetica-Bold', fontSize: 34, color: BRAND.WHITE, lineHeight: 1.2, marginBottom: 16 },
  coverSubtitle: { fontFamily: 'Helvetica', fontSize: 18, color: BRAND.WHITE, opacity: 0.8, marginBottom: 36 },
  coverDivider: { width: 48, height: 2, backgroundColor: BRAND.CYAN, marginBottom: 28 },
  coverWeekLabel: { fontFamily: 'Helvetica', fontSize: 10, color: BRAND.WHITE, opacity: 0.55, marginBottom: 4 },
  coverWeekDate: { fontFamily: 'Helvetica-Bold', fontSize: 13, color: BRAND.WHITE, opacity: 0.9 },
  coverBar: { height: 28, backgroundColor: BRAND.CYAN, paddingHorizontal: 52, justifyContent: 'center' },
  coverConfidential: { fontFamily: 'Helvetica', fontSize: 8, color: BRAND.NAVY_DEEP, letterSpacing: 1 },

  // ── Section band
  band: {
    backgroundColor: BRAND.NAVY_DEEP,
    paddingHorizontal: 32,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bandTitle: { fontFamily: 'Helvetica-Bold', fontSize: 11.5, color: BRAND.WHITE },
  bandMeta: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.WHITE, opacity: 0.65 },

  // ── Body
  body: { paddingHorizontal: 32, paddingTop: 18 },

  // ── KPI tiles — bigger, more impactful
  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  kpiTile: {
    flex: 1,
    backgroundColor: BRAND.NAVY_DEEP,
    borderRadius: 5,
    padding: 14,
    paddingBottom: 18,
  },
  kpiValue: { fontFamily: 'Helvetica-Bold', fontSize: 17, color: BRAND.CYAN, marginBottom: 6 },
  kpiLabel: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.WHITE, opacity: 0.7, lineHeight: 1.45 },

  // ── Stage bar — taller, more visible
  stageSectionLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    color: BRAND.GREY_MID,
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  stageBarOuter: {
    flexDirection: 'row',
    height: 40,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  stageBarSeg: { justifyContent: 'center', alignItems: 'center' },
  stageBarSegLabel: { fontFamily: 'Helvetica-Bold', fontSize: 11, color: BRAND.WHITE },
  stageLegendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 16 },
  stageLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  stageLegendDot: { width: 9, height: 9, borderRadius: 2 },
  stageLegendText: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.GREY_MID },

  // ── Two-column
  twoCol: { flexDirection: 'row', gap: 18 },
  col: { flex: 1 },

  // ── Sub-section heading
  subHead: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
    color: BRAND.NAVY_DEEP,
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingBottom: 5,
    borderBottomWidth: 1.5,
    borderBottomColor: BRAND.CYAN,
  },

  // ── Visual stat bars — taller fills
  statRow: { marginBottom: 10 },
  statRowHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  statRowLabel: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: BRAND.BLACK },
  statRowMeta: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.GREY_MID },
  statBarBg: { height: 12, backgroundColor: BRAND.GREY_LIGHT, borderRadius: 4, flexDirection: 'row' },
  statBarFill: { borderRadius: 4 },
  statRowValueRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 },
  statRowValue: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: BRAND.BLACK },
  statRowCount: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.GREY_MID },

  // ── Tables — generously spaced rows
  table: { width: '100%' },
  tHead: {
    flexDirection: 'row',
    backgroundColor: BRAND.NAVY_MID,
    borderBottomWidth: 2,
    borderBottomColor: BRAND.CYAN,
  },
  tRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#E5E7EB' },
  tRowAlt: { flexDirection: 'row', backgroundColor: BRAND.GREY_LIGHT, borderBottomWidth: 0.5, borderBottomColor: '#E5E7EB' },
  tRowTotal: { flexDirection: 'row', backgroundColor: '#EEF2FF', borderTopWidth: 1, borderTopColor: BRAND.NAVY_MID },
  th: { fontFamily: 'Helvetica-Bold', fontSize: 7.5, color: BRAND.WHITE, paddingVertical: 6, paddingHorizontal: 6 },
  // Core row cell — 8px vertical padding so rows are substantive
  td: { fontFamily: 'Helvetica', fontSize: 8, color: BRAND.BLACK, paddingVertical: 8, paddingHorizontal: 6 },
  tdMuted: { fontFamily: 'Helvetica', fontSize: 8, color: BRAND.GREY_MID, paddingVertical: 8, paddingHorizontal: 6 },
  tdBold: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: BRAND.BLACK, paddingVertical: 8, paddingHorizontal: 6 },
  tdSmall: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.GREY_MID, paddingVertical: 8, paddingHorizontal: 6 },

  // ── Summary stat strip (used below opportunities table)
  summaryStrip: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  summaryTile: {
    flex: 1,
    borderWidth: 1,
    borderColor: BRAND.NAVY_MID,
    borderRadius: 4,
    padding: 10,
    alignItems: 'center',
  },
  summaryTileValue: { fontFamily: 'Helvetica-Bold', fontSize: 14, color: BRAND.NAVY_MID, marginBottom: 3 },
  summaryTileLabel: { fontFamily: 'Helvetica', fontSize: 7, color: BRAND.GREY_MID, textAlign: 'center', lineHeight: 1.4 },

  // ── Insight callout boxes
  calloutRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  callout: {
    flex: 1,
    backgroundColor: BRAND.NAVY_DEEP,
    borderRadius: 5,
    padding: 14,
    borderLeftWidth: 3,
    borderLeftColor: BRAND.CYAN,
  },
  calloutValue: { fontFamily: 'Helvetica-Bold', fontSize: 17, color: BRAND.CYAN, marginBottom: 5 },
  calloutLabel: { fontFamily: 'Helvetica', fontSize: 7.5, color: BRAND.WHITE, opacity: 0.75, lineHeight: 1.55 },

  // ── Accent card (movements)
  accentCard: {
    borderLeftWidth: 3,
    borderLeftColor: BRAND.CYAN,
    paddingLeft: 12,
    paddingVertical: 8,
    marginBottom: 16,
    backgroundColor: '#F8FAFB',
  },
  accentCardTitle: { fontFamily: 'Helvetica-Bold', fontSize: 9, color: BRAND.NAVY_DEEP, marginBottom: 9 },
  accentEmpty: { fontFamily: 'Helvetica', fontSize: 8, color: BRAND.GREY_MID, fontStyle: 'italic' },

  // ── Divider
  divider: { height: 0.5, backgroundColor: '#D1D5DB', marginVertical: 14 },

  // ── Revenue target chart
  targetSection: { marginTop: 0 },
  targetBarWrap: { position: 'relative', marginBottom: 4 },
  targetBarTrack: { flexDirection: 'row', height: 22, borderRadius: 3, overflow: 'hidden' },
  targetBarSeg: { justifyContent: 'center', alignItems: 'center' },
  targetBarLabel: { fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#FFFFFF' },
  targetMarkerLine: { position: 'absolute', top: -6, bottom: -6, width: 1.5, backgroundColor: '#7C3AED' },
  targetMarkerArrow: { position: 'absolute', top: -8, width: 0, height: 0,
    borderLeftWidth: 4, borderLeftColor: 'transparent',
    borderRightWidth: 4, borderRightColor: 'transparent',
    borderTopWidth: 7, borderTopColor: '#7C3AED',
  },
  targetScaleRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 3, marginBottom: 6 },
  targetScaleText: { fontSize: 6.5, color: '#9CA3AF' },
  targetLegendRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 4 },
  targetLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  targetLegendDot: { width: 8, height: 8, borderRadius: 1 },
  targetLegendText: { fontSize: 7.5, color: BRAND.GREY_MID },
  targetRegionRow: { flexDirection: 'row', gap: 14, marginTop: 10 },
  targetRegionCol: { flex: 1 },
  targetHeadline: { flexDirection: 'row', alignItems: 'baseline', gap: 5, marginBottom: 3 },
  targetHeadlineAmount: { fontSize: 14, fontFamily: 'Helvetica-Bold', color: BRAND.PROB_CONFIRMED },
  targetHeadlineSub: { fontSize: 7.5, color: BRAND.GREY_MID },
  targetSubline: { fontSize: 7, color: BRAND.GREY_MID, marginBottom: 5 },

  // ── Continuation band (fixed header for overflow pages)
  continuationBand: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    backgroundColor: BRAND.NAVY_DEEP,
    paddingHorizontal: 32,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // ── Footer
  footer: {
    position: 'absolute',
    bottom: 13,
    left: 32,
    right: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: '#D1D5DB',
    paddingTop: 5,
  },
  footerText: { fontFamily: 'Helvetica', fontSize: 7, color: BRAND.GREY_MID },
})

// ─── Shared components ────────────────────────────────────────────────────────

function Footer({ weekEnding }: { weekEnding: string }) {
  return (
    <View style={s.footer} fixed>
      <Text style={s.footerText}>Pipeline Manager · Week Ending {weekEnding} · Confidential</Text>
      <Text style={s.footerText} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  )
}

function Band({ title, meta }: { title: string; meta: string }) {
  return (
    <View style={s.band}>
      <Text style={s.bandTitle}>{title}</Text>
      <Text style={s.bandMeta}>{meta}</Text>
    </View>
  )
}

function SubHead({ children }: { children: string }) {
  return <Text style={s.subHead}>{children}</Text>
}

// ─── Revenue Target Bar ────────────────────────────────────────────────────────

const PROB_CATS = [
  { cat: 'Confirmed Revenue',    colour: BRAND.PROB_CONFIRMED, label: 'Confirmed' },
  { cat: 'High Probability',     colour: BRAND.PROB_HIGH,      label: 'High' },
  { cat: 'Moderate Probability', colour: BRAND.PROB_MODERATE,  label: 'Moderate' },
  { cat: 'Low Probability',      colour: BRAND.PROB_LOW,       label: 'Low' },
] as const

function RevenueTargetBar({
  projects, target, showLegend = false, compact = false,
}: {
  projects: Project[]
  target: number
  showLegend?: boolean
  compact?: boolean
}) {
  const data = PROB_CATS.map(c => ({
    ...c,
    amount: projects
      .filter(p => p.probabilityCategory === c.cat)
      .reduce((s, p) => s + p.thisYearPracticeUSD, 0),
  }))

  const confirmed = data[0].amount
  const total = data.reduce((s, d) => s + d.amount, 0) || 1
  const targetPct = Math.min(target / total, 1) * 100
  const pctOfTarget = Math.round((confirmed / target) * 100)
  const exceeds = confirmed >= target

  return (
    <View>
      {/* Headline — full for All Markets, compact stat for regions */}
      {!compact ? (
        <>
          <View style={s.targetHeadline}>
            <Text style={s.targetHeadlineAmount}>{formatCurrency(confirmed)}</Text>
            <Text style={s.targetHeadlineSub}>confirmed revenue</Text>
          </View>
          <Text style={s.targetSubline}>
            {exceeds ? 'Exceeding' : 'Progress toward'} {formatCurrency(target)} annual target · {pctOfTarget}% of target
          </Text>
        </>
      ) : (
        <Text style={{ fontSize: 7, color: BRAND.GREY_MID, marginBottom: 4 }}>
          <Text style={{ fontFamily: 'Helvetica-Bold', color: BRAND.PROB_CONFIRMED }}>{formatCurrency(confirmed)}</Text>
          {' confirmed · '}
          <Text style={{ color: exceeds ? BRAND.PROB_CONFIRMED : BRAND.GREY_MID }}>{pctOfTarget}% of {formatCurrency(target)} target</Text>
        </Text>
      )}

      {/* Stacked bar + target marker + label — all within a relative wrapper */}
      <View style={{ position: 'relative', marginBottom: compact ? 22 : 26 }}>
        <View style={s.targetBarTrack}>
          {data.map(d =>
            d.amount > 0 ? (
              <View key={d.cat} style={[s.targetBarSeg, { flex: d.amount, backgroundColor: d.colour }]}>
                {d.amount / total > 0.08 && (
                  <Text style={s.targetBarLabel}>{formatCurrency(d.amount)}</Text>
                )}
              </View>
            ) : null
          )}
        </View>
        {/* Marker: vertical line extending below the bar */}
        <View style={[s.targetMarkerLine, {
          left: `${targetPct}%` as unknown as number,
          top: -3,
          bottom: compact ? -12 : -14,
        }]} />
        {/* Label anchored below the line end, centred on the marker */}
        <View style={{
          position: 'absolute',
          top: compact ? 36 : 38,
          left: `${targetPct}%` as unknown as number,
          width: 60,
          marginLeft: -30,
          alignItems: 'center',
        }}>
          <Text style={{ fontSize: 6, color: '#7C3AED', fontFamily: 'Helvetica-Bold' }}>
            {formatCurrency(target)} target
          </Text>
        </View>
      </View>

      {/* Scale: endpoints only */}
      <View style={s.targetScaleRow}>
        <Text style={s.targetScaleText}>$0</Text>
        <Text style={s.targetScaleText}>{formatCurrency(total)}</Text>
      </View>

      {/* Legend */}
      {showLegend && (
        <View style={s.targetLegendRow}>
          {data.map(d => (
            <View key={d.cat} style={s.targetLegendItem}>
              <View style={[s.targetLegendDot, { backgroundColor: d.colour }]} />
              <Text style={s.targetLegendText}>{d.label}  {formatCurrency(d.amount)}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

function StatBar({ label, meta, value, count, ratio, colour }: {
  label: string; meta?: string; value: string; count: string; ratio: number; colour: string
}) {
  const r = Math.max(0.02, Math.min(1, ratio))
  return (
    <View style={s.statRow}>
      <View style={s.statRowHeader}>
        <Text style={s.statRowLabel}>{label}</Text>
        {meta && <Text style={s.statRowMeta}>{meta}</Text>}
      </View>
      <View style={s.statBarBg}>
        <View style={[s.statBarFill, { flex: r, backgroundColor: colour }]} />
        <View style={{ flex: 1 - r }} />
      </View>
      <View style={s.statRowValueRow}>
        <Text style={[s.statRowValue, { color: colour }]}>{value}</Text>
        <Text style={s.statRowCount}>{count}</Text>
      </View>
    </View>
  )
}

// ─── Page 1 — Cover ───────────────────────────────────────────────────────────

function CoverPage({ weekEnding }: { weekEnding: string }) {
  return (
    <Page size="A4" style={[s.page, s.coverPage]}>
      <View style={s.coverBody}>
        <Text style={s.coverEyebrow}>OLIVER WYMAN · </Text>
        <Text style={s.coverTitle}>Health &amp; Life Sciences{'\n'}Practice</Text>
        <Text style={s.coverSubtitle}>Weekly Pipeline Report</Text>
        <View style={s.coverDivider} />
        <Text style={s.coverWeekLabel}>REPORTING PERIOD</Text>
        <Text style={s.coverWeekDate}>Week Ending {weekEnding}</Text>
      </View>
      <View style={s.coverBar}>
        <Text style={s.coverConfidential}>OLIVER WYMAN — CONFIDENTIAL</Text>
      </View>
    </Page>
  )
}

// ─── Page 2 — Executive Dashboard ────────────────────────────────────────────

function ExecutiveDashboardPage({ data }: { data: WeeklyPdfData }) {
  const { activeProjects, weekEnding } = data

  const pipelineOpps    = activeProjects.filter(p => p.stage !== 'Project Won')
  const confirmedOpps   = activeProjects.filter(p => p.probabilityCategory === 'Confirmed Revenue')
  const totalPipeline   = activeProjects.reduce((s, p) => s + p.thisYearPracticeUSD + p.futurePracticeUSD, 0)
  const confirmedRev    = confirmedOpps.reduce((s, p) => s + p.thisYearPracticeUSD + p.futurePracticeUSD, 0)
  const probAdjTotal    = activeProjects.reduce((s, p) => s + p.probAdjThisYearUSD + p.probAdjFutureYearUSD, 0)
  const openProposals   = activeProjects.filter(
    p => p.stage === 'Proposal Under Development' || p.stage === 'Proposal Submitted'
  ).length

  const kpis = [
    { label: 'Total Pipeline\n(Fixed + Variable)', value: formatCurrency(totalPipeline) },
    { label: 'Active\nOpportunities',              value: String(pipelineOpps.length) },
    { label: 'Confirmed\nRevenue',                 value: formatCurrency(confirmedRev) },
    { label: 'Probability-Adjusted\nPipeline',     value: formatCurrency(probAdjTotal) },
    { label: 'Open\nProposals',                    value: String(openProposals) },
  ]

  // Regional project splits for revenue target charts
  const gccProjects         = activeProjects.filter(p => (GCC_MARKETS as readonly string[]).includes(p.location))
  const southAsiaProjects   = activeProjects.filter(p => (SOUTH_ASIA_MARKETS as readonly string[]).includes(p.location))

  // Stage breakdown — active funnel stages only (won projects show in probability section)
  const stageData = ACTIVE_STAGES.map((stage, i) => {
    const opps = pipelineOpps.filter(p => p.stage === stage)
    return { stage, count: opps.length, revenue: opps.reduce((s, p) => s + p.practiceFixedUSD, 0), colour: STAGE_COLOURS[i] }
  })
  const totalCount = stageData.reduce((s, d) => s + d.count, 0) || 1

  // Probability breakdown — includes won projects (Confirmed Revenue category)
  const probCats = [
    { cat: 'Confirmed Revenue',    label: 'Confirmed', colour: BRAND.PROB_CONFIRMED },
    { cat: 'High Probability',     label: 'High',      colour: BRAND.PROB_HIGH },
    { cat: 'Moderate Probability', label: 'Moderate',  colour: BRAND.PROB_MODERATE },
    { cat: 'Low Probability',      label: 'Low',       colour: BRAND.PROB_LOW },
  ]
  const probData = probCats.map(pc => {
    const opps = activeProjects.filter(p => p.probabilityCategory === pc.cat)
    return { ...pc, count: opps.length, revenue: opps.reduce((s, p) => s + p.thisYearPracticeUSD + p.futurePracticeUSD, 0) }
  })
  const maxProbRev = Math.max(...probData.map(p => p.revenue), 1)

  // Market breakdown
  const marketMap = new Map<string, { count: number; revenue: number }>()
  for (const p of activeProjects) {
    const e = marketMap.get(p.location) ?? { count: 0, revenue: 0 }
    marketMap.set(p.location, { count: e.count + 1, revenue: e.revenue + p.practiceFixedUSD })
  }
  const totalFixed = activeProjects.reduce((s, p) => s + p.practiceFixedUSD, 0) || 1
  const marketData = [...marketMap.entries()]
    .map(([loc, { count, revenue }]) => ({ loc, code: mkt(loc), count, revenue }))
    .sort((a, b) => b.revenue - a.revenue)
  const maxMktRev = Math.max(...marketData.map(m => m.revenue), 1)

  // Insight callouts
  const ksaShare = marketData.find(m => m.code === 'KSA')
  const topStage = stageData.reduce((a, b) => a.revenue > b.revenue ? a : b)

  return (
    <Page size="A4" style={s.page}>
      <Band title="Executive Dashboard" meta="Active pipeline · non-archived" />
      <View style={s.body}>

        {/* KPI row */}
        <View style={s.kpiRow}>
          {kpis.map(k => (
            <View key={k.label} style={s.kpiTile}>
              <Text style={s.kpiValue}>{k.value}</Text>
              <Text style={s.kpiLabel}>{k.label}</Text>
            </View>
          ))}
        </View>

        {/* Stage bar */}
        <Text style={s.stageSectionLabel}>PIPELINE BY STAGE</Text>
        <View style={s.stageBarOuter}>
          {stageData.map(d => (
            <View key={d.stage} style={[s.stageBarSeg, { flex: d.count / totalCount, backgroundColor: d.colour }]}>
              {d.count > 0 && <Text style={s.stageBarSegLabel}>{d.count}</Text>}
            </View>
          ))}
        </View>
        <View style={s.stageLegendRow}>
          {stageData.map(d => (
            <View key={d.stage} style={s.stageLegendItem}>
              <View style={[s.stageLegendDot, { backgroundColor: d.colour }]} />
              <Text style={s.stageLegendText}>
                {shortStage(d.stage)}{'  '}
                <Text style={{ color: d.colour, fontFamily: 'Helvetica-Bold' }}>
                  {d.count} opps · {formatCurrency(d.revenue)}
                </Text>
              </Text>
            </View>
          ))}
        </View>

        <View style={s.divider} />

        {/* Probability + Market breakdown */}
        <View style={s.twoCol}>
          <View style={s.col}>
            <SubHead>Revenue by Probability Category</SubHead>
            {probData.map(p => (
              <StatBar
                key={p.cat}
                label={p.label}
                value={p.revenue > 0 ? formatCurrency(p.revenue) : '—'}
                count={`${p.count} opp${p.count !== 1 ? 's' : ''}`}
                ratio={p.revenue / maxProbRev}
                colour={p.colour}
              />
            ))}
          </View>

          <View style={s.col}>
            <SubHead>Pipeline by Market (Fixed Revenue)</SubHead>
            {marketData.map(m => (
              <StatBar
                key={m.loc}
                label={m.code}
                meta={`${Math.round((m.revenue / totalFixed) * 100)}% of total`}
                value={formatCurrency(m.revenue)}
                count={`${m.count} opp${m.count !== 1 ? 's' : ''}`}
                ratio={m.revenue / maxMktRev}
                colour={BRAND.NAVY_MID}
              />
            ))}
          </View>
        </View>

        {/* ── Progress to 2026 Revenue Target ─────────────────────────── */}
        <View style={s.divider} />
        <SubHead>Progress to 2026 Revenue Target</SubHead>

        {/* All Markets — full-width */}
        <RevenueTargetBar
          projects={activeProjects}
          target={ANNUAL_REVENUE_TARGET_2026_USD}
          showLegend
        />

        {/* GCC + South Asia — side by side */}
        <View style={s.targetRegionRow}>
          <View style={s.targetRegionCol}>
            <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: BRAND.NAVY_DEEP, marginBottom: 6 }}>
              GCC Markets
            </Text>
            <RevenueTargetBar
              projects={gccProjects}
              target={REGION_TARGETS_2026_USD['GCC']}
              compact
            />
          </View>
          <View style={s.targetRegionCol}>
            <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold', color: BRAND.NAVY_DEEP, marginBottom: 6 }}>
              India
            </Text>
            <RevenueTargetBar
              projects={southAsiaProjects}
              target={REGION_TARGETS_2026_USD['India']}
              compact
            />
          </View>
        </View>
      </View>
      <Footer weekEnding={weekEnding} />
    </Page>
  )
}

// ─── Page 3 — Active Opportunities ───────────────────────────────────────────

function OpportunitiesPage({ data }: { data: WeeklyPdfData }) {
  const { activeProjects, weekEnding } = data

  const sorted = activeProjects
    .filter(p => p.stage !== 'Project Won')
    .sort((a, b) => {
      const sa = STAGE_ORDER[a.stage] ?? 99
      const sb = STAGE_ORDER[b.stage] ?? 99
      return sa !== sb ? sa - sb : b.practiceFixedUSD - a.practiceFixedUSD
    })

  const C = { client: 2.3, mkt: 0.7, stage: 1.6, fixed: 0.95, variable: 0.95, prob: 0.65, lead: 1.4 }
  const totalF = sorted.reduce((s, p) => s + p.practiceFixedUSD, 0)
  const totalV = sorted.reduce((s, p) => s + p.practiceVariableUSD, 0)

  // Summary stats for the strip below the table
  const byStage = ACTIVE_STAGES.map(st => ({
    stage: shortStage(st),
    count: sorted.filter(p => p.stage === st).length,
    revenue: sorted.filter(p => p.stage === st).reduce((s, p) => s + p.practiceFixedUSD, 0),
  }))

  return (
    <Page size="A4" style={[s.page, { paddingTop: 34 }]}>
      {/* Fixed band — appears on all pages this component occupies (incl. continuation) */}
      <View fixed style={s.continuationBand}>
        <Text style={s.bandTitle}>Active Opportunities</Text>
        <Text style={s.bandMeta}>{sorted.length} opportunities · stage order · revenue descending</Text>
      </View>
      <View style={[s.body, { paddingTop: 12 }]}>
        <View style={s.table}>
          <View style={s.tHead} fixed>
            <Text style={[s.th, { flex: C.client }]}>Client</Text>
            <Text style={[s.th, { flex: C.mkt }]}>Mkt</Text>
            <Text style={[s.th, { flex: C.stage }]}>Stage</Text>
            <Text style={[s.th, { flex: C.fixed }]}>Fixed Rev</Text>
            <Text style={[s.th, { flex: C.variable }]}>Variable Rev</Text>
            <Text style={[s.th, { flex: C.prob }]}>Prob%</Text>
            <Text style={[s.th, { flex: C.lead }]}>BD Lead</Text>
          </View>

          {sorted.map((p, i) => {
            const pc = probColour(p.probabilityCategory)
            return (
              <View key={p.id} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
                <Text style={[s.td, { flex: C.client }]}>{p.client}</Text>
                <Text style={[s.tdMuted, { flex: C.mkt }]}>{mkt(p.location)}</Text>
                <Text style={[s.td, { flex: C.stage }]}>{shortStage(p.stage)}</Text>
                <Text style={[s.tdBold, { flex: C.fixed }]}>{formatCurrencyOrDash(p.practiceFixedUSD)}</Text>
                <Text style={[s.td, { flex: C.variable }]}>{formatCurrencyOrDash(p.practiceVariableUSD)}</Text>
                <Text style={[s.tdBold, { flex: C.prob, color: pc }]}>{p.estimatedProbabilityPct}%</Text>
                <Text style={[s.tdMuted, { flex: C.lead }]}>{p.assignedBDResource || '—'}</Text>
              </View>
            )
          })}

          {/* Totals row */}
          <View style={s.tRowTotal} wrap={false}>
            <Text style={[s.tdBold, { flex: C.client }]}>Total</Text>
            <Text style={[s.tdBold, { flex: C.mkt }]}></Text>
            <Text style={[s.tdBold, { flex: C.stage }]}>{sorted.length} opportunities</Text>
            <Text style={[s.tdBold, { flex: C.fixed }]}>{formatCurrency(totalF)}</Text>
            <Text style={[s.tdBold, { flex: C.variable }]}>{formatCurrency(totalV)}</Text>
            <Text style={[s.tdBold, { flex: C.prob }]}></Text>
            <Text style={[s.tdBold, { flex: C.lead }]}></Text>
          </View>
        </View>

        {/* Stage summary strip */}
        <View style={s.summaryStrip}>
          {byStage.map(st => (
            <View key={st.stage} style={s.summaryTile}>
              <Text style={s.summaryTileValue}>{st.count}</Text>
              <Text style={s.summaryTileLabel}>{st.stage}{'\n'}{formatCurrency(st.revenue)}</Text>
            </View>
          ))}
          <View style={[s.summaryTile, { borderColor: BRAND.CYAN, flex: 1.2 }]}>
            <Text style={[s.summaryTileValue, { color: BRAND.CYAN }]}>
              {Math.round(sorted.reduce((s, p) => s + p.estimatedProbabilityPct, 0) / (sorted.length || 1))}%
            </Text>
            <Text style={s.summaryTileLabel}>Average{'\n'}Probability</Text>
          </View>
          <View style={[s.summaryTile, { borderColor: BRAND.NAVY_DEEP, flex: 1.2 }]}>
            <Text style={[s.summaryTileValue, { color: BRAND.NAVY_DEEP }]}>
              {formatCurrency(sorted.reduce((s, p) => s + p.probAdjThisYearUSD + p.probAdjFutureYearUSD, 0))}
            </Text>
            <Text style={s.summaryTileLabel}>Probability-Adjusted{'\n'}Total</Text>
          </View>
        </View>
      </View>
      <Footer weekEnding={weekEnding} />
    </Page>
  )
}

// ─── Page 4 — Stage & Market Analysis ────────────────────────────────────────

function StageMarketPage({ data }: { data: WeeklyPdfData }) {
  const { activeProjects, weekEnding } = data

  const pipelineOnly = activeProjects.filter(p => p.stage !== 'Project Won')
  const stageAggs = ACTIVE_STAGES.map((stage, i) => {
    const opps = pipelineOnly.filter(p => p.stage === stage)
    return {
      stage,
      count: opps.length,
      fixedRev: opps.reduce((s, p) => s + p.practiceFixedUSD, 0),
      variableRev: opps.reduce((s, p) => s + p.practiceVariableUSD, 0),
      probAdj: opps.reduce((s, p) => s + p.probAdjPracticeTotalUSD, 0),
      avgProb: opps.length ? Math.round(opps.reduce((s, p) => s + p.estimatedProbabilityPct, 0) / opps.length) : 0,
      colour: STAGE_COLOURS[i],
    }
  })
  const maxStageFixed = Math.max(...stageAggs.map(s => s.fixedRev), 1)

  const marketMap = new Map<string, { count: number; fixed: number; variable: number }>()
  for (const p of activeProjects) {
    const e = marketMap.get(p.location) ?? { count: 0, fixed: 0, variable: 0 }
    marketMap.set(p.location, { count: e.count + 1, fixed: e.fixed + p.practiceFixedUSD, variable: e.variable + p.practiceVariableUSD })
  }
  const totalFixed = activeProjects.reduce((s, p) => s + p.practiceFixedUSD, 0) || 1
  const marketData = [...marketMap.entries()]
    .map(([loc, { count, fixed, variable }]) => ({
      loc, code: mkt(loc), count, fixed, variable,
      pct: Math.round((fixed / totalFixed) * 100),
    }))
    .sort((a, b) => b.fixed - a.fixed)
  const maxMktFixed = Math.max(...marketData.map(m => m.fixed), 1)

  const probCategories = [
    { cat: 'Confirmed Revenue',    label: 'Confirmed', colour: BRAND.PROB_CONFIRMED },
    { cat: 'High Probability',     label: 'High',      colour: BRAND.PROB_HIGH },
    { cat: 'Moderate Probability', label: 'Moderate',  colour: BRAND.PROB_MODERATE },
    { cat: 'Low Probability',      label: 'Low',       colour: BRAND.PROB_LOW },
  ]

  return (
    <Page size="A4" style={s.page}>
      <Band title="Pipeline by Stage &amp; Market" meta="Fixed revenue basis" />
      <View style={s.body}>

        <View style={s.twoCol}>
          {/* Stage funnel */}
          <View style={s.col}>
            <SubHead>Stage Funnel</SubHead>
            <View style={s.table}>
              <View style={s.tHead}>
                <Text style={[s.th, { flex: 1.8 }]}>Stage</Text>
                <Text style={[s.th, { flex: 0.55 }]}>#</Text>
                <Text style={[s.th, { flex: 1.1 }]}>Fixed</Text>
                <Text style={[s.th, { flex: 1.1 }]}>Variable</Text>
                <Text style={[s.th, { flex: 0.75 }]}>Avg%</Text>
              </View>
              {stageAggs.map((d, i) => (
                <View key={d.stage} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
                  <View style={{ flex: 1.8, paddingVertical: 8, paddingHorizontal: 6, gap: 4 }}>
                    <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: BRAND.BLACK }}>{shortStage(d.stage)}</Text>
                    <View style={{ height: 4, backgroundColor: BRAND.GREY_LIGHT, borderRadius: 2, flexDirection: 'row' }}>
                      <View style={{ flex: d.fixedRev / maxStageFixed, backgroundColor: d.colour, borderRadius: 2 }} />
                      <View style={{ flex: 1 - d.fixedRev / maxStageFixed }} />
                    </View>
                  </View>
                  <Text style={[s.td, { flex: 0.55 }]}>{d.count}</Text>
                  <Text style={[s.tdBold, { flex: 1.1 }]}>{formatCurrencyOrDash(d.fixedRev)}</Text>
                  <Text style={[s.td, { flex: 1.1 }]}>{formatCurrencyOrDash(d.variableRev)}</Text>
                  <Text style={[s.td, { flex: 0.75 }]}>{d.avgProb}%</Text>
                </View>
              ))}
              <View style={s.tRowTotal} wrap={false}>
                <Text style={[s.tdBold, { flex: 1.8 }]}>Total</Text>
                <Text style={[s.tdBold, { flex: 0.55 }]}>{pipelineOnly.length}</Text>
                <Text style={[s.tdBold, { flex: 1.1 }]}>{formatCurrency(stageAggs.reduce((s, d) => s + d.fixedRev, 0))}</Text>
                <Text style={[s.tdBold, { flex: 1.1 }]}>{formatCurrency(stageAggs.reduce((s, d) => s + d.variableRev, 0))}</Text>
                <Text style={[s.td, { flex: 0.75 }]}>—</Text>
              </View>
            </View>
          </View>

          {/* Market breakdown */}
          <View style={s.col}>
            <SubHead>Market Breakdown</SubHead>
            <View style={s.table}>
              <View style={s.tHead}>
                <Text style={[s.th, { flex: 1.1 }]}>Market</Text>
                <Text style={[s.th, { flex: 0.55 }]}>#</Text>
                <Text style={[s.th, { flex: 1.3 }]}>Fixed Rev</Text>
                <Text style={[s.th, { flex: 0.65 }]}>Share</Text>
              </View>
              {marketData.map((m, i) => (
                <View key={m.loc} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
                  <Text style={[s.tdBold, { flex: 1.1 }]}>{m.code}</Text>
                  <Text style={[s.td, { flex: 0.55 }]}>{m.count}</Text>
                  <View style={{ flex: 1.3, paddingVertical: 8, paddingHorizontal: 6, gap: 4 }}>
                    <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8, color: BRAND.BLACK }}>{formatCurrencyOrDash(m.fixed)}</Text>
                    <View style={{ height: 4, backgroundColor: BRAND.GREY_LIGHT, borderRadius: 2, flexDirection: 'row' }}>
                      <View style={{ flex: m.fixed / maxMktFixed, backgroundColor: BRAND.NAVY_MID, borderRadius: 2 }} />
                      <View style={{ flex: 1 - m.fixed / maxMktFixed }} />
                    </View>
                  </View>
                  <Text style={[s.td, { flex: 0.65 }]}>{m.pct}%</Text>
                </View>
              ))}
              <View style={s.tRowTotal} wrap={false}>
                <Text style={[s.tdBold, { flex: 1.1 }]}>Total</Text>
                <Text style={[s.tdBold, { flex: 0.55 }]}>{activeProjects.length}</Text>
                <Text style={[s.tdBold, { flex: 1.3 }]}>{formatCurrency(totalFixed)}</Text>
                <Text style={[s.td, { flex: 0.65 }]}>100%</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.divider} />

        {/* Revenue Mix by Probability — full width with large bars */}
        <SubHead>Revenue Mix by Probability Category</SubHead>
        <View style={s.table}>
          <View style={s.tHead}>
            <Text style={[s.th, { flex: 1.4 }]}>Category</Text>
            <Text style={[s.th, { flex: 0.7 }]}># Opps</Text>
            <Text style={[s.th, { flex: 1.1 }]}>Fixed Revenue</Text>
            <Text style={[s.th, { flex: 1.1 }]}>Variable Rev</Text>
            <Text style={[s.th, { flex: 1.1 }]}>Prob-Adj Total</Text>
            <Text style={[s.th, { flex: 0.75 }]}>Avg Prob</Text>
            <Text style={[s.th, { flex: 2.2 }]}>Share of Pipeline</Text>
          </View>
          {probCategories.map((pc, i) => {
            const opps = activeProjects.filter(p => p.probabilityCategory === pc.cat)
            const fixed = opps.reduce((s, p) => s + p.practiceFixedUSD, 0)
            const variable = opps.reduce((s, p) => s + p.practiceVariableUSD, 0)
            const probAdj = opps.reduce((s, p) => s + p.probAdjThisYearUSD + p.probAdjFutureYearUSD, 0)
            const avgProb = opps.length ? Math.round(opps.reduce((s, p) => s + p.estimatedProbabilityPct, 0) / opps.length) : 0
            const barRatio = fixed / (totalFixed || 1)
            return (
              <View key={pc.cat} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
                <View style={{ flex: 1.4, flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, gap: 6 }}>
                  <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: pc.colour }} />
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8, color: pc.colour }}>{pc.label}</Text>
                </View>
                <Text style={[s.td, { flex: 0.7 }]}>{opps.length}</Text>
                <Text style={[s.tdBold, { flex: 1.1 }]}>{fixed > 0 ? formatCurrency(fixed) : '—'}</Text>
                <Text style={[s.td, { flex: 1.1 }]}>{variable > 0 ? formatCurrency(variable) : '—'}</Text>
                <Text style={[s.td, { flex: 1.1, color: pc.colour }]}>{probAdj > 0 ? formatCurrency(probAdj) : '—'}</Text>
                <Text style={[s.td, { flex: 0.75 }]}>{opps.length > 0 ? `${avgProb}%` : '—'}</Text>
                <View style={{ flex: 2.2, paddingVertical: 12, paddingHorizontal: 6 }}>
                  <View style={{ height: 12, backgroundColor: BRAND.GREY_LIGHT, borderRadius: 4, flexDirection: 'row' }}>
                    <View style={{ flex: Math.max(0.02, barRatio), backgroundColor: pc.colour, borderRadius: 4 }} />
                    <View style={{ flex: Math.max(0, 1 - barRatio) }} />
                  </View>
                  <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: BRAND.GREY_MID, marginTop: 2 }}>
                    {Math.round(barRatio * 100)}% of fixed pipeline
                  </Text>
                </View>
              </View>
            )
          })}
        </View>
      </View>
      <Footer weekEnding={weekEnding} />
    </Page>
  )
}

// ─── Page 5 — Team & Resource View ───────────────────────────────────────────

function TeamResourcePage({ data }: { data: WeeklyPdfData }) {
  const { roster, activeProjects, weekEnding } = data

  // "Currently Deployed" = members with active DELIVERY projects only
  const deployed = roster.filter(m => m.activeProjects.length > 0)

  function utilColour(pct: number): string {
    if (pct <= 0)  return BRAND.GREY_MID
    if (pct < 90)  return BRAND.GREEN_DARK
    if (pct <= 100) return BRAND.NAVY_MID
    return BRAND.PROB_LOW
  }

  return (
    <Page size="A4" style={s.page}>
      <Band title="Team &amp; Resource View" meta="Current deployment on active delivery projects" />
      <View style={[s.body, { paddingTop: 12 }]}>

        <SubHead>Currently Deployed on Active Delivery Projects</SubHead>
        {deployed.length === 0 ? (
          <Text style={s.accentEmpty}>No team members currently on active delivery projects.</Text>
        ) : (
          <View style={s.table}>
            <View style={s.tHead}>
              <Text style={[s.th, { flex: 1.4 }]}>Name</Text>
              <Text style={[s.th, { flex: 1.1 }]}>Level</Text>
              <Text style={[s.th, { flex: 3.6 }]}>Delivery Projects</Text>
              <Text style={[s.th, { flex: 0.7 }]}>Alloc%</Text>
              <Text style={[s.th, { flex: 0.8 }]}>Status</Text>
            </View>
            {deployed.map((m, i) => {
              const pct = m.totalAllocationPct
              const col = utilColour(pct)
              const status = pct > 100 ? 'Over' : pct >= 90 ? 'Full' : pct >= 30 ? 'Partial' : 'Available'
              const assignment = m.activeProjects.map(p => p.projectName).join(' · ')
              return (
                <View key={m.id} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
                  <Text style={[s.tdBold, { flex: 1.4 }]}>{m.name}</Text>
                  <Text style={[s.tdSmall, { flex: 1.1 }]}>{levelLabel(m.level)}</Text>
                  <Text style={[s.td, { flex: 3.6 }]}>{assignment}</Text>
                  <Text style={[s.tdBold, { flex: 0.7, color: col }]}>{pct}%</Text>
                  <Text style={[s.td, { flex: 0.8, color: col }]}>{status}</Text>
                </View>
              )
            })}
          </View>
        )}

      </View>
      <Footer weekEnding={weekEnding} />
    </Page>
  )
}

// ─── Page 6 — This Week's Movements ──────────────────────────────────────────

function MovementsPage({ data }: { data: WeeklyPdfData }) {
  const { movements, weekEnding } = data
  const { newOpportunities, stageProgressions, outcomes } = movements
  const C = { client: 2.2, mkt: 0.8, stage: 1.8, fixed: 1.0 }

  function MvTable({ entries }: { entries: MovementEntry[] }) {
    return (
      <View style={s.table}>
        <View style={s.tHead}>
          <Text style={[s.th, { flex: C.client }]}>Client</Text>
          <Text style={[s.th, { flex: C.mkt }]}>Market</Text>
          <Text style={[s.th, { flex: C.stage }]}>Stage / Outcome</Text>
          <Text style={[s.th, { flex: C.fixed }]}>Fixed Rev</Text>
        </View>
        {entries.map((e, i) => (
          <View key={`${e.client}-${i}`} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
            <Text style={[s.tdBold, { flex: C.client }]}>{e.client}</Text>
            <Text style={[s.tdMuted, { flex: C.mkt }]}>{mkt(e.location)}</Text>
            <Text style={[s.td, { flex: C.stage }]}>{shortStage(e.stage)}</Text>
            <Text style={[s.td, { flex: C.fixed }]}>{formatCurrencyOrDash(e.practiceFixedUSD)}</Text>
          </View>
        ))}
      </View>
    )
  }

  return (
    <Page size="A4" style={s.page}>
      <Band title="This Week's Movements" meta="Changes in the last 7 days" />
      <View style={s.body}>
        <View style={s.accentCard}>
          <Text style={s.accentCardTitle}>
            New Opportunities Added{newOpportunities.length > 0 ? `  ·  ${newOpportunities.length}` : ''}
          </Text>
          {newOpportunities.length === 0
            ? <Text style={s.accentEmpty}>No new opportunities added this week.</Text>
            : <MvTable entries={newOpportunities} />}
        </View>

        <View style={s.accentCard}>
          <Text style={s.accentCardTitle}>
            Stage Progressions{stageProgressions.length > 0 ? `  ·  ${stageProgressions.length}` : ''}
          </Text>
          {stageProgressions.length === 0
            ? <Text style={s.accentEmpty}>No stage progressions this week.</Text>
            : <MvTable entries={stageProgressions} />}
        </View>

        <View style={s.accentCard}>
          <Text style={s.accentCardTitle}>
            Outcomes{outcomes.length > 0 ? `  ·  ${outcomes.length}` : ''}
          </Text>
          {outcomes.length === 0
            ? <Text style={s.accentEmpty}>No outcomes recorded this week.</Text>
            : <MvTable entries={outcomes} />}
        </View>
      </View>
      <Footer weekEnding={weekEnding} />
    </Page>
  )
}

// ─── BD Sprint Page ───────────────────────────────────────────────────────────

function BdSprintPage({ data }: { data: WeeklyPdfData }) {
  const { bdSprint, weekEnding } = data
  // Column flex widths
  const C = { rank: 0.4, client: 2.0, mkt: 0.7, stage: 1.6, bdAsk: 2.8 }

  return (
    <Page size="A4" style={s.page}>
      <Band
        title="BD Priorities"
        meta={bdSprint ? bdSprint.weekLabel : 'No sprint recorded this week'}
      />
      <View style={s.body}>
        {!bdSprint || bdSprint.items.length === 0 ? (
          <View style={s.accentCard}>
            <Text style={s.accentEmpty}>
              No BD sprint priorities recorded for this week. Run the BD Sprint view in the pipeline to build the priority list before generating the report.
            </Text>
          </View>
        ) : (
          <View style={s.table}>
            {/* Header */}
            <View style={s.tHead}>
              <Text style={[s.th, { flex: C.rank, textAlign: 'center' }]}>#</Text>
              <Text style={[s.th, { flex: C.client }]}>Client</Text>
              <Text style={[s.th, { flex: C.mkt }]}>Market</Text>
              <Text style={[s.th, { flex: C.stage }]}>Stage</Text>
              <Text style={[s.th, { flex: C.bdAsk }]}>BD Ask</Text>
            </View>
            {/* Rows */}
            {bdSprint.items.map((item, i) => (
              <View key={item.id} style={i % 2 === 0 ? s.tRow : s.tRowAlt} wrap={false}>
                <Text style={[s.tdBold, { flex: C.rank, textAlign: 'center', color: BRAND.CYAN }]}>
                  {item.rank}
                </Text>
                <Text style={[s.tdBold, { flex: C.client }]}>{item.client}</Text>
                <Text style={[s.tdMuted, { flex: C.mkt }]}>{mkt(item.location)}</Text>
                <Text style={[s.td, { flex: C.stage }]}>{shortStage(item.stage)}</Text>
                <Text style={[s.td, { flex: C.bdAsk }]}>{item.bdAsk || '—'}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      <Footer weekEnding={weekEnding} />
    </Page>
  )
}

// ─── Root Document ────────────────────────────────────────────────────────────

export function WeeklyPipelineDocument({ data }: { data: WeeklyPdfData }) {
  return (
    <Document
      title={`Pipeline Manager Weekly Pipeline Report — ${data.weekEnding}`}
      author="Pipeline Manager"
      subject="Weekly Pipeline Report"
    >
      <CoverPage weekEnding={data.weekEnding} />
      <ExecutiveDashboardPage data={data} />
      <OpportunitiesPage data={data} />
      <StageMarketPage data={data} />
      <TeamResourcePage data={data} />
      <MovementsPage data={data} />
      <BdSprintPage data={data} />
    </Document>
  )
}
