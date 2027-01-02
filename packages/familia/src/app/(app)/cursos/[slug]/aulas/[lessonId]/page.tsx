import { LessonContentPreview } from '@sistemazero/member-shell/components/lesson-content-preview'
import { movedCourseFromBody } from '@sistemazero/member-shell/lib/course-view'
import { ArrowRight, Lock } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { FamilyActivities } from '@/components/familia/lesson-activities'
import { entradaCurso } from '@/lib/entrada-curso'
import { getEnv } from '@/lib/env'
import type { LessonOutlineView } from '@/lib/types'
import { readAnotacoesDaAula } from '@/server/aprender-curso'
import { suggestions } from '@/server/course-child-suggestions'
import { courseReads } from '@/server/course-reads'
import { getAvatarReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { LessonPlayer } from './lesson-player-client'

export const dynamic = 'force-dynamic'

/**
 * O recado de aula fechada (423 do members) no Estúdio à noite: o cadeado num ladrilho, o porquê e
 * o caminho de volta no botão amarelo. Serve à trava sequencial das aulas.
 */
function LockedNotice({
  kicker,
  title,
  message,
  href,
  cta,
}: {
  kicker: string
  title: string
  message: string
  href: string
  cta: string
}) {
  return (
    <section
      role="status"
      className="sz-card mx-auto my-10 flex w-full max-w-xl flex-col items-start gap-4 p-7 md:p-9"
    >
      <span
        aria-hidden="true"
        className="inline-flex size-14 items-center justify-center rounded-2xl bg-(--carta-2) text-(--cta)"
      >
        <Lock className="size-7" />
      </span>
      <div className="flex flex-col gap-1.5">
        <span className="sz-kicker">{kicker}</span>
        <h1 className="sz-h3">{title}</h1>
        <p className="m-0 text-muted-foreground">{message}</p>
      </div>
      <Link href={href} prefetch={false} className="sz-btn">
        {cta} <ArrowRight aria-hidden />
      </Link>
    </section>
  )
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>
}) {
  const { slug, lessonId } = await params
  const [{ course: courseRes, lesson: lessonRes, parents }, session] = await Promise.all([
    courseReads.lesson(slug, lessonId),
    getSession(),
  ])
  if (courseRes.status === 404 || courseRes.status === 403) notFound()
  // Jornada única (J7): a cópia antiga `-adulto` mudou para o curso da Jornada (a aula pelo mapa).
  const moved =
    (lessonRes.status === 409 ? movedCourseFromBody(lessonRes.body) : null) ??
    (courseRes.status === 409 ? movedCourseFromBody(courseRes.body) : null)
  if (moved)
    redirect(
      moved.lessonId
        ? `/cursos/${moved.courseSlug}/aulas/${moved.lessonId}`
        : `/cursos/${moved.courseSlug}`,
    )
  if (courseRes.status !== 200 || !courseRes.body) throw new Error('Falha ao carregar o curso')
  const course = courseRes.body

  // Aula travada pela trava sequencial (members → 423): recado gentil, não erro.
  if (lessonRes.status === 423)
    return (
      <LockedNotice
        kicker={course.title}
        title="Aula bloqueada"
        message="Conclua a aula anterior para liberar esta. Você avança uma de cada vez, na ordem."
        href={`/cursos/${encodeURIComponent(course.slug)}`}
        cta="Voltar para o curso"
      />
    )
  if (lessonRes.status === 404) notFound()
  if (lessonRes.status !== 200 || !lessonRes.body) throw new Error('Falha ao carregar a aula')

  const lesson = lessonRes.body
  if (course.viewMode === 'content_preview')
    return (
      <FamilyActivities>
        <LessonContentPreview course={course} lesson={lesson} />
      </FamilyActivities>
    )
  if (course.viewMode !== 'study') throw new Error('Resposta de curso inválida.')
  const [avatarRes, anotacoes] = await Promise.all([
    getAvatarReadonly().catch(() => null),
    readAnotacoesDaAula({ id: course.id, slug: course.slug }),
  ])
  const avatarPhotoUrl = avatarRes?.status === 200 ? (avatarRes.body?.photoUrl ?? null) : null

  // Próxima aula após concluir; a navegação durante a aula é por seções.
  const flat: LessonOutlineView[] = course.modules.flatMap((m) => m.lessons)
  const index = flat.findIndex((l) => l.id === lesson.id)
  const href = (l: LessonOutlineView | undefined) =>
    l ? `/cursos/${encodeURIComponent(course.slug)}/aulas/${encodeURIComponent(l.id)}` : null
  const nextOutline = index >= 0 ? flat[index + 1] : undefined
  // Próxima aula na ORDEM (ignora a trava): concluir a atual destrava a próxima.
  const nextLessonHref = href(nextOutline)

  return (
    <FamilyActivities
      links={{
        viewer: session?.id,
        plan: course.courseTools?.enabled.includes('plano')
          ? course.courseTools.gates.plano
          : undefined,
        ids: flat.map((l) => l.id),
      }}
      gate={
        course.courseTools?.enabled.includes('jogo') ? course.courseTools.gates.jogo : undefined
      }
      suggestions={
        lesson.blocks.some(
          (b) =>
            b.kind === 'interactive' &&
            (b.content as { activity?: { type?: string } } | null)?.activity?.type === 'platform',
        )
          ? await suggestions(session)
          : []
      }
    >
      <LessonPlayer
        key={`${session?.id ?? 'anonymous'}:${session?.regularSessionId ?? 'no-session'}:${lesson.id}`}
        course={course}
        lesson={lesson}
        nextLessonHref={nextLessonHref}
        viewerWatermark={session?.email ?? null}
        viewerId={session?.id ?? null}
        viewerSessionId={session?.regularSessionId ?? null}
        lessonDraftsEnabled={
          getEnv().LESSON_DRAFTS_ENABLED &&
          !session?.act &&
          !session?.kids &&
          !session?.activeProfile &&
          Boolean(session?.regularSessionId)
        }
        creationSharingEnabled={Boolean(session?.id) && session?.act?.mode !== 'readonly'}
        viewer={{
          firstName: session?.firstName ?? null,
          lastName: session?.lastName ?? null,
          email: session?.email ?? null,
          avatarUrl: avatarPhotoUrl,
        }}
        // URL de compartilhar (env é server-only — resolve aqui, igual a /cursos).
        shareUrl={course.salesPageUrl ?? getEnv().FUNNEL_URL ?? null}
        anotacoes={anotacoes}
        parents={parents}
        entrada={
          index === 0 &&
          (process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
            process.env.RAILWAY_ENVIRONMENT_NAME === 'production')
            ? entradaCurso(course.slug)
            : null
        }
      />
    </FamilyActivities>
  )
}
