'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useLearningRequestInstance } from '../lib/learning-request-instance'
import type { CourseContentPreviewView, LessonDetailView } from '../lib/types'
import { LessonContentLocationProvider } from './lesson-content-location'
import { LessonPlayerProvider } from './lesson-player-context'
import { LessonSections } from './lesson-sections'
import { CreatorLessonBlocks } from './lesson-ui/blocks'

/** Sem LessonPlayerContext: a navegação é local e nenhum sujeito/credencial de estudo é criado. */
export function LessonContentPreview({
  course,
  lesson,
  skin = 'adult',
  courseHref = `/cursos/${encodeURIComponent(course.slug)}`,
}: {
  course: CourseContentPreviewView
  skin?: 'adult' | 'kids' | 'parents'
  lesson: LessonDetailView
  courseHref?: string
}) {
  const [sessionChanged, setSessionChanged] = useState(false)
  useLearningRequestInstance(`${course.id}:${lesson.id}`, () => setSessionChanged(true))
  if (sessionChanged)
    return (
      <p role="status" className="p-6">
        A sessão mudou. Atualize a página para consultar esta aula.
      </p>
    )
  return (
    <LessonPlayerProvider value={null}>
      <div
        className={`${skin === 'adult' ? 'sz-page' : 'mx-auto w-full max-w-6xl px-5'} flex flex-col gap-6 py-8`}
      >
        <header
          className={`${skin === 'adult' ? 'sz-card' : 'kids-carta'} flex flex-col gap-3 p-6`}
        >
          <Link href={courseHref} className="font-semibold underline">
            Voltar ao curso {course.title}
          </Link>
          <p className="sz-kicker">Prévia de conteúdo da equipe</p>
          <h1 className={skin === 'adult' ? 'sz-h1' : 'sz-display text-3xl'}>{lesson.title}</h1>
          <p role="status" className="text-sm text-muted-foreground">
            A consulta não registra tentativas, entregas ou conclusão de aluno.
          </p>
        </header>
        <LessonContentLocationProvider value={{ courseSlug: course.slug, lessonId: lesson.id }}>
          <LessonSections
            key={lesson.id}
            lesson={lesson}
            renderBlocks={(blocks) => (
              <CreatorLessonBlocks blocks={blocks} enableStudioShare={false} />
            )}
          />
        </LessonContentLocationProvider>
      </div>
    </LessonPlayerProvider>
  )
}
