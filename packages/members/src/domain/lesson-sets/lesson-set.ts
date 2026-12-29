import type { LessonSection } from '@sistemazero/core/learning'
import {
  type LessonSetCourseOption,
  type LessonSetLessonView,
  type LessonSetOption,
  type LessonSetStatus,
  type LessonSetView,
  lessonSetIssuesFor,
  lessonSetSkills,
  lessonSetUsable,
} from '@sistemazero/core/lesson-sets'
import { DomainError } from '../shared/errors'

/**
 * Os conjuntos de aulas (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2 e 14.3). A régua do corpo, os
 * estados e as frases moram no core (`@sistemazero/core/lesson-sets`); aqui ficam os erros do
 * serviço e a montagem PURA das vistas a partir do que o banco diz agora.
 */

export class LessonSetNotFoundError extends DomainError {
  readonly code = 'LESSON_SET_NOT_FOUND'
  constructor(message = 'Não encontramos este conjunto.') {
    super(message)
  }
}

/** 400 com a frase da régua do core (`parseLessonSetInput`, `LESSON_SET_INPUT_ISSUES`). */
export class LessonSetInvalidError extends DomainError {
  readonly code = 'LESSON_SET_INVALID'
}

/** 409: apagar fora do rascunho, publicar sem as aulas no ar, transição recusada. */
export class LessonSetStateError extends DomainError {
  readonly code = 'LESSON_SET_STATE'
}

/** 400 da rota das evidências (`parseLessonEvidenceRequest` e o curso das aulas). */
export class LessonEvidenceInvalidError extends DomainError {
  readonly code = 'LESSON_EVIDENCE_INVALID'
  constructor(message = 'Confira o pedido das evidências.') {
    super(message)
  }
}

export type LessonSetCourseStatus = 'draft' | 'published' | 'archived'

/** O curso como o conjunto o lê (o que decide se ele pode ter conjunto e se está no ar). */
export interface LessonSetCourseRecord {
  id: string
  title: string
  slug: string
  status: LessonSetCourseStatus
  audience: 'kids' | 'adult'
  learner: 'child' | 'parents'
  modality: 'recorded' | 'live'
}

/** Uma aula do curso com a posição dela (módulo e aula) e o arquivo. */
export interface LessonSetOutlineLesson {
  id: string
  courseId: string
  title: string
  isPublished: boolean
  archived: boolean
  moduleArchived: boolean
  moduleSortOrder: number
  sortOrder: number
}

/** O conjunto guardado: `lessonIds` na ordem da equipe (`position`). */
export interface LessonSetRecord {
  id: string
  courseId: string
  title: string
  description: string | null
  meetings: number | null
  status: LessonSetStatus
  lessonIds: string[]
  createdBy: string
  updatedBy: string
  createdAt: Date
  updatedAt: Date
}

/** Curso que pode ter conjunto: Kids, para crianças, gravado (2.2). */
export function lessonSetCourseEligible(
  course: Pick<LessonSetCourseRecord, 'audience' | 'learner' | 'modality'>,
): boolean {
  return course.audience === 'kids' && course.learner === 'child' && course.modality === 'recorded'
}

/**
 * A aula em si: publicada, fora do arquivo e num módulo fora do arquivo (o "fora do ar" de cada
 * aula no Admin). A régua ÚNICA: a vista do conjunto, o publicar, o "usável" e as evidências
 * (`lessonOnAir`) leem esta. A aula de um módulo arquivado não abre para a criança.
 */
export function lessonPublished(
  lesson: Pick<LessonSetOutlineLesson, 'isPublished' | 'archived' | 'moduleArchived'>,
): boolean {
  return lesson.isPublished && !lesson.archived && !lesson.moduleArchived
}

/**
 * No ar para as evidências (3.3): aula publicada, fora do arquivo (ela e o módulo), e curso
 * publicado. Na vista do
 * conjunto o curso tem o aviso próprio (`curso-fora-do-ar`), e a aula diz só dela mesma.
 */
export function lessonOnAir(
  lesson: Pick<LessonSetOutlineLesson, 'isPublished' | 'archived' | 'moduleArchived'>,
  course: Pick<LessonSetCourseRecord, 'status'>,
): boolean {
  return course.status === 'published' && lessonPublished(lesson)
}

/**
 * O número de cada aula do curso (2.2): módulos e aulas em ordem, fora do arquivo, contando de 1.
 * A aula arquivada (ou de módulo arquivado) fica sem número.
 */
export function lessonNumbers(outline: readonly LessonSetOutlineLesson[]): Map<string, number> {
  const ordered = outline
    .filter((lesson) => !lesson.archived && !lesson.moduleArchived)
    .sort(
      (a, b) =>
        a.moduleSortOrder - b.moduleSortOrder ||
        a.sortOrder - b.sortOrder ||
        a.id.localeCompare(b.id),
    )
  return new Map(ordered.map((lesson, index) => [lesson.id, index + 1]))
}

/** A aula na vista do conjunto (número, título e se ELA está no ar; o curso tem aviso próprio). */
function lessonView(
  lesson: LessonSetOutlineLesson,
  numbers: ReadonlyMap<string, number>,
): LessonSetLessonView {
  return {
    id: lesson.id,
    number: numbers.get(lesson.id) ?? null,
    title: lesson.title,
    available: lessonPublished(lesson),
  }
}

/**
 * As aulas do curso para o formulário do Admin (`GET …/lesson-sets/courses`): as que têm número
 * (fora do arquivo), na ordem do curso, com "fora do ar" na despublicada.
 */
export function lessonSetCourseOption(
  course: LessonSetCourseRecord,
  outline: readonly LessonSetOutlineLesson[],
): LessonSetCourseOption {
  const numbers = lessonNumbers(outline)
  const lessons = outline
    .filter((lesson) => numbers.has(lesson.id))
    .sort((a, b) => (numbers.get(a.id) ?? 0) - (numbers.get(b.id) ?? 0))
    .map((lesson) => lessonView(lesson, numbers))
  return { id: course.id, title: course.title, slug: course.slug, status: course.status, lessons }
}

/**
 * A vista do conjunto (2.3, 2.4): as aulas que ainda existem na ordem da equipe (a apagada já saiu
 * pela FK), as habilidades da estrutura publicada (`lessonSetSkills`), os avisos e o "usável".
 */
export function lessonSetView(
  set: LessonSetRecord,
  course: LessonSetCourseRecord,
  outline: readonly LessonSetOutlineLesson[],
  sections: ReadonlyMap<string, readonly LessonSection[] | null>,
): LessonSetView {
  const numbers = lessonNumbers(outline)
  const byId = new Map(outline.map((lesson) => [lesson.id, lesson]))
  const lessons = set.lessonIds.flatMap((id) => {
    const lesson = byId.get(id)
    return lesson ? [lessonView(lesson, numbers)] : []
  })
  const skills = lessonSetSkills(
    lessons.map((lesson) => ({ sections: sections.get(lesson.id) ?? null })),
  )
  const issues = lessonSetIssuesFor({ course: { status: course.status }, lessons })
  return {
    id: set.id,
    course: { id: course.id, title: course.title, slug: course.slug, status: course.status },
    title: set.title,
    description: set.description,
    meetings: set.meetings,
    status: set.status,
    lessons,
    skills,
    issues,
    usable: lessonSetUsable({ status: set.status, issues }),
    createdAt: set.createdAt.toISOString(),
    updatedAt: set.updatedAt.toISOString(),
  }
}

/** O que o `institutions` lê para escolher e para tirar o retrato (sem estado nem avisos). */
export function lessonSetOption(view: LessonSetView): LessonSetOption {
  return {
    id: view.id,
    title: view.title,
    description: view.description,
    meetings: view.meetings,
    course: { id: view.course.id, title: view.course.title, slug: view.course.slug },
    lessons: view.lessons.map((lesson) => ({
      id: lesson.id,
      number: lesson.number,
      title: lesson.title,
    })),
    skills: [...view.skills],
  }
}
