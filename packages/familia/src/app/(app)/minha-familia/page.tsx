import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { resolveProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { getProfileAllowanceReadonly, listChildAvatarsReadonly } from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { parentDirectoryGroups } from './parent-directory-presentation'
import { childHref } from './parent-routes'
import { ParentsClient } from './parents-client'

export const dynamic = 'force-dynamic'

export default async function ParentsPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string; aluno?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const params = await searchParams
  const [profilesRes, allowanceRes, publicIdentity] = await Promise.all([
    readParentLearnerDirectory(),
    getProfileAllowanceReadonly(),
    isOwnAdultAccountSession(session) ? readPublicIdentityReadonly() : null,
  ])
  if (profilesRes.kind === 'unauthorized') redirect('/login')
  if (profilesRes.kind !== 'ok') return <ProfilesUnavailable />
  const { legacy: profiles, guarded } = parentDirectoryGroups(profilesRes.value)
  // O atalho antigo de reautenticação (`?child=`) abre a página da criança, onde mora o acesso.
  const studentDestination = requestedStudyDestination(params.aluno) ?? undefined
  if (
    params.child &&
    profilesRes.value.some((entry) => parentDirectoryProfileId(entry) === params.child)
  )
    redirect(childHref(params.child, 'aparelhos', studentDestination))
  const allowance = resolveProfileAllowance({
    status: allowanceRes.status,
    maxProfiles: allowanceRes.body?.maxProfiles,
  })
  // As crianças dos dois formatos (a convertida para a guarda nova, 07/12/2026, também).
  // A foto e os aparelhos da guarda nova só para o responsável principal (na família convertida,
  // o titular): o acompanhante não dispara as leituras de quem é dono da família.
  const ids = [
    ...profiles.map((profile) => profile.id),
    ...guarded.filter((p) => p.guardian.role === 'principal').map((p) => p.profileId),
  ]
  // As autorizações de cada criança: o aviso de vencimento segue o estado REAL da família desde o
  // primeiro quadro, não só o painel que o responsável abrir.
  const [avatars, access] = await Promise.all([
    ids.length ? listChildAvatarsReadonly(ids).catch(() => null) : null,
    listFamilyGrantsReadonly(ids),
  ])
  const photos = Object.fromEntries(
    Object.entries(avatars?.status === 200 ? (avatars.body?.avatars ?? {}) : {}).map(
      ([id, view]) => [id, view.photoUrl ?? null],
    ),
  )
  return (
    <ParentsClient
      accountId={session.id}
      parentName={session.firstName}
      initialProfiles={profiles}
      guardedProfiles={guarded}
      profileAllowance={allowance}
      avatarPhotoByProfile={photos}
      initialAccess={access}
      studentDestination={studentDestination}
      voiceAvailable={isVoiceInputConfigured()}
      publicIdentity={publicIdentity}
    />
  )
}
