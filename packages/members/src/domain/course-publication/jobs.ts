import type {
  CoursePublicationOperation,
  CoursePublicationPreview,
  CoursePublicationStatus,
} from '@sistemazero/core/course/publication'
import { DomainError } from '../shared/errors'
import type { CourseSnapshot, CourseSyncPlan, LessonSnapshot, Snapshot } from './course-sync'

export function coursePublicationPreview(
  snapshot: Snapshot,
  plan: CourseSyncPlan,
): CoursePublicationPreview {
  return {
    source: {
      id: snapshot.source.course.id,
      title: snapshot.source.course.title,
      slug: snapshot.source.course.slug,
      environment: snapshot.sourceEnvironment ?? snapshot.environment,
    },
    target: {
      id: plan.course.id,
      title: plan.course.title,
      slug: plan.course.slug,
      environment: snapshot.environment,
      audience: plan.course.audience,
      exists: !snapshot.target.missing,
    },
    modules: plan.modules.length,
    lessons: plan.lessons.length,
    retiredModules: plan.retirements.modules.length,
    retiredLessons: plan.retirements.lessons.length,
  }
}

/** Somente timestamps das linhas são Date; documentos autorais já são valores JSON. */
type StoredDate<T> = T extends Date ? string : T
type StoredRow<T> = { [K in keyof T]: StoredDate<T[K]> }
type StoredCourseSnapshot = Omit<
  CourseSnapshot,
  'course' | 'modules' | 'lessons' | 'archivedModules' | 'archivedLessons'
> & {
  course: StoredRow<CourseSnapshot['course']>
  modules: Array<StoredRow<CourseSnapshot['modules'][number]>>
  lessons: Array<Omit<LessonSnapshot, 'row'> & { row: StoredRow<LessonSnapshot['row']> }>
  archivedModules?: Array<StoredRow<NonNullable<CourseSnapshot['archivedModules']>[number]>>
  archivedLessons?: Array<StoredRow<NonNullable<CourseSnapshot['archivedLessons']>[number]>>
}
export type StoredPublicationSnapshot = Omit<Snapshot, 'source' | 'target'> & {
  source: StoredCourseSnapshot
  target: StoredCourseSnapshot
}

export function storePublicationSnapshot(snapshot: Snapshot): StoredPublicationSnapshot {
  return JSON.parse(JSON.stringify(snapshot)) as StoredPublicationSnapshot
}
/** Only database row timestamps are hydrated. Dates inside projects remain authored strings. */
export function readPublicationSource(
  source: StoredPublicationSnapshot['source'],
): Snapshot['source'] {
  const date = (value: string) => {
    const parsed = new Date(value)
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString() !== value)
      throw new Error('Data inválida no registro de publicação')
    return parsed
  }
  const rowDates = (row: { createdAt: string; updatedAt: string }) => ({
    createdAt: date(row.createdAt),
    updatedAt: date(row.updatedAt),
  })
  const archivedDates = (row: {
    createdAt: string
    updatedAt: string
    archivedAt: string | null
  }) => ({ ...rowDates(row), archivedAt: row.archivedAt ? date(row.archivedAt) : null })
  const { archivedModules, archivedLessons, ...active } = source
  const { publishedAt, ...courseRow } = source.course
  return {
    ...active,
    course: {
      ...courseRow,
      ...rowDates(source.course),
      // Registro antigo não traz o campo: continua sem ele.
      ...(publishedAt !== undefined ? { publishedAt: publishedAt ? date(publishedAt) : null } : {}),
    },
    modules: source.modules.map((row) => ({ ...row, ...archivedDates(row) })),
    lessons: source.lessons.map((lesson) => ({
      ...lesson,
      row: { ...lesson.row, ...archivedDates(lesson.row) },
    })),
    ...(archivedModules
      ? { archivedModules: archivedModules.map((row) => ({ ...row, ...archivedDates(row) })) }
      : {}),
    ...(archivedLessons
      ? { archivedLessons: archivedLessons.map((row) => ({ ...row, ...archivedDates(row) })) }
      : {}),
  }
}
export function readPublicationSnapshot(stored: StoredPublicationSnapshot): Snapshot {
  return {
    ...stored,
    source: readPublicationSource(stored.source),
    target: readPublicationSource(stored.target),
  }
}

export interface CoursePublicationSeed {
  id: string
  requestKey: string
  actorId: string
  operation: CoursePublicationOperation
  snapshot: Snapshot
  snapshotHash: string
  planHash: string
  preview: CoursePublicationPreview
}
export interface PublicationTaskSeed {
  id: string
  kind: 'media-plan' | 'voice' | 'video' | 'knowledge' | 'r2-copy' | 'vimeo-copy'
  input: Record<string, unknown>
}
export const publicationTerminal = (status: CoursePublicationStatus) =>
  ['completed', 'failed', 'cancelled'].includes(status)
export class CoursePublicationConflictError extends DomainError {
  readonly code = 'COURSE_PUBLICATION_CONFLICT'
}
export class CoursePublicationLeaseError extends DomainError {
  readonly code = 'COURSE_PUBLICATION_LEASE_LOST'
}
