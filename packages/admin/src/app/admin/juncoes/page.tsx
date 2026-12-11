import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { ProfileMergeRevertClient } from './profile-merge-revert-client'

export const dynamic = 'force-dynamic'
export default async function ProfileMergeRevertsPage() {
  const session = await getSession()
  if (session?.status !== 'active' || session.role !== 'superadmin') redirect('/login')
  const sid = IdentityUuidSchema.safeParse(session.regularSessionId)
  if (!sid.success) redirect('/login')
  return <ProfileMergeRevertClient key={sid.data} documentSessionId={sid.data} />
}
