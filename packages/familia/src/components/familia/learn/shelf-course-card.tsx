'use client'

import { creatorCourseLockPresentation } from '@sistemazero/member-shell/lib/creator-journey-presentation'
import { Check, Lock } from 'lucide-react'
import Link from 'next/link'
import { CourseCover, ProgressBar } from '@/components/community/courses/course-cover'
import { lockedCourseLink } from '@/lib/continuity'
import { courseKicker } from '@/lib/course-levels'
import { type LearnCourse, shelfCourseState } from '@/lib/learn-shelves'
import { SaveCourseButton } from './save-course-button'

/**
 * O cartão de prateleira do Aprender (proposta Família 1.8, tela "Aprender"): a capa com o título
 * por cima e, embaixo, o estado (as aulas feitas, Concluído, Começar, o cadeado). O "Minha lista"
 * fica sobre a capa, mas IRMÃO do link (botão dentro de link não é HTML válido nem acessível).
 * Curso fora do acesso leva à página dele (ou à oferta) em outra aba, avisado no cartão; curso
 * travado pela Jornada leva ao que falta, como no cartão de "Todos os cursos".
 */
export function ShelfCourseCard({
  course,
  saved,
  onSavedChange,
}: {
  course: LearnCourse
  saved: boolean
  onSavedChange: (courseId: string, saved: boolean) => void
}) {
  const state = shelfCourseState(course)
  const progress = course.progress
  const locked = state === 'locked' ? lockedCourseLink(course.salesPageUrl) : null
  const journey =
    state === 'journey-locked' ? creatorCourseLockPresentation(course.curriculum, 'adult') : null
  const href = locked?.href ?? journey?.href ?? `/cursos/${encodeURIComponent(course.courseSlug)}`
  const external = locked !== null

  const cover = (
    <div className="relative aspect-[16/10] overflow-hidden rounded-[1.1rem] bg-(--topo)">
      <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        <CourseCover src={course.coverImageUrl} />
      </div>
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgb(10_16_32/0.82))]"
      />
      {state === 'locked' || state === 'journey-locked' ? (
        <span className="sz-chip sz-chip-escuro absolute top-3 right-3">
          <Lock aria-hidden />
          {state === 'locked' ? 'Bloqueado' : 'Travado'}
        </span>
      ) : state === 'done' ? (
        <span className="sz-chip sz-chip-ok absolute top-3 right-3">
          <Check aria-hidden />
          Concluído
        </span>
      ) : null}
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-4">
        <span className="text-[0.8rem] font-bold text-white/80">{courseKicker(course)}</span>
        <strong className="font-(family-name:--font-display) font-bold text-[1.2rem] leading-tight text-white [text-wrap:balance]">
          {course.title}
        </strong>
      </div>
    </div>
  )

  return (
    <article className="relative flex h-full flex-col gap-3">
      {external ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="group block rounded-[1.1rem] text-foreground no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--ring)"
        >
          {cover}
          <span className="sr-only"> (abre em outra aba)</span>
        </a>
      ) : (
        <Link
          href={href}
          prefetch={false}
          className="group block rounded-[1.1rem] text-foreground no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--ring)"
        >
          {cover}
        </Link>
      )}
      <SaveCourseButton
        courseSlug={course.courseSlug}
        courseTitle={course.title}
        saved={saved}
        onChange={(next) => onSavedChange(course.courseId, next)}
        className="absolute top-3 left-3"
      />
      <div className="flex min-h-[2.75rem] flex-col justify-center gap-1.5 px-1 text-[0.9rem] text-muted-foreground">
        {state === 'progress' && progress ? (
          <>
            <span className="flex justify-between gap-3">
              <span>
                {progress.completedLessons} de {progress.totalLessons} aulas
              </span>
              <span className="font-bold text-(--acao-texto)">{progress.percent}%</span>
            </span>
            <ProgressBar
              value={progress.percent}
              label={`Progresso em ${course.title}`}
              className="h-2"
            />
          </>
        ) : state === 'locked' && locked ? (
          <span>Ainda não faz parte do seu acesso. {locked.note}</span>
        ) : state === 'journey-locked' && journey ? (
          <span>{journey.message}</span>
        ) : state === 'done' ? (
          <span>Você concluiu este curso. Pode rever quando quiser.</span>
        ) : (
          <span>Liberado para você. Comece quando quiser.</span>
        )}
      </div>
    </article>
  )
}
