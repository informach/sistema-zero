import { type ActivityAttemptCard, isOpenAttemptState } from '@sistemazero/core/activity-attempts'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import type { CreativeToolId } from '@sistemazero/core/journey'
import { type HomeEvidence, kidsHomeState } from '@sistemazero/core/kids-platform'
import { itemHref, mainTrack, nextItem } from './band-tracks'
import { fromTrack } from './course-return'
import { type CourseStateInput, courseState, pickContinueCourse } from './course-state'

export interface HomeCourse extends CourseStateInput {
  title: string
  subtitle: string | null
  coverImageUrl: string | null
}
export interface HomeAction {
  kind: 'course' | 'activity' | 'creation' | 'tool' | 'track'
  title: string
  href: string
  description: string | null
  coverImageUrl: string | null
  /** Só nos cursos: as aulas concluídas e o total (as estrelas da Faísca saem daqui). */
  progress?: { completedLessons: number; totalLessons: number }
}
export interface HomeCreation extends HomeAction {
  kind: 'creation'
  updatedAt: string
  /** A ferramenta onde a criação mora (o selo da miniatura na Faísca). */
  tool?: CreativeToolId
  /** O id da criação na conta (Estúdio, Pinta, Molda): a chave dos selos do Meu acervo. */
  itemId?: string
  /** O tamanho guardado na conta, em bytes (Estúdio, Pinta, Molda; o Pensa não tem). */
  bytes?: number
}
export interface HomeCreationRead {
  items: readonly HomeCreation[]
  complete: boolean
}
export interface HomeSources {
  courses: readonly HomeCourse[] | null
  attempts: readonly ActivityAttemptCard[] | null
  creations: readonly HomeCreationRead[]
  tracks: LearnerTracksView | null
  availableTools: readonly HomeAction[]
}

function courseAction(course: HomeCourse, resume: boolean): HomeAction {
  const root = `/cursos/${encodeURIComponent(course.courseSlug)}`
  return {
    kind: 'course',
    title: course.title,
    description: course.subtitle,
    coverImageUrl: course.coverImageUrl,
    progress: course.progress,
    href:
      resume && course.continueLessonId
        ? `${root}/aulas/${encodeURIComponent(course.continueLessonId)}`
        : `${root}?de=inicio`,
  }
}
const attemptAction = (attempt: ActivityAttemptCard): HomeAction => ({
  kind: 'activity',
  title: activityLearnerTitle(attempt.activityTitle),
  href: `/bibliotecas/tentativa/${attempt.attemptId}`,
  description:
    attempt.state === 'completed'
      ? 'Reveja o trabalho e o que você experimentou.'
      : 'Reabra a atividade para conferir sua etapa.',
  coverImageUrl: null,
})
const time = (value: string) => (Number.isFinite(Date.parse(value)) ? Date.parse(value) : 0)

/**
 * Fatos de início são distintos da simples oferta de cursos; falhas nunca viram coleção vazia.
 * `priorBlocks` é a resposta da primeira vez do Explorador ("já montou blocos antes?"): com "sim",
 * a etapa sugerida pula a primeira da trilha principal quando ela ainda não foi feita (a primeira
 * continua aberta na trilha; nada fica trancado).
 */
export function homeModel(
  sources: HomeSources,
  goal: 'guided' | 'explore' = 'guided',
  priorBlocks = false,
) {
  const courses = sources.courses ?? []
  const chosen = pickContinueCourse(courses, sources.tracks)
  const continuingCourse =
    chosen && courseState(chosen) === 'continue' ? courseAction(chosen, true) : null
  const attempts = [...(sources.attempts ?? [])].sort(
    (a, b) => time(b.updatedAt) - time(a.updatedAt),
  )
  const open = attempts.find((attempt) => isOpenAttemptState(attempt.state))
  const continuingAttempt = open ? attemptAction(open) : null
  const creations = sources.creations
    .flatMap((read) => read.items)
    .sort((a, b) => time(b.updatedAt) - time(a.updatedAt))
  const continuingCreation = creations[0] ?? null
  const resumable =
    goal === 'explore'
      ? [continuingCreation, continuingAttempt, continuingCourse]
      : [continuingCourse, continuingAttempt, continuingCreation]
  const current = resumable.find((action): action is HomeAction => action !== null) ?? null
  const evidence: HomeEvidence[] = [
    sources.courses === null
      ? 'unavailable'
      : continuingCourse
        ? 'started'
        : courses.some((course) => courseState(course) === 'review')
          ? 'complete'
          : 'empty',
    sources.attempts === null
      ? 'unavailable'
      : open
        ? 'started'
        : attempts.some((attempt) => attempt.state === 'completed')
          ? 'complete'
          : attempts.length > 0
            ? 'history'
            : 'empty',
    ...sources.creations.map(
      (read): HomeEvidence =>
        read.items.length ? 'started' : read.complete ? 'empty' : 'unavailable',
    ),
  ]
  const state = kidsHomeState(evidence)
  const main = sources.tracks ? mainTrack(sources.tracks) : null
  const first = main ? nextItem(main) : null
  const skipFirst =
    priorBlocks && main && first && first === main.items[0] && main.items[1] && !main.items[1].done
  const next = skipFirst && main ? main.items[1] : first
  const nextHref = next && main ? itemHref(next, fromTrack(main.id)) : null
  const nextAction: HomeAction | null =
    next && nextHref
      ? {
          // A etapa biblioteca inteira (Marco B) entra no Início como atividade.
          kind: next.kind === 'library' ? 'activity' : next.kind,
          title: next.title,
          href: nextHref,
          description: next.subtitle,
          coverImageUrl: next.coverImageUrl,
        }
      : chosen && courseState(chosen) === 'start'
        ? courseAction(chosen, false)
        : (sources.availableTools[0] ?? null)
  const completed = courses.find((course) => courseState(course) === 'review')
  const review = completed
    ? courseAction(completed, false)
    : attempts[0]
      ? attemptAction(attempts[0])
      : main && main.total > 0 && main.done === main.total
        ? {
            kind: 'track' as const,
            title: main.name,
            href: `/trilhas/${main.id}`,
            description: main.objective,
            coverImageUrl: null,
          }
        : null
  const primary = current ?? nextAction ?? review
  const alternatives = [
    ...resumable.filter((action): action is HomeAction => action !== null),
    ...(review ? [review] : []),
  ].filter(
    (action, index, list) =>
      action.href !== primary?.href &&
      list.findIndex((other) => other.href === action.href) === index,
  )
  return {
    state,
    primary,
    alternatives,
    hasReadFailure: evidence.includes('unavailable'),
    /** Sem os cursos não dá para dizer de onde continuar; o resto da página segue. */
    cursosFalharam: sources.courses === null,
    completedTrack: main && main.total > 0 && main.done === main.total ? main : null,
  }
}
