import { and, eq, inArray, isNull, ne } from 'drizzle-orm'
import {
  buildSkillsCoverage,
  type SkillsCoverageCourse,
  type SkillsCoverageReader,
} from '../../../domain/learning/skills-coverage'
import type { Database } from './db'
import { courses, lessonBlocks, lessonStructures, lessons } from './schema'

/**
 * A cobertura do Mapa de habilidades (Famílias e Escolas, lote 6): cursos das crianças fora do
 * arquivo, as partes publicadas de cada aula publicada e as questões dos blocos de quiz ativos.
 */
export class DrizzleSkillsCoverageRepository implements SkillsCoverageReader {
  constructor(private readonly db: Database) {}

  async coverage(audience: 'kids' | 'adult'): Promise<SkillsCoverageCourse[]> {
    const courseRows = await this.db
      .select({
        courseId: courses.id,
        title: courses.title,
        slug: courses.slug,
        status: courses.status,
      })
      .from(courses)
      .where(
        and(
          eq(courses.audience, audience),
          eq(courses.learner, 'child'),
          ne(courses.status, 'archived'),
        ),
      )
    const courseIds = courseRows.map((row) => row.courseId)
    if (!courseIds.length) return []
    const lessonRows = await this.db
      .select({
        courseId: lessons.courseId,
        lessonId: lessons.id,
        sections: lessonStructures.sections,
      })
      .from(lessons)
      .leftJoin(lessonStructures, eq(lessonStructures.lessonId, lessons.id))
      .where(
        and(
          inArray(lessons.courseId, courseIds),
          eq(lessons.isPublished, true),
          isNull(lessons.archivedAt),
        ),
      )
    const lessonIds = lessonRows.map((row) => row.lessonId)
    const quizzes = lessonIds.length
      ? await this.db
          .select({ lessonId: lessonBlocks.lessonId, content: lessonBlocks.content })
          .from(lessonBlocks)
          .where(
            and(
              inArray(lessonBlocks.lessonId, lessonIds),
              eq(lessonBlocks.kind, 'quiz'),
              isNull(lessonBlocks.archivedAt),
            ),
          )
      : []
    return buildSkillsCoverage({ courses: courseRows, lessons: lessonRows, quizzes })
  }
}
