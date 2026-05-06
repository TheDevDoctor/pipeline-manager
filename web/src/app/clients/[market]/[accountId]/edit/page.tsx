import { notFound } from 'next/navigation'
import { getAccountDetail, getTeamMembers } from '@/lib/data/accounts'
import { AccountEditClient } from './AccountEditClient'

interface Props {
  params: Promise<{ market: string; accountId: string }>
}

export default async function AccountEditPage({ params }: Props) {
  const { market, accountId } = await params
  const [detail, practiceTeam] = await Promise.all([getAccountDetail(accountId), getTeamMembers()])

  if (!detail) notFound()
  if (detail.market.code.toLowerCase() !== market.toLowerCase()) notFound()

  return <AccountEditClient detail={detail} practiceTeam={practiceTeam} />
}
