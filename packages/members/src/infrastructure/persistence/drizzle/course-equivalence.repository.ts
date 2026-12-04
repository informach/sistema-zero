import { asc, eq, inArray, sql } from 'drizzle-orm'
import {
  type CourseEquivalenceProof,
  type CurrentIds,
  type EquivalenceCourseInput,
  equivalenceProofHash,
} from '../../../domain/journey-unification/course-equivalence'
import type { Database } from './db'
import { courseEquivalences, courses, lessonBlocks, lessons, modules } from './schema'

export class CourseEquivalenceConflictError extends Error {
  constructor(readonly legacyCourseId: string) {
    super(
      `A cópia ${legacyCourseId} já tem outra equivalência registrada. Nada foi alterado; confira a prova antes de mexer.`,
    )
  }
}

const toInput = (row: typeof courses.$inferSelect): EquivalenceCourseInput => ({
  id: row.id,
  slug: row.slug,
  audience: row.audience,
  learner: row.learner,
  metadata: row.metadata ?? null,
})

/** Leitura e gravação das equivalências da Jornada única (J1). */
export class DrizzleCourseEquivalenceRepository {
  constructor(private readonly db: Database) {}

  /** Todos os cursos adultos: as cópias candidatas e os avulsos adultos (transição). */
  async listAdultCourses(): Promise<EquivalenceCourseInput[]> {
    const rows = await this.db
      .select()
      .from(courses)
      .where(eq(courses.audience, 'adult'))
      .orderBy(asc(courses.slug))
    return rows.map(toInput)
  }

  async findCourses(ids: readonly string[]): Promise<Map<string, EquivalenceCourseInput>> {
    if (!ids.length) return new Map()
    const rows = await this.db
      .select()
      .from(courses)
      .where(inArray(courses.id, [...ids]))
    return new Map(rows.map((row) => [row.id, toInput(row)]))
  }

  /** Aulas atuais (inclusive arquivadas) de cada curso. */
  async lessonIdsByCourse(courseIds: readonly string[]): Promise<Map<string, string[]>> {
    const result = new Map<string, string[]>()
    if (!courseIds.length) return result
    const rows = await this.db
      .select({ courseId: lessons.courseId, lessonId: lessons.id })
      .from(lessons)
      .where(inArray(lessons.courseId, [...courseIds]))
    for (const row of rows) {
      const list = result.get(row.courseId) ?? []
      list.push(row.lessonId)
      result.set(row.courseId, list)
    }
    return result
  }

  /** Módulos, aulas e blocos que existem hoje (inclusive arquivados) em cada curso. */
  async currentIds(courseIds: readonly string[]): Promise<Map<string, CurrentIds>> {
    const result = new Map<string, { modules: string[]; lessons: string[]; blocks: string[] }>()
    if (!courseIds.length) return result
    for (const id of courseIds) result.set(id, { modules: [], lessons: [], blocks: [] })
    const ids = [...courseIds]
    const [moduleRows, lessonRows, blockRows] = await Promise.all([
      this.db
        .select({ courseId: modules.courseId, id: modules.id })
        .from(modules)
        .where(inArray(modules.courseId, ids)),
      this.db
        .select({ courseId: lessons.courseId, id: lessons.id })
        .from(lessons)
        .where(inArray(lessons.courseId, ids)),
      this.db
        .select({ courseId: lessons.courseId, id: lessonBlocks.id })
        .from(lessonBlocks)
        .innerJoin(lessons, eq(lessons.id, lessonBlocks.lessonId))
        .where(inArray(lessons.courseId, ids)),
    ])
    for (const row of moduleRows) result.get(row.courseId)?.modules.push(row.id)
    for (const row of lessonRows) result.get(row.courseId)?.lessons.push(row.id)
    for (const row of blockRows) result.get(row.courseId)?.blocks.push(row.id)
    return result
  }

  /**
   * Jornada única (J4c): as cópias `-adulto` de um curso canônico, pela equivalência provada. A
   * compra antiga pelo slug da cópia vale no canônico, e a trava da Jornada adulta é lida pela
   * cópia até a conversão da J5.
   */
  async adultCopiesOf(canonicalCourseId: string): Promise<{ id: string; slug: string }[]> {
    return this.db
      .select({ id: courses.id, slug: courses.slug })
      .from(courseEquivalences)
      .innerJoin(courses, eq(courses.id, courseEquivalences.legacyCourseId))
      .where(eq(courseEquivalences.canonicalCourseId, canonicalCourseId))
      .orderBy(asc(courses.slug))
  }

  /**
   * Jornada única (J7): a cópia antiga `-adulto` mudou para o canônico? Só depois da conversão do
   * histórico; devolve o slug do canônico e o mapa das aulas (cópia → canônico) da prova.
   */
  async movedJourneyCopy(
    slug: string,
  ): Promise<{ courseSlug: string; lessons: Record<string, string> } | null> {
    const [row] = await this.db.execute<{
      slug: string
      lessons: Record<string, string> | null
    }>(sql`
      select canonical.slug, e.proof -> 'maps' -> 'lessons' as lessons
      from members.courses legacy
      join members.course_equivalences e on e.legacy_course_id = legacy.id
      join members.courses canonical on canonical.id = e.canonical_course_id
      where legacy.slug = ${slug} and legacy.origin = 'journey_copy'
        and exists (select 1 from members.journey_history_conversion_runs where state = 'applied')
      limit 1`)
    return row ? { courseSlug: row.slug, lessons: row.lessons ?? {} } : null
  }

  async adultJourneyConverted(): Promise<boolean> {
    const [row] = await this.db.execute<{ converted: boolean }>(sql`
      select exists (
        select 1 from members.journey_history_conversion_runs where state = 'applied'
      ) as converted`)
    return row?.converted === true
  }

  async listEquivalences() {
    return this.db.select().from(courseEquivalences).orderBy(asc(courseEquivalences.recordedAt))
  }

  /**
   * Grava a prova se ainda não existe. Repetir a mesma prova não muda nada; prova diferente para a
   * mesma cópia é recusada (a linha é imutável).
   */
  async record(proof: CourseEquivalenceProof, actor: string): Promise<'recorded' | 'unchanged'> {
    const proofHash = equivalenceProofHash(proof)
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`course-equivalence:${proof.legacyCourseId}`}, 0))`,
      )
      const [existing] = await tx
        .select({ proofHash: courseEquivalences.proofHash })
        .from(courseEquivalences)
        .where(eq(courseEquivalences.legacyCourseId, proof.legacyCourseId))
      if (existing) {
        if (existing.proofHash !== proofHash)
          throw new CourseEquivalenceConflictError(proof.legacyCourseId)
        return 'unchanged'
      }
      await tx.insert(courseEquivalences).values({
        legacyCourseId: proof.legacyCourseId,
        canonicalCourseId: proof.canonicalCourseId,
        source: 'content_mirror',
        proof: proof as unknown as Record<string, unknown>,
        proofHash,
        recordedBy: actor,
      })
      // Jornada única (J4): o canônico vira curso da Jornada e a cópia, cópia da Jornada.
      await tx.execute(sql`select members.sync_course_distribution()`)
      return 'recorded'
    })
  }
}
