import Link from 'next/link'
import type { CourseContentPreviewView } from '../lib/types'

/** Índice de conteúdo sem progresso, notas, baús ou estado de conclusão inventados. */
export function CourseContentPreview({
  course,
  skin = 'adult',
  courseHref = `/cursos/${encodeURIComponent(course.slug)}`,
}: {
  course: CourseContentPreviewView
  skin?: 'adult' | 'kids' | 'parents'
  courseHref?: string
}) {
  const card = skin === 'adult' ? 'sz-card' : 'kids-carta'
  return (
    <section
      className={`${skin === 'adult' ? 'sz-page' : 'mx-auto max-w-6xl'} flex w-full flex-col gap-6 py-8`}
    >
      <div className={`${card} flex flex-col gap-3 p-6`}>
        <p className="sz-kicker">Prévia de conteúdo da equipe</p>
        <h1 className={skin === 'adult' ? 'sz-h1' : 'sz-display text-3xl'}>{course.title}</h1>
        {course.subtitle ? <p className="sz-lead">{course.subtitle}</p> : null}
        {course.description ? <p>{course.description}</p> : null}
        <p role="status" className="text-sm text-muted-foreground">
          Esta prévia não registra progresso, avaliações ou certificados de aluno.
        </p>
      </div>
      {course.modules.map((module) => (
        <article key={module.id} className={`${card} p-6`}>
          <h2 className={skin === 'adult' ? 'sz-h2' : 'sz-display text-2xl'}>{module.title}</h2>
          {module.summary ? <p className="mt-2 text-muted-foreground">{module.summary}</p> : null}
          <ol className="mt-4 flex flex-col gap-3">
            {module.lessons.map((lesson) => (
              <li key={lesson.id}>
                <Link
                  prefetch={false}
                  className="font-semibold underline"
                  href={`${courseHref}/aulas/${encodeURIComponent(lesson.id)}`}
                >
                  {lesson.title}
                </Link>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  )
}
