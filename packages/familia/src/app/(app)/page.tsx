import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses, studyCourseOf } from '@sistemazero/member-shell/lib/course-view'
import {
  canAddProfile,
  resolveProfileAllowance,
} from '@sistemazero/member-shell/lib/profile-allowance'
import { BookOpen, Play } from 'lucide-react'
import Link from 'next/link'
import { attentionItems } from '@/app/(app)/minha-familia/_components/attention-list'
import {
  parentDirectoryEnrichmentTargets,
  parentDirectoryGroups,
} from '@/app/(app)/minha-familia/parent-directory-presentation'
import { CourseCard } from '@/components/community/course-card'
import { ContinueCard } from '@/components/community/home/continue-card'
import { RecadosCard } from '@/components/community/home/recados-card'
import { RhythmCard } from '@/components/community/home/rhythm-card'
import { PageBand, PageBody, SectionHeader } from '@/components/community/page'
import { ChildWeekSection } from '@/components/familia/home/child-week'
import { PorOndeSeguir, VagaParaCrianca } from '@/components/familia/home/por-onde-seguir'
import { PrecisaDeVoce } from '@/components/familia/home/precisa-de-voce'
import { SavedShelf } from '@/components/familia/home/saved-shelf'
import { SchoolOnlyHome } from '@/components/familia/school/school-only-home'
import { greetingFor } from '@/lib/course-levels'
import { nextLessonOf } from '@/lib/course-outline'
import { type LearnCourse, nextTrackCourse, savedShelf } from '@/lib/learn-shelves'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { readFamilyChildren } from '@/server/family-children'
import {
  getCourseNextStepReadonly,
  getMyCourse,
  getProfileAllowanceReadonly,
  getTeacherThreadsUnreadReadonly,
  listCatalog,
  listMyCourses,
  listSavedCoursesReadonly,
  listTeacherThreadsReadonly,
} from '@/server/members'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { readChildrenSchoolsReadonly } from '@/server/school-routes'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * O Início do Família no redesenho pelo perfil Realizador (12/12/2026). Duas experiências:
 * - COM perfil de criança: o que precisa de você, o curso de onde parou, a semana de cada filho e,
 *   embaixo, os cursos para você, os recados e o ritmo;
 * - SEM perfil de criança: tudo é da pessoa (o curso, os recados, o ritmo, "Por onde seguir" e os
 *   cursos), sem falar de filho. Com vaga no plano, um cartão discreto para cadastrar uma criança.
 * Cada parte some sozinha quando o dado não existe.
 */
export default async function HomePage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const nativeCourses = requireStudyCourses(collection.body)
  const user = await getSession()
  const [courses, threads, unread, catalog, saved, children, tracks] = await Promise.all([
    Promise.resolve(collection),
    listTeacherThreadsReadonly().catch(() => null),
    getTeacherThreadsUnreadReadonly().catch(() => null),
    listCatalog().catch(() => null),
    listSavedCoursesReadonly().catch(() => null),
    readFamilyChildren(user),
    // As trilhas do adulto (Realizador e livres): o próximo curso segue a ordem delas. Melhor
    // esforço: sem a leitura, vale o continuar de sempre.
    shell.members.bandTracksReadonly().catch(() => null),
  ])
  if (courses.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  const myCourses = nativeCourses
  const nextCourse = nextTrackCourse(tracks, myCourses)
  const detail = nextCourse ? await getMyCourse(nextCourse.courseSlug).catch(() => null) : null
  const course = studyCourseOf(detail?.status === 200 ? detail.body : null)
  // O próximo passo anotado ao parar ou no fim da aula (Realizador): melhor esforço.
  const nextStepRead = course
    ? await getCourseNextStepReadonly(course.slug).catch(() => null)
    : null
  const nextStep = nextStepRead?.status === 200 ? (nextStepRead.body?.nextStep?.text ?? null) : null
  const candidate = course ? nextLessonOf(course) : null
  // Curso cujas aulas já estão todas feitas não tem aula para continuar: o cartão sai.
  const next = candidate && !candidate.lesson.completed ? candidate : null

  const recentThreads = threads?.status === 200 ? (threads.body?.threads ?? []).slice(0, 2) : []
  const unreadCount =
    unread?.status === 200
      ? (unread.body?.count ?? 0)
      : recentThreads.filter((thread) => thread.unread).length

  const catalogCourses = catalog?.status === 200 ? (catalog.body?.courses ?? []) : []
  const progressBySlug = new Map(myCourses.map((item) => [item.courseSlug, item.progress]))
  const savedCourses = savedShelf(
    saved?.status === 200 ? (saved.body?.courses ?? []) : [],
    catalogCourses.map(
      (item): LearnCourse => ({
        ...item,
        progress: progressBySlug.get(item.courseSlug) ?? null,
        continueLessonId:
          myCourses.find((mine) => mine.courseId === item.courseId)?.continueLessonId ?? null,
      }),
    ),
  )
  const temCrianca = children.length > 0
  const onlyChild = children.length === 1 ? children[0] : null

  const firstName = user?.firstName?.trim()
  const greeting = `${greetingFor(new Date())}${firstName ? `, ${firstName}` : ''}`

  // Lote F (F7): a família que só tem o acesso da escola (filho com matrícula ativa, nenhum curso e
  // nenhum plano da família) vê o Início da escola. Plano que não deu para ler não vira "sem plano".
  if (children.length > 0 && myCourses.length === 0) {
    const schools = await readChildrenSchoolsReadonly(children.map((child) => child.id))
    const items = children.flatMap((child) => {
      const school = schools[child.id]
      return school?.enrollments.length ? [{ ...child, school }] : []
    })
    if (items.length > 0) {
      const plan = await shell.familyPlans.readFamilyPlan().catch(() => ({ state: 'unknown' }))
      if (plan.state === 'none') return <SchoolOnlyHome greeting={greeting} items={items} />
    }
  }

  // Com filhos: os aparelhos que pedem uma decisão (sem autorização, vencendo, vencidos). A mesma
  // leitura da Minha família; o diretório já foi lido nesta requisição (`cache`).
  const aparelhos = temCrianca ? await aparelhosPendentes(children).catch(() => []) : []

  // Sem perfil de criança: a vaga do plano decide se aparece o cartão de cadastrar uma criança.
  const allowance = temCrianca ? null : await getProfileAllowanceReadonly().catch(() => null)
  const vagaParaCrianca =
    allowance !== null &&
    canAddProfile(
      resolveProfileAllowance({
        status: allowance.status,
        maxProfiles: allowance.body?.maxProfiles,
      }),
      0,
    )

  const lead = next
    ? `Sua próxima aula é a ${next.number}: ${next.lesson.title}. Está tudo salvo do jeito que você deixou.`
    : nextCourse && !course
      ? `Continue o curso ${nextCourse.title}.`
      : myCourses.length > 0
        ? 'Escolha um curso para continuar de onde parou.'
        : 'Assim que sua compra for confirmada, seus cursos aparecem aqui.'

  const continuar =
    next && course ? (
      <ContinueCard course={course} next={next} nextStep={nextStep} />
    ) : nextCourse && !course ? (
      // O detalhe do curso não veio: o "continuar" sai dos dados da lista, como antes.
      <section className="sz-card flex flex-col gap-3 p-5">
        <span className="sz-kicker">Continue de onde parou</span>
        <h2 className="sz-h3">{nextCourse.title}</h2>
        <Link
          href={`/cursos/${encodeURIComponent(nextCourse.courseSlug)}${nextCourse.continueLessonId ? `/aulas/${encodeURIComponent(nextCourse.continueLessonId)}` : ''}`}
          prefetch={false}
          className="sz-btn self-start"
        >
          <Play className="fill-current" aria-hidden />
          Continuar
        </Link>
      </section>
    ) : null

  const lateral = (
    <aside
      aria-label="Recados e ritmo"
      className="flex w-full flex-col gap-5 lg:w-[20rem] lg:flex-none"
    >
      <RecadosCard threads={recentThreads} unread={unreadCount} />
      <RhythmCard />
    </aside>
  )

  const seusCursos = (
    <section aria-labelledby="seus-cursos" className="flex flex-col gap-4">
      <SectionHeader
        id="seus-cursos"
        title="Para você"
        action={
          <Link
            href="/aprender"
            prefetch={false}
            className="sz-link inline-flex min-h-[2.4rem] items-center"
          >
            Ver todos os cursos
          </Link>
        }
      />
      {myCourses.length === 0 ? (
        <div className="sz-card flex flex-col items-center gap-3 px-6 py-12 text-center">
          <BookOpen className="size-10 text-muted-foreground" aria-hidden />
          <p className="font-bold">Nenhum curso liberado ainda</p>
          <p className="text-muted-foreground">
            Assim que sua compra for confirmada, seu acesso aparece aqui.
          </p>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {myCourses.map((item) => (
            <li key={item.courseSlug}>
              <CourseCard course={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  const homeLead = temCrianca
    ? `Veja o que precisa de você, como foi a semana ${onlyChild ? `de ${onlyChild.name}` : 'dos seus filhos'} e continue o seu curso de onde parou.`
    : `Continue o seu curso de onde parou, experimente criar e converse com quem também está aprendendo. ${myCourses.length === 0 ? lead : ''}`.trim()

  return (
    <>
      <PageBand title={greeting} ouvir={[greeting, homeLead]} lead={homeLead} />
      <PageBody>
        {temCrianca ? (
          <>
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <PrecisaDeVoce
                aparelhos={aparelhos}
                filhos={children.map(({ id, name, attention }) => ({ id, name, attention }))}
              />
              {continuar}
            </div>
            <ChildWeekSection profiles={children} />
            <div className="flex flex-col items-start gap-7 lg:flex-row">
              <div className="flex w-full min-w-0 flex-1 flex-col gap-8">
                <SavedShelf courses={savedCourses} />
                {seusCursos}
              </div>
              {lateral}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col items-start gap-7 lg:flex-row">
              <div className="w-full min-w-0 flex-1">{continuar}</div>
              {lateral}
            </div>
            {vagaParaCrianca ? <VagaParaCrianca /> : null}
            <PorOndeSeguir />
            <SavedShelf courses={savedCourses} />
            {seusCursos}
          </>
        )}
      </PageBody>
    </>
  )
}

/** Os aparelhos de cada filho que pedem uma decisão, na frase da área da família. */
async function aparelhosPendentes(children: readonly { id: string; name: string }[]) {
  const directory = await readParentLearnerDirectory()
  if (directory.kind !== 'ok') return []
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const { grantIds } = parentDirectoryEnrichmentTargets(legacy, guarded)
  if (!grantIds.length) return []
  const access = await listFamilyGrantsReadonly(grantIds)
  const comAcesso = children.filter((child) => grantIds.includes(child.id))
  return attentionItems(comAcesso, access).map((item) => ({
    profileId: item.profile.id,
    title: item.title,
    action: item.action,
  }))
}
