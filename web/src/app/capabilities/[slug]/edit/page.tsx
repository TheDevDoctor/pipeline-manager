import { notFound } from 'next/navigation'
import { getCapabilityBySlug } from '@/lib/data/capabilities'
import { CapabilityEditClient } from './CapabilityEditClient'

interface Props {
  params: Promise<{ slug: string }>
}

export default async function CapabilityEditPage({ params }: Props) {
  const { slug } = await params
  const capability = await getCapabilityBySlug(slug)

  if (!capability) notFound()

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <CapabilityEditClient capability={capability} />
    </div>
  )
}
