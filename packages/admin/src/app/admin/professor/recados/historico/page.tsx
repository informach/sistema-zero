import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { notFound } from 'next/navigation'
import { getSession } from '@/server/session'
import { Review } from './review'

export const dynamic = 'force-dynamic'

export default async function HistoryPage() {
  const session = await getSession()
  if (!session || !TEAM_ADMIN_ROLES.some((role) => role === session.role)) notFound()
  return <Review />
}
