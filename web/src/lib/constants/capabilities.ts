import type { CapabilityMaturity, CapabilityDomain, CapabilityRole, CompetencyLevel, AssetType } from '../types/capabilities'

export const CAPABILITY_MATURITY: Record<CapabilityMaturity, {
  label:       string
  textColor:   string
  bgColor:     string
  borderColor: string
}> = {
  core: {
    label:       'Core',
    textColor:   'text-violet-700',
    bgColor:     'bg-violet-50',
    borderColor: 'border-violet-200',
  },
  incubating: {
    label:       'Incubating',
    textColor:   'text-amber-700',
    bgColor:     'bg-amber-50',
    borderColor: 'border-amber-200',
  },
}

export const CAPABILITY_ROLES: Record<CapabilityRole, {
  label:       string
  textColor:   string
  bgColor:     string
  borderColor: string
  description: string
}> = {
  champion: {
    label:       'Champion',
    textColor:   'text-violet-700',
    bgColor:     'bg-violet-50',
    borderColor: 'border-violet-200',
    description: 'Accountable for this sub-capability in their market. Drives IP development, leads on pitches, and reviews delivery quality.',
  },
  practitioner: {
    label:       'Practitioner',
    textColor:   'text-slate-600',
    bgColor:     'bg-slate-50',
    borderColor: 'border-slate-200',
    description: 'Can independently staff and lead client engagements in this sub-capability.',
  },
}

export const CAPABILITY_ROLE_ORDER: CapabilityRole[] = ['champion', 'practitioner']

export const COMPETENCY_LEVELS: Record<CompetencyLevel, {
  label:       string
  textColor:   string
  bgColor:     string
  borderColor: string
  description: string
}> = {
  emerging: {
    label:       'Emerging',
    textColor:   'text-slate-500',
    bgColor:     'bg-slate-50',
    borderColor: 'border-slate-200',
    description: 'Building foundational experience; contributed to at least one engagement but not yet independently leading.',
  },
  proficient: {
    label:       'Proficient',
    textColor:   'text-blue-600',
    bgColor:     'bg-blue-50',
    borderColor: 'border-blue-200',
    description: 'Proven delivery capability; can independently staff and lead standard engagements in this sub-capability.',
  },
  advanced: {
    label:       'Advanced',
    textColor:   'text-violet-600',
    bgColor:     'bg-violet-50',
    borderColor: 'border-violet-200',
    description: 'Strong track record across multiple engagements; brings depth and often helps develop junior team members.',
  },
  expert: {
    label:       'Expert',
    textColor:   'text-amber-700',
    bgColor:     'bg-amber-50',
    borderColor: 'border-amber-200',
    description: 'Recognised authority; shapes methodology, contributes to thought leadership, and is the go-to name for complex or high-stakes work.',
  },
}

export const COMPETENCY_LEVEL_ORDER: CompetencyLevel[] = ['emerging', 'proficient', 'advanced', 'expert']

// Champions can be assigned to any individual GeographicMarket (from lib/constants/pipeline.ts).
// Use ALL_MARKETS from lib/utils/pipeline-calculations.ts and MARKET_META from lib/constants/pipeline.ts
// for display (MARKET_META[m].code gives the 3-letter code, MARKET_META[m].iso gives the country code).
// Max 1 champion per sub-capability per market. Every sub-capability is now domain-specific.

export const CAPABILITY_DOMAINS: Record<CapabilityDomain, {
  label:       string
  textColor:   string
  bgColor:     string
  borderColor: string
  icon:        string  // Phosphor component name
}> = {
  healthcare: {
    label:       'Healthcare',
    textColor:   'text-emerald-700',
    bgColor:     'bg-emerald-50',
    borderColor: 'border-emerald-200',
    icon:        'FirstAidKit',
  },
  life_sciences: {
    label:       'Life Sciences',
    textColor:   'text-blue-700',
    bgColor:     'bg-blue-50',
    borderColor: 'border-blue-200',
    icon:        'Flask',
  },
}

export const ASSET_TYPES: Record<AssetType, {
  label: string
  icon:  string   // Phosphor component name
  color: string   // Tailwind colour token — use as text-{color}-600, bg-{color}-50, etc.
}> = {
  methodology:        { label: 'Methodology',        icon: 'BookOpen',      color: 'violet'  },
  proposal_template:  { label: 'Proposal Template',  icon: 'FileText',      color: 'blue'    },
  case_study:         { label: 'Case Study',         icon: 'ClipboardText', color: 'emerald' },
  thought_leadership: { label: 'Thought Leadership', icon: 'Lightbulb',     color: 'amber'   },
  benchmark_data:     { label: 'Benchmark Data',     icon: 'ChartBar',      color: 'cyan'    },
  model:              { label: 'Model',              icon: 'Table',         color: 'indigo'  },
  training_material:  { label: 'Training Material',  icon: 'GraduationCap', color: 'rose'    },
}
