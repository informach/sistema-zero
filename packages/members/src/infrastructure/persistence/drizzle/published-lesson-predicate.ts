import { and, eq, isNull } from 'drizzle-orm'
import { lessons, modules } from './schema'

/** Caller joins the module. Numerator and denominator must use this same current outline. */
export function publishedLessonPredicate() {
  return and(eq(lessons.isPublished, true), isNull(lessons.archivedAt), isNull(modules.archivedAt))
}
