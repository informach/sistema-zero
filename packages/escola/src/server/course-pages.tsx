import 'server-only'
import { PintaAccountSession } from '@sistemazero/member-shell/components/creator/pinta-account-session'
import { LessonContentPreview } from '@sistemazero/member-shell/components/lesson-content-preview'
import { movedCourseFromBody } from '@sistemazero/member-shell/lib/course-view'
import { creatorCourseLockFromBody } from '@sistemazero/member-shell/lib/creator-journey-presentation'
import { getEnv } from '@sistemazero/member-shell/lib/env'
import { classicShellUrlForHost } from '@sistemazero/member-shell/lib/studio-classic-shell-host'
import type { LessonOutlineView, StudyCourseDetailView } from '@sistemazero/member-shell/lib/types'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { EscolaLessonPlayer } from '@/components/course/escola-lesson-player'
import { LessonNotice } from '@/components/course/lesson-notice'
import { CursoView } from '@/components/screens/curso-screen'
import {
  type CourseSection,
  courseSectionOf,
  escolaCourseHref,
  escolaLessonHref,
  sectionBack,
  sectionKicker,
} from '@/lib/escola-course'
import { isCourseSlug, isLessonId, readCourse, readLesson } from './course-reads'
import { requireEscolaSection } from './escola'

/**
 * A4: as páginas do curso e da aula no Escola, as mesmas nas duas áreas (`/jornada/cursos/...` e
 * `/formacao/cursos/...`). Os `page.tsx` só chamam estas funções com a área. O portão é o de toda
 * página (sessão estrita do Escola, vínculo de equipe, área da função); quem decide o acesso ao
 * curso é o Members (o app atestado, o vínculo e a licença do professor). Molde: as páginas
 * `cursos/[slug]` e `cursos/[slug]/aulas/[lessonId]` do Família.
 */

const isStudy = (course: { viewMode: string }): course is StudyCourseDetailView =>
  course.viewMode === 'study'

export async function escolaCoursePage(section: CourseSection, slug: string) {
  if (!isCourseSlug(slug)) notFound()
  const access = await requireEscolaSection(section, escolaCourseHref(section, slug))
  if (!access) return null
  const read = await readCourse(slug)
  if (read.status === 404) notFound()
  // Jornada única (J7): a cópia antiga `-adulto` mudou para o curso da Jornada.
  const moved = read.status === 409 ? movedCourseFromBody(read.raw) : null
  if (moved) redirect(escolaCourseHref(section, moved.courseSlug))
  if (read.status === 403) return <CursoView data={{ section, state: 'forbidden' }} />
  if (read.status === 423) {
    // Revisão da A4: no Escola só a Jornada trava o curso inteiro (a trilha não tem trava de posto).
    if (section !== 'jornada') redirect(escolaCourseHref('jornada', slug))
    const lock = creatorCourseLockFromBody(read.raw, 'adult')
    return (
      <CursoView
        data={{ section, state: 'locked', lock: { title: lock.title, message: lock.message } }}
      />
    )
  }
  if (read.status !== 200 || !read.body || !isStudy(read.body))
    return <CursoView data={{ section, state: 'error' }} />
  // Revisão da A4: o curso mora na área do tipo dele (a Jornada ou a Formação).
  const owner = courseSectionOf(read.body)
  if (owner === null) notFound()
  if (owner && owner !== section) redirect(escolaCourseHref(owner, slug))
  return <CursoView data={{ section, state: 'ok', course: read.body }} />
}

export async function escolaLessonPage(section: CourseSection, slug: string, lessonId: string) {
  if (!isCourseSlug(slug) || !isLessonId(lessonId)) notFound()
  const access = await requireEscolaSection(section, escolaLessonHref(section, slug, lessonId))
  if (!access) return null
  const back = sectionBack(section)
  const courseHref = escolaCourseHref(section, slug)
  const [courseRead, lessonRead] = await Promise.all([readCourse(slug), readLesson(slug, lessonId)])
  if (courseRead.status === 404) notFound()
  // Jornada única (J7): a cópia antiga mudou para o curso da Jornada (a aula pelo mapa da prova).
  const moved =
    (lessonRead.status === 409 ? movedCourseFromBody(lessonRead.raw) : null) ??
    (courseRead.status === 409 ? movedCourseFromBody(courseRead.raw) : null)
  if (moved)
    redirect(
      moved.lessonId
        ? escolaLessonHref(section, moved.courseSlug, moved.lessonId)
        : escolaCourseHref(section, moved.courseSlug),
    )
  if (courseRead.status === 403 || lessonRead.status === 403)
    return (
      <LessonNotice
        kicker={sectionKicker(section)}
        title="Esta aula não abre para a sua conta agora"
        message="A Jornada do professor e as trilhas da formação abrem para a equipe da escola enquanto o contrato estiver em vigor. Se a sua escola tem contrato, fale com a gestão."
        href={back.href}
        cta={back.label}
      />
    )
  if (courseRead.status === 423) {
    // Revisão da A4: no Escola só a Jornada trava o curso inteiro (a trilha não tem trava de posto).
    if (section !== 'jornada') redirect(escolaLessonHref('jornada', slug, lessonId))
    const lock = creatorCourseLockFromBody(courseRead.raw, 'adult')
    return (
      <LessonNotice
        kicker={sectionKicker(section)}
        title={lock.title}
        message={lock.message}
        href={back.href}
        cta={back.label}
      />
    )
  }
  if (courseRead.status !== 200 || !courseRead.body)
    return (
      <LessonNotice
        tone="alert"
        kicker="Escola"
        title="A aula não carregou agora"
        message="O Escola não conseguiu ler o curso agora. Recarregue a página em instantes."
        href={back.href}
        cta={back.label}
      />
    )
  const course = courseRead.body
  // Revisão da A4: a aula mora na área do tipo do curso (a Jornada ou a Formação).
  const owner = isStudy(course) ? courseSectionOf(course) : undefined
  if (owner === null) notFound()
  if (owner && owner !== section) redirect(escolaLessonHref(owner, slug, lessonId))
  // A trava sequencial (423 do Members): recado gentil, não erro.
  if (lessonRead.status === 423)
    return (
      <LessonNotice
        kicker={course.title}
        title="Aula bloqueada"
        message="Conclua a aula anterior para liberar esta. Você avança uma de cada vez, na ordem."
        href={courseHref}
        cta="Voltar para o curso"
      />
    )
  if (lessonRead.status === 404) notFound()
  if (lessonRead.status !== 200 || !lessonRead.body)
    return (
      <LessonNotice
        tone="alert"
        kicker={course.title}
        title="A aula não carregou agora"
        message="O Escola não conseguiu ler a aula agora. Recarregue a página em instantes."
        href={courseHref}
        cta="Voltar para o curso"
      />
    )
  const lesson = lessonRead.body
  if (!isStudy(course))
    return <LessonContentPreview course={course} lesson={lesson} courseHref={courseHref} />

  // A próxima aula na ORDEM (ignora a trava): concluir a atual destrava a próxima.
  const flat: LessonOutlineView[] = course.modules.flatMap((module) => module.lessons)
  const index = flat.findIndex((item) => item.id === lesson.id)
  const nextOutline = index >= 0 ? flat[index + 1] : undefined
  const user = access.user
  return (
    <PintaAccountSession audience="adult" session={user}>
      <EscolaLessonPlayer
        key={`${user.id}:${lesson.id}`}
        course={course}
        lesson={lesson}
        courseHref={courseHref}
        nextLessonHref={nextOutline ? escolaLessonHref(section, course.slug, nextOutline.id) : null}
        viewerWatermark={user.email || null}
        viewerId={user.id}
        viewerName={[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}
        lessonDraftsEnabled={getEnv().LESSON_DRAFTS_ENABLED}
        previewShellUrl={classicShellUrlForHost(
          process.env,
          (await headers()).get('user-agent') ?? '',
        )}
      />
    </PintaAccountSession>
  )
}
