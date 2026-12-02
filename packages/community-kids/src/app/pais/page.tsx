import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { SKILL_IDS, SKILLS } from '@sistemazero/core/skills'
import { lessonNumbers } from '@sistemazero/member-shell/lib/course-outline'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/openrouter-transcribe'
import { redirect } from 'next/navigation'
import { ProfilesNotIncluded, ProfilesUnavailable } from '@/components/kids/profiles-unavailable'
import { enrollmentAlerts, followUpCards } from '@/lib/codigo-inscricao'
import { requestedStudyDestination } from '@/lib/entry-destination'
import { canViewParentArea } from '@/lib/parent-view-session'
import { resolveProfileAllowance } from '@/lib/profile-allowance'
import type { CatalogCourseView } from '@/lib/types'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { listEnrollments } from '@/server/institution-enrollments'
import {
  getMyCourse,
  getProfileAllowanceReadonly,
  listAvatarsByProfileIdsReadonly,
  listParentCatalog,
  listParentCourses,
} from '@/server/members'
import { loadParentSaleOffers } from '@/server/parent-course-offers'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { resolveParentArea } from './parent-access'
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
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  const params = await searchParams
  const [profilesRes, allowanceRes, parentCourses] = await Promise.all([
    readParentLearnerDirectory(),
    getProfileAllowanceReadonly(),
    // Os cursos para pais da conta: best-effort, nunca derrubam o Início.
    listParentCourses().catch(() => null),
  ])
  if (profilesRes.kind === 'unauthorized') redirect('/login/responsavel')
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
  // A régua única do Início e da Família (`resolveParentArea`): quem comprou só um curso para
  // pais (15/11/2026) entra no Início, que leva ao curso.
  const area = resolveParentArea({
    profilesCount: profiles.length + guarded.length,
    allowance,
    parentCourses,
  })
  if (area.tela === 'indisponivel') return <ProfilesUnavailable reason="allowance" />
  if (area.tela === 'nao-incluido') return <ProfilesNotIncluded />
  const { purpose, courses } = area
  const ids = profiles.map((profile) => profile.id)
  // As autorizações de cada criança: o guia e o aviso de vencimento seguem o estado REAL da
  // família desde o primeiro quadro, não só o painel que o responsável abrir.
  const [avatars, access, parentLessonIds, enrollments] = await Promise.all([
    ids.length ? listAvatarsByProfileIdsReadonly(ids).catch(() => null) : null,
    listFamilyGrantsReadonly(ids),
    loadSkillLessonIds(courses.map((course) => course.courseSlug)),
    // A inscrição pelo código esperando a criança (lote 14): melhor esforço, nunca derruba o Início.
    listEnrollments().catch(() => null),
  ])
  const parentCourse =
    courses.find((course) => course.progress.percent > 0 && course.progress.percent < 100) ??
    courses.find((course) => course.progress.percent < 100) ??
    null
  // Sem curso para pais liberado, a lateral vende o primeiro curso fechado que tem oferta de
  // venda no catálogo (melhor esforço: sem ele, o convite de sempre para conhecer os cursos).
  let saleCourse: { course: CatalogCourseView; offer: CommerceCatalogOffer } | null = null
  if (!parentCourse) {
    const catalog = await listParentCatalog().catch(() => null)
    const closed =
      catalog?.status === 200
        ? (catalog.body?.courses ?? []).filter((course) => !course.hasAccess)
        : []
    const offers = await loadParentSaleOffers(closed)
    const course = closed.find((item) => offers[item.courseSlug])
    if (course) saleCourse = { course, offer: offers[course.courseSlug] as CommerceCatalogOffer }
  }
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
      parentCourse={parentCourse}
      ownedParentCourseSlugs={courses.map((course) => course.courseSlug)}
      parentLessonIds={parentLessonIds}
      saleCourse={saleCourse}
      purpose={purpose}
      enrollmentAlerts={enrollmentAlerts(enrollments)}
      followUps={followUpCards(enrollments)}
    />
  )
}

/**
 * A dica da habilidade da semana (Mapa de habilidades, lote 6) abre a aula do curso para pais: o id
 * de cada aula pelo número (`<slug>:<número>`), só dos cursos que a família tem. Melhor esforço: sem
 * a leitura, o link abre a página do curso.
 */
async function loadSkillLessonIds(owned: readonly string[]): Promise<Record<string, string>> {
  const slugs = [...new Set(SKILL_IDS.map((id) => SKILLS[id].parentLesson.courseSlug))].filter(
    (slug) => owned.includes(slug),
  )
  const ids: Record<string, string> = {}
  await Promise.all(
    slugs.map(async (slug) => {
      const res = await getMyCourse(slug).catch(() => null)
      if (res?.status !== 200 || !res.body) return
      for (const [lessonId, number] of lessonNumbers(res.body.modules))
        ids[`${slug}:${number}`] = lessonId
    }),
  )
  return ids
}
