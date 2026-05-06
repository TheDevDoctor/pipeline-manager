import { notFound } from 'next/navigation'
import { getAccountDetail } from '@/lib/data/accounts'
import { getProjectsByAccountId } from '@/lib/data/pipeline'
import { AccountDetailClient } from './AccountDetailClient'
import { safeReturnUrl } from '@/lib/utils/cn'

interface Props {
  params: Promise<{ market: string; accountId: string }>
  searchParams: Promise<{ returnTo?: string }>
}

export default async function AccountDetailPage({ params, searchParams }: Props) {
  const { market, accountId } = await params
  const { returnTo } = await searchParams

  const [detail, projects] = await Promise.all([
    getAccountDetail(accountId),
    getProjectsByAccountId(accountId),
  ])

  if (!detail) notFound()

  // Ensure URL market param matches the account's actual market
  if (detail.market.code.toLowerCase() !== market.toLowerCase()) notFound()

  const safeReturnTo = safeReturnUrl(returnTo, `/clients/${market}`)

  return <AccountDetailClient detail={detail} projects={projects} returnTo={safeReturnTo} />
}
