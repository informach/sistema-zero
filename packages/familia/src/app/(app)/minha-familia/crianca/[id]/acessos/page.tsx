import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearner } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { familyHref } from '../../../parent-routes'
import { ProfileSeats } from './profile-seats'

export const dynamic = 'force-dynamic'

export default async function ProfileSeatsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const { id } = await params
  const entry = await readParentLearner(id)
  if (entry.kind === 'unauthorized') redirect('/login')
  if (entry.kind === 'not_found' || entry.kind === 'forbidden') redirect(familyHref())
  if (entry.kind !== 'ok') return <ProfilesUnavailable />
  const item = entry.value
  if (
    item.kind === 'guarded_profile' &&
    !item.profile.guardian.permissions.includes('organize_activities')
  )
    redirect(familyHref())
  return (
    <ProfileSeats
      profileId={id}
      parentName={session.firstName}
      label={item.kind === 'guarded_profile' ? item.profile.label : item.profile.name}
    />
  )
}
