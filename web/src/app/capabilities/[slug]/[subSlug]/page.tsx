import { notFound } from 'next/navigation'
import { getSubCapabilityBySlug } from '@/lib/data/capabilities'
import { SubCapabilityDetailClient } from './SubCapabilityDetailClient'

interface Props {
  params: Promise<{ slug: string; subSlug: string }>
}

export default async function SubCapabilityDetailPage({ params }: Props) {
  const { slug, subSlug } = await params
  const subCap = await getSubCapabilityBySlug(subSlug)

  if (!subCap || subCap.capabilitySlug !== slug) notFound()

  return <SubCapabilityDetailClient subCap={subCap} />
}
