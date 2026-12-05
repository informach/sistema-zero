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
 * A4: as pÃ¡ginas do curso e da aula no Escola, as mesmas nas duas Ã¡reas (`/jornada/cursos/...` e
 * `/formacao/cursos/...`). Os `page.tsx` sÃ³ chamam estas funÃ§Ãµes com a Ã¡rea. O portÃ£o Ã© o de toda
 * pÃ¡gina (sessÃ£o estrita do Escola, vÃ­nculo de equipe, Ã¡rea da funÃ§Ã£o); quem decide o acesso ao
 * curso Ã© o Members (o app atestado, o vÃ­nculo e a licenÃ§a do professor). Molde: as pÃ¡ginas
 * `cursos/[slug]` e `cursos/[slug]/aulas/[lessonId]` do FamÃ­lia.
 */

const isStudy = (course: { viewMode: string }): course is StudyCourseDetailView =>
  course.viewMode === 'study'

export async function escolaCoursePage(section: CourseSection, slug: string) {
  if (!isCourseSlug(slug)) notFound()
  const access = await requireEscolaSection(section, escolaCourseHref(section, slug))
  if (!access) return null
  const read = await readCourse(slug)
  if (read.status === 404) notFound()
  // Jornada Ãºnica (J7): a cÃ³pia antiga `-adulto` mudou para o curso da Jornada.
  const moved = read.status === 409 ? movedCourseFromBody(read.raw) : null
  if (moved) redirect(escolaCourseHref(section, moved.courseSlug))
  if (read.status === 403) return <CursoView data={{ section, state: 'forbidden' }} />
  if (read.status === 423) {
    // RevisÃ£o da A4: no Escola sÃ³ a Jornada trava o curso inteiro (a trilha nÃ£o tem trava de posto).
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
  // RevisÃ£o da A4: o curso mora na Ã¡rea do tipo dele (a Jornada ou a FormaÃ§Ã£o).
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
  // Jornada Ãºnica (J7): a cÃ³pia antiga mudou para o curso da Jornada (a aula pelo mapa da prova).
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
        title="Esta aula nÃ£o abre para a sua conta agora"
        message="A Jornada do professor e as trilhas da formaÃ§Ã£o abrem para a equipe da escola enquanto o contrato estiver em vigor. Se a sua escola tem contrato, fale com a gestÃ£o."
        href={back.href}
        cta={back.label}
      />
    )
  if (courseRead.status === 423) {
    // RevisÃ£o da A4: no Escola sÃ³ a Jornada trava o curso inteiro (a trilha nÃ£o tem trava de posto).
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
        title="A aula nÃ£o carregou agora"
        message="O Escola nÃ£o conseguiu ler o curso agora. Recarregue a pÃ¡gina em instantes."
        href={back.href}
        cta={back.label}
      />
    )
  const course = courseRead.body
  // RevisÃ£o da A4: a aula mora na Ã¡rea do tipo do curso (a Jornada ou a FormaÃ§Ã£o).
  const owner = isStudy(course) ? courseSectionOf(course) : undefined
  if (owner === null) notFound()
  if (owner && owner !== section) redirect(escolaLessonHref(owner, slug, lessonId))
  // A trava sequencial (423 do Members): recado gentil, nÃ£o erro.
  if (lessonRead.status === 423)
    return (
      <LessonNotice
        kicker={course.title}
        title="Aula bloqueada"
        message="Conclua a aula anterior para liberar esta. VocÃª avanÃ§a uma de cada vez, na ordem."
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
        title="A aula nÃ£o carregou agora"
        message="O Escola nÃ£o conseguiu ler a aula agora. Recarregue a pÃ¡gina em instantes."
        href={courseHref}
        cta="Voltar para o curso"
      />
    )
  const lesson = lessonRead.body
  if (!isStudy(course))
    return <LessonContentPreview course={course} lesson={lesson} courseHref={courseHref} />

  // A prÃ³xima aula na ORDEM (ignora a trava): concluir a atual destrava a prÃ³xima.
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
