// Confidential brand palette — PDF-only, never import in UI components

export const BRAND = {
  NAVY_DEEP:    '#04243C',   // primary headers, cover background, section bands
  NAVY_MID:     '#003087',   // secondary headers, table header rows
  CYAN:         '#00B5E2',   // accent colour, KPI highlights, divider lines
  GREEN_DARK:   '#007A53',   // positive indicators (won, confirmed revenue)
  GREEN_BRIGHT: '#00A862',   // secondary positive accent
  GREY_MID:     '#6B7280',   // body text, secondary labels
  GREY_LIGHT:   '#F3F4F6',   // alternating table rows, card backgrounds
  WHITE:        '#FFFFFF',
  BLACK:        '#111827',   // primary body text

  // Probability category → palette equivalents
  PROB_CONFIRMED: '#007A53', // Confirmed (100%) → GREEN_DARK
  PROB_HIGH:      '#003087', // High (70–99%)    → NAVY_MID
  PROB_MODERATE:  '#D97706', // Moderate (30–69%) → amber (safe)
  PROB_LOW:       '#BE123C', // Low (<30%)        → rose (safe)
} as const

// Stage breakdown bar — 4 segments in a navy→cyan progression
export const STAGE_COLOURS = [
  '#003087', // Exploratory Discussions    → NAVY_MID
  '#005FA3', // Proposal Under Development → mid-blue
  '#0086C9', // Proposal Submitted         → lighter blue
  '#00B5E2', // Invited to Pitch           → CYAN
] as const
