import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { GuardianReviewClient } from './guardian-review-client'

export const dynamic = 'force-dynamic'

export default async function GuardianReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ caso?: string }>
}) {
  const session = await getSession()
  if (session?.status !== 'active' || !TEAM_ADMIN_ROLES.some((role) => role === session.role))
    redirect('/login')
  const sid = IdentityUuidSchema.safeParse(session.regularSessionId)
  if (!sid.success) redirect('/login')
  const selected = IdentityUuidSchema.safeParse((await searchParams).caso)
  return (
    <GuardianReviewClient
      key={sid.data}
      documentSessionId={sid.data}
      initialCaseId={selected.success ? selected.data : null}
    />
  )
}
