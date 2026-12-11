import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listChildAvatarsReadonly } from '@/server/members'
import { multiplayerControlsOffered } from '@/server/multiplayer-controls'
import { readParentDashboard } from '@/server/parent-dashboard'
import { readParentLearner } from '@/server/parent-learner-directory'
import { listReadonly } from '@/server/profiles'
import { readChildSchoolReadonly } from '@/server/school-routes'
import { getSession } from '@/server/session'
import { childTabOf, familyHref } from '../../parent-routes'
import { ChildClient } from './child-client'
import { GuardedChildClient } from './guarded-child-client'

export const dynamic = 'force-dynamic'

export default async function ChildPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ aba?: string; aluno?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const { id } = await params
  const query = await searchParams
  const studentDestination = requestedStudyDestination(query.aluno) ?? undefined
  const entry = await readParentLearner(id)
  if (entry.kind === 'unauthorized') redirect('/login')
  if (entry.kind === 'not_found' || entry.kind === 'forbidden')
    redirect(familyHref(studentDestination))
  if (entry.kind !== 'ok') return <ProfilesUnavailable />
  if (entry.value.kind === 'guarded_profile') {
    const profile = entry.value.profile
    // Lote F: a escola do filho (a aba Escola); sem matrícula ativa ou sem leitura, a aba não aparece.
    const [dashboard, school] = await Promise.all([
      profile.guardian.permissions.includes('read_progress')
        ? readParentDashboard(profile.profileId)
        : null,
      readChildSchoolReadonly(profile.profileId),
    ])
    return (
      <GuardedChildClient
        key={profile.profileId}
        accountId={session.id}
        parentName={session.firstName}
        profile={profile}
        dashboard={dashboard}
        school={school?.enrollments.length ? school : null}
        initialTab={childTabOf(query.aba)}
        studentDestination={studentDestination}
        multiplayerControls={multiplayerControlsOffered()}
      />
    )
  }
  const profilesRes = await listReadonly()
  if (profilesRes.status !== 200) return <ProfilesUnavailable />
  const profiles = profilesRes.body?.profiles ?? []
  const profile = profiles.find((item) => item.id === id)
  // Criança de outra família (ou removida): de volta à Família, sem dizer se o perfil existe.
  if (!profile) redirect(familyHref(studentDestination))
  const [avatars, school] = await Promise.all([
    listChildAvatarsReadonly([profile.id]).catch(() => null),
    readChildSchoolReadonly(profile.id),
  ])
  const photoUrl =
    avatars?.status === 200 ? (avatars.body?.avatars?.[profile.id]?.photoUrl ?? null) : null
  return (
    <ChildClient
      accountId={session.id}
      parentName={session.firstName}
      profile={profile}
      photoUrl={photoUrl}
      school={school?.enrollments.length ? school : null}
      initialTab={childTabOf(query.aba)}
      voiceAvailable={isVoiceInputConfigured()}
      studentDestination={studentDestination}
      multiplayerControls={multiplayerControlsOffered()}
    />
  )
}
