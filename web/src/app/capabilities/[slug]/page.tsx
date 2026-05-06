import { notFound, redirect } from 'next/navigation'
import { getCapabilityBySlug } from '@/lib/data/capabilities'
import { CapabilityDetailClient } from './CapabilityDetailClient'

interface Props {
  params: Promise<{ slug: string }>
}

// Redirects for old slugs (pre-domain-split) → new suffixed equivalents
const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  'strategy-transformation':     'strategy-transformation-hc',
  'operational-effectiveness':   'operational-effectiveness-hc',
  'investment-transaction':      'investment-transaction-hc',
  'commercial-growth':           'commercial-growth-hc',
  'ai-digital-transformation':   'ai-digital-transformation-hc',
  'regulatory-sustainability':   'regulatory-sustainability-hc',
  'performance-transformation':  'performance-transformation-hc',
  'org-effectiveness':           'org-effectiveness-hc',
  'clinical-care-excellence':    'clinical-care-excellence-hc',
  'r-and-d':                     'r-and-d-ls',
  'corporate-functions':         'corporate-functions-ls',
}

export default async function CapabilityDetailPage({ params }: Props) {
  const { slug } = await params

  const newSlug = LEGACY_SLUG_REDIRECTS[slug]
  if (newSlug) redirect(`/capabilities/${newSlug}`)

  const capability = await getCapabilityBySlug(slug)

  if (!capability) notFound()

  return (
    <div className="space-y-4">
      <CapabilityDetailClient capability={capability} />
    </div>
  )
}
