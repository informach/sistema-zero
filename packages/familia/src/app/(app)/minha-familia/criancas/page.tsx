import { resolveProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { getProfileAllowanceReadonly, listChildAvatarsReadonly } from '@/server/members'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { readChildrenSchoolsReadonly } from '@/server/school-routes'
import { getSession } from '@/server/session'
import { parentDirectoryGroups } from '../parent-directory-presentation'
import { FamilyClient } from './family-client'

export const dynamic = 'force-dynamic'

/**
 * As crianças de "Minha família": um cartão por filho, o lugar de mais um e as regras do
 * Arquipélago que valem para todos. O que pede atenção fica no Resumo (`/minha-familia`).
 */
export default async function FamilyPage({
  searchParams,
}: {
  searchParams: Promise<{ aluno?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const params = await searchParams
  const [profilesRes, allowanceRes] = await Promise.all([
    readParentLearnerDirectory(),
    getProfileAllowanceReadonly(),
  ])
  if (profilesRes.kind === 'unauthorized') redirect('/login')
  if (profilesRes.kind !== 'ok') return <ProfilesUnavailable />
  const { legacy: profiles, guarded } = parentDirectoryGroups(profilesRes.value)
  const allowance = resolveProfileAllowance({
    status: allowanceRes.status,
    maxProfiles: allowanceRes.body?.maxProfiles,
  })
  // A entrada adulta não depende de criança: sem filhos, a página mostra o lugar do primeiro com o
  // limite do plano. Só sem saber o limite (e sem criança) é que pede para tentar de novo.
  if (!profiles.length && !guarded.length && allowance.kind === 'unavailable')
    return <ProfilesUnavailable reason="allowance" />
  // As crianças dos dois formatos: a convertida para a guarda nova (07/12/2026) tem a mesma foto,
  // os mesmos aparelhos e os mesmos números do cartão antigo.
  // A foto e os aparelhos da guarda nova só para o responsável principal (na família convertida,
  // o titular): o acompanhante não dispara as leituras de quem é dono da família.
  const ids = [
    ...profiles.map((profile) => profile.id),
    ...guarded.filter((p) => p.guardian.role === 'principal').map((p) => p.profileId),
  ]
  // Lote F: a escola de cada filho (o selo do cartão); sem leitura, o cartão segue sem o selo.
  const [avatars, access, schools] = await Promise.all([
    ids.length ? listChildAvatarsReadonly(ids).catch(() => null) : null,
    listFamilyGrantsReadonly(ids),
    readChildrenSchoolsReadonly([
      ...profiles.map((profile) => profile.id),
      ...guarded.map((p) => p.profileId),
    ]),
  ])
  const photos = Object.fromEntries(
    Object.entries(avatars?.status === 200 ? (avatars.body?.avatars ?? {}) : {}).map(
      ([id, view]) => [id, view.photoUrl ?? null],
    ),
  )
  return (
    <FamilyClient
      parentName={session.firstName}
      profiles={profiles}
      guardedProfiles={guarded}
      profileAllowance={allowance}
      avatarPhotoByProfile={photos}
      access={access}
      schoolByProfile={schools}
      studentDestination={requestedStudyDestination(params.aluno) ?? undefined}
      semAreaDaCrianca={!profiles.length && !guarded.length}
    />
  )
}
