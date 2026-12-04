import { and, asc, eq } from 'drizzle-orm'
import type {
  TeachingCourse,
  TeachingCoursesReader,
} from '../../../domain/ports/teaching-courses.port'
import type { Database } from './db'
import { contentRoles } from './editorial.schema'
import { courses } from './schema'

/** Os cursos em que a pessoa aparece como autora ou revisora em `content_roles`. */
export class DrizzleTeachingCourses implements TeachingCoursesReader {
  constructor(private readonly db: Database) {}

  async coursesOf(userId: string): Promise<TeachingCourse[]> {
    const rows = await this.db
      .select({
        courseId: courses.id,
        title: courses.title,
        audience: courses.audience,
        status: courses.status,
        role: contentRoles.role,
      })
      .from(contentRoles)
      .innerJoin(courses, eq(courses.id, contentRoles.targetId))
      .where(and(eq(contentRoles.userId, userId), eq(contentRoles.targetKind, 'course')))
      .orderBy(asc(courses.title), asc(contentRoles.role))
    const byCourse = new Map<string, TeachingCourse>()
    for (const row of rows) {
      const current = byCourse.get(row.courseId) ?? {
        courseId: row.courseId,
        title: row.title,
        audience: row.audience === 'kids' ? 'kids' : 'adult',
        status: row.status,
        roles: [],
      }
      if (!current.roles.includes(row.role)) current.roles.push(row.role)
      byCourse.set(row.courseId, current)
    }
    return [...byCourse.values()]
  }
}
