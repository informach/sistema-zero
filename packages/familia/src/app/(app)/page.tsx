import { nextJourneyCourse } from '@sistemazero/core/journey'
import { CourseCollectionPreview } from '@sistemazero/member-shell/components/course-collection-preview'
import { requireStudyCourses, studyCourseOf } from '@sistemazero/member-shell/lib/course-view'
import { BookOpen, Play, Search } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'
import { CourseCard } from '@/components/community/course-card'
import { ContinueCard, CurrentModuleCard } from '@/components/community/home/continue-card'
import { RecadosCard } from '@/components/community/home/recados-card'
import { RhythmCard } from '@/components/community/home/rhythm-card'
import { ShowcaseNews } from '@/components/community/home/showcase-news'
import { AdultCreatorNextStep } from '@/components/community/journey/creator'
import { PageBody, SectionHeader } from '@/components/community/page'
import { ChildLaterNotice } from '@/components/familia/home/child-later-notice'
import { ChildWeekSection } from '@/components/familia/home/child-week'
import { SavedShelf } from '@/components/familia/home/saved-shelf'
import { SchoolOnlyHome } from '@/components/familia/school/school-only-home'
import { greetingFor } from '@/lib/course-levels'
import { nextLessonOf } from '@/lib/course-outline'
import { type LearnCourse, savedShelf } from '@/lib/learn-shelves'
import { readFamilyChildren } from '@/server/family-children'
import {
  getMyCourse,
  getTeacherThreadsUnreadReadonly,
  listCatalog,
  listMyCourses,
  listSavedCoursesReadonly,
  listTeacherThreadsReadonly,
} from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { readChildrenSchoolsReadonly } from '@/server/school-routes'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * O Início do Família (proposta 1.8, telas "Início" com e sem filho): no alto, a saudação, a busca
 * (leva ao Aprender), o cartão "Continuar" e o ritmo; embaixo, "A semana do filho" por criança, o
 * aviso de quem deixou a criança para depois, o próximo passo da Jornada, o módulo atual, os
 * recados, "Minha lista", os cursos da pessoa e as novidades do Mural. Cada parte some sozinha
 * quando o dado não existe.
 */
export default async function HomePage() {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return <CourseCollectionPreview courses={collection.body.courses} skin="adult" />
  const nativeCourses = requireStudyCourses(collection.body)
  const user = await getSession()
  const [courses, threads, unread, gamification, catalog, saved, children, identity] =
    await Promise.all([
      Promise.resolve(collection),
      listTeacherThreadsReadonly().catch(() => null),
      getTeacherThreadsUnreadReadonly().catch(() => null),
      shell.members.getGamificationReadonly({ withRanking: true }).catch(() => null),
      // O catálogo dá ao próximo passo da jornada o curso que ainda não está em Meus cursos.
      listCatalog().catch(() => null),
      listSavedCoursesReadonly().catch(() => null),
      readFamilyChildren(user),
      user && isOwnAdultAccountSession(user) ? readPublicIdentityReadonly() : null,
    ])
  if (courses.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  const myCourses = nativeCourses
  const curriculum =
    gamification?.status === 200 ? gamification.body?.journey?.curriculum : undefined
  const nextCourse = nextJourneyCourse(myCourses)
  const detail = nextCourse ? await getMyCourse(nextCourse.courseSlug).catch(() => null) : null
  const course = studyCourseOf(detail?.status === 200 ? detail.body : null)
  const candidate = course ? nextLessonOf(course) : null
  // Curso já concluído (o "publicar" da jornada) não tem aula para continuar: o cartão sai.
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
  const childLater = identity?.welcomeAudience === 'child_later' && children.length === 0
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

  return (
    <>
      {/* O PALCO: a saudação, o "ponto de save" (a próxima aula, com a capa do jogo) e o ritmo. */}
      <section className="sz-band">
        <div className="sz-page flex flex-col gap-8 pt-10 pb-12 md:pt-12 md:pb-14">
          <div className="flex flex-col gap-2.5">
            {course ? (
              <span className="sz-kicker">
                {course.title} · {course.progress.completedLessons} de{' '}
                {course.progress.totalLessons} aulas concluídas
              </span>
            ) : null}
            <h1 className="sz-h1">{greeting}</h1>
            <p className="sz-lead">
              {onlyChild ? `Que bom te ver. Veja como foi a semana de ${onlyChild.name}. ` : ''}
              {next
                ? `Sua próxima aula é a ${next.number}: ${next.lesson.title}. Está tudo salvo do jeito que você deixou.`
                : nextCourse && !course
                  ? `Continue o curso ${nextCourse.title}.`
                  : myCourses.length > 0
                    ? 'Escolha um curso para continuar de onde parou.'
                    : 'Assim que sua compra for confirmada, seus cursos aparecem aqui.'}
            </p>
            {/* O detalhe do curso não veio: o "continuar" sai dos dados da lista, como antes. */}
            {nextCourse && !course ? (
              <Link
                href={`/cursos/${encodeURIComponent(nextCourse.courseSlug)}${nextCourse.continueLessonId ? `/aulas/${encodeURIComponent(nextCourse.continueLessonId)}` : ''}`}
                prefetch={false}
                className="sz-btn mt-2 self-start"
              >
                <Play className="fill-current" aria-hidden />
                Continuar
              </Link>
            ) : null}
            {/* A busca do Início leva ao Aprender com o termo (`?q=`, o mesmo filtro de lá). */}
            <form action="/aprender" method="get" role="search" className="mt-3 w-full max-w-xl">
              <label className="flex min-h-[3.2rem] items-center gap-3 rounded-full border-2 border-input bg-card px-5 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-(--ring)">
                <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="sr-only">Buscar curso</span>
                <input
                  type="search"
                  name="q"
                  placeholder="Buscar curso pelo nome"
                  className="min-w-0 flex-1 bg-transparent py-2 text-foreground outline-none placeholder:text-muted-foreground"
                />
              </label>
            </form>
          </div>
          {next && course ? (
            <div className="flex flex-col items-stretch gap-6 lg:flex-row">
              <div className="min-w-0 flex-1">
                <ContinueCard course={course} next={next} />
              </div>
              <div className="lg:w-[19rem] lg:flex-none">
                <RhythmCard />
              </div>
            </div>
          ) : (
            <div className="md:max-w-[28rem]">
              <RhythmCard />
            </div>
          )}
        </div>
      </section>

      {/* A BANCADA: o módulo da próxima aula, os recados e os cursos. */}
      <PageBody>
        <ChildWeekSection profiles={children} />
        {childLater ? <ChildLaterNotice /> : null}
        {curriculum ? (
          <AdultCreatorNextStep view={curriculum} catalog={catalogCourses} mine={myCourses} />
        ) : null}
        {next && course ? (
          <div className="flex flex-col items-start gap-7 lg:flex-row">
            <div className="w-full min-w-0 flex-1">
              <CurrentModuleCard course={course} next={next} />
            </div>
            <aside aria-label="Recados" className="w-full lg:w-[19rem] lg:flex-none">
              <RecadosCard threads={recentThreads} unread={unreadCount} />
            </aside>
          </div>
        ) : (
          <RecadosCard threads={recentThreads} unread={unreadCount} />
        )}

        <SavedShelf courses={savedCourses} />

        <section aria-labelledby="seus-cursos" className="flex flex-col gap-5">
          <SectionHeader
            id="seus-cursos"
            title="Seus cursos"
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
          {myCourses.filter((item) => item.careerLock?.locked !== true).length === 0 ? (
            <div className="sz-card flex flex-col items-center gap-3 px-6 py-14 text-center">
              <BookOpen className="size-10 text-muted-foreground" aria-hidden />
              <p className="font-bold">Nenhum curso liberado ainda</p>
              <p className="text-muted-foreground">
                Assim que sua compra for confirmada, seu acesso aparece aqui.
              </p>
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myCourses
                .filter((item) => item.careerLock?.locked !== true)
                .map((item) => (
                  <li key={item.courseSlug}>
                    <CourseCard course={item} />
                  </li>
                ))}
            </ul>
          )}
        </section>
      </PageBody>

      {/* O Mural vem do hub: não segura o resto do Início (chega quando ficar pronta). */}
      <Suspense fallback={null}>
        <ShowcaseNews viewerId={user?.id ?? null} />
      </Suspense>
    </>
  )
}
