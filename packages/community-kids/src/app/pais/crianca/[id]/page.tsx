import type { EnrollmentFollowUpView } from '@sistemazero/core/institutions'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/openrouter-transcribe'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/kids/profiles-unavailable'
import { childFollowUpEnrollments } from '@/lib/codigo-inscricao'
import { requestedStudyDestination } from '@/lib/entry-destination'
import { canViewParentArea } from '@/lib/parent-view-session'
import { familyAccessReady } from '@/lib/study-access-view'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { listEnrollments, readEnrollmentFollowUp } from '@/server/institution-enrollments'
import { listAvatarsByProfileIdsReadonly } from '@/server/members'
import { readParentDashboard } from '@/server/parent-dashboard'
import { readParentLearner } from '@/server/parent-learner-directory'
import { listReadonly } from '@/server/profiles'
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
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  const { id } = await params
  const query = await searchParams
  const studentDestination = requestedStudyDestination(query.aluno) ?? undefined
  const entry = await readParentLearner(id)
  if (entry.kind === 'unauthorized') redirect('/login/responsavel')
  if (entry.kind === 'not_found' || entry.kind === 'forbidden')
    redirect(familyHref(studentDestination))
  if (entry.kind !== 'ok') return <ProfilesUnavailable />
  if (entry.value.kind === 'guarded_profile') {
    const profile = entry.value.profile
    const dashboard = profile.guardian.permissions.includes('read_progress')
      ? await readParentDashboard(profile.profileId)
      : null
    return (
      <GuardedChildClient
        key={profile.profileId}
        accountId={session.id}
        parentName={session.firstName}
        profile={profile}
        dashboard={dashboard}
        initialTab={childTabOf(query.aba)}
        studentDestination={studentDestination}
      />
    )
  }
  const profilesRes = await listReadonly()
  if (profilesRes.status !== 200) return <ProfilesUnavailable />
  const profiles = profilesRes.body?.profiles ?? []
  const profile = profiles.find((item) => item.id === id)
  // Criança de outra família (ou removida): de volta à Família, sem dizer se o perfil existe.
  if (!profile) redirect(familyHref(studentDestination))
  const ids = profiles.map((item) => item.id)
  const [avatars, access, institutionPlans] = await Promise.all([
    listAvatarsByProfileIdsReadonly([profile.id]).catch(() => null),
    listFamilyGrantsReadonly(ids),
    readInstitutionPlans(profile.id),
  ])
  const photoUrl =
    avatars?.status === 200 ? (avatars.body?.avatars?.[profile.id]?.photoUrl ?? null) : null
  const familyReady = familyAccessReady(
    Object.fromEntries(ids.map((profileId) => [profileId, access[profileId] ?? null])),
  )
  return (
    <ChildClient
      accountId={session.id}
      parentName={session.firstName}
      profile={profile}
      photoUrl={photoUrl}
      initialTab={childTabOf(query.aba)}
      familyReady={familyReady}
      voiceAvailable={isVoiceInputConfigured()}
      studentDestination={studentDestination}
      institutionPlans={institutionPlans}
    />
  )
}

/**
 * Lote 19 (10.3): o acompanhamento de cada inscrição confirmada de clínica ou projeto desta
 * criança (costuma ser uma). Melhor esforço: sem a lista, ou sem a leitura de uma delas, o bloco
 * daquela inscrição some.
 */
async function readInstitutionPlans(profileId: string): Promise<EnrollmentFollowUpView[]> {
  const enrollments = await listEnrollments().catch(() => null)
  const reads = await Promise.all(
    childFollowUpEnrollments(enrollments, profileId).map((item) =>
      readEnrollmentFollowUp(item.id).catch(() => null),
    ),
  )
  return reads.flatMap((read) => (read?.kind === 'ok' ? [read.value] : []))
}
