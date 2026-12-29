import Link from 'next/link'
import type { CourseCollectionPreviewEntry } from '../lib/types'

/** Coleção publicada atestada para a equipe, sem confundi-la com "Meus cursos" de um aluno. */
export function CourseCollectionPreview({
  courses,
  skin = 'adult',
  baseHref = '/cursos',
}: {
  courses: readonly CourseCollectionPreviewEntry[]
  skin?: 'adult' | 'kids' | 'parents'
  baseHref?: string
}) {
  return (
    <section
      className={`${skin === 'adult' ? 'sz-page' : 'mx-auto w-full max-w-6xl px-5'} flex flex-col gap-5 py-8`}
    >
      <header className={`${skin === 'adult' ? 'sz-card' : 'kids-carta'} flex flex-col gap-3 p-6`}>
        <h1 className={skin === 'adult' ? 'sz-h1' : 'sz-display text-3xl'}>
          Prévia de cursos da equipe
        </h1>
        <p role="status">
          Esta consulta abre o conteúdo publicado sem representar matrícula, progresso ou conquistas
          de aluno.
        </p>
      </header>
      <ul className="grid gap-5 sm:grid-cols-2">
        {courses.map((course) => (
          <li
            key={course.courseId}
            className={`${skin === 'adult' ? 'sz-card' : 'kids-carta'} p-6`}
          >
            <h2 className={skin === 'adult' ? 'sz-h3' : 'sz-display text-xl'}>{course.title}</h2>
            {course.subtitle ? (
              <p className="mt-2 text-sm text-muted-foreground">{course.subtitle}</p>
            ) : null}
            <Link
              prefetch={false}
              className="mt-4 inline-block font-semibold underline"
              href={`${baseHref}/${encodeURIComponent(course.courseSlug)}`}
            >
              Abrir prévia do conteúdo
            </Link>
          </li>
        ))}
      </ul>
      {courses.length === 0 ? <p>Nenhum curso publicado foi encontrado nesta consulta.</p> : null}
    </section>
  )
}
