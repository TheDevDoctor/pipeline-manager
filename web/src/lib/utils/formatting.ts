/**
 * Format a USD value in millions — always. e.g. $1.3M, $0.6M.
 * Use this everywhere a revenue figure is displayed to the user.
 * Never use K notation: consistency across the UI matters more than precision.
 */
export function formatCurrency(value: number): string {
  return (
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value / 1_000_000) + 'M'
  )
}

/** Alias for formatCurrency — kept for chart contexts where the name is more descriptive. */
export const formatMillions = formatCurrency

export function formatCurrencyFull(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatCurrencyOrDash(value: number): string {
  if (value === 0) return '—'
  return formatCurrency(value)
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}
