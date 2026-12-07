import type {
  EditorialTrackInput,
  EditorialTrackPatch,
  EditorialTrackView,
  PublishedTrack,
} from '@sistemazero/core/editorial'
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type {
  EditorialTrackCourseRef,
  EditorialTrackRepository,
  EditorialTrackStartCounts,
} from '../../../domain/ports/editorial-track-repository.port'
import type { Database } from './db'
import {
  courses,
  editorialTrackItems,
  editorialTracks,
  learningLessonSubjects,
  lessonCompletions,
  lessonProgress,
} from './schema'

type TrackRow = typeof editorialTracks.$inferSelect
type Executor = Pick<Database, 'select' | 'update' | 'insert' | 'delete'>

export class DrizzleEditorialTrackRepository implements EditorialTrackRepository {
  constructor(private readonly db: Database) {}

  private async views(
    executor: Executor,
    rows: readonly TrackRow[],
  ): Promise<EditorialTrackView[]> {
    if (rows.length === 0) return []
    // A vista antiga mostra só os cursos (a atividade e o desafio são da autoria por faixa).
    const links = await executor
      .select({
        trackId: editorialTrackItems.trackId,
        courseId: courses.id,
        position: editorialTrackItems.position,
        title: courses.title,
        status: courses.status,
      })
      .from(editorialTrackItems)
      .innerJoin(courses, eq(courses.id, editorialTrackItems.courseId))
      .where(
        inArray(
          editorialTrackItems.trackId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(editorialTrackItems.position))
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      objective: row.objective,
      audience: row.audience,
      featured: row.featured,
      sortOrder: row.sortOrder,
      archived: row.archivedAt !== null,
      courses: links
        .filter((link) => link.trackId === row.id)
        .map(({ courseId, title, status, position }) => ({ courseId, title, status, position })),
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
    }))
  }

  /**
   * A troca da lista pela tela antiga: só cabe em trilha sem atividade e sem desafio (o serviço
   * recusa antes as trilhas da autoria por faixa, `managedByBands`).
   */
  private async replaceCourses(executor: Executor, trackId: string, courseIds: readonly string[]) {
    await executor.delete(editorialTrackItems).where(eq(editorialTrackItems.trackId, trackId))
    if (courseIds.length > 0)
      await executor.insert(editorialTrackItems).values(
        courseIds.map((courseId, position) => ({
          trackId,
          kind: 'course' as const,
          courseId,
          position,
          challenge: false,
        })),
      )
  }

  async managedByBands(id: string): Promise<boolean> {
    const [row] = await this.db.execute<{ managed: boolean }>(sql`
      select exists (
        select 1 from ${editorialTracks} t where t.id = ${id}
          and (t.area_slug is not null or t.status = 'draft'
            or exists (select 1 from ${editorialTrackItems} i
              where i.track_id = t.id and (i.kind = 'activity' or i.challenge)))
      ) as managed`)
    return Boolean(row?.managed)
  }

  async list(): Promise<EditorialTrackView[]> {
    // A tela antiga não mostra os rascunhos da autoria por faixa (ela não sabe o que é rascunho).
    const rows = await this.db
      .select()
      .from(editorialTracks)
      .where(eq(editorialTracks.status, 'published'))
      // A mesma ordem da vitrine: destaque primeiro, depois a posição, nome e id (desempate).
      .orderBy(
        asc(editorialTracks.audience),
        desc(editorialTracks.featured),
        asc(editorialTracks.sortOrder),
        asc(editorialTracks.name),
        asc(editorialTracks.id),
      )
    return this.views(this.db, rows)
  }

  async get(id: string): Promise<EditorialTrackView | null> {
    const rows = await this.db.select().from(editorialTracks).where(eq(editorialTracks.id, id))
    return (await this.views(this.db, rows))[0] ?? null
  }

  async courses(ids: readonly string[]): Promise<EditorialTrackCourseRef[]> {
    if (ids.length === 0) return []
    return this.db
      .select({
        id: courses.id,
        audience: courses.audience,
        modality: courses.modality,
        learner: courses.learner,
      })
      .from(courses)
      .where(inArray(courses.id, [...ids]))
  }

  create(input: EditorialTrackInput, createdBy: string, now: Date): Promise<EditorialTrackView> {
    return this.db.transaction(async (tx) => {
      // Trilha nova entra no fim da lista do público.
      const [last] = await tx
        .select({ max: sql<number>`coalesce(max(${editorialTracks.sortOrder}), -1)::int` })
        .from(editorialTracks)
        .where(eq(editorialTracks.audience, input.audience))
      const [row] = await tx
        .insert(editorialTracks)
        .values({
          name: input.name,
          objective: input.objective,
          audience: input.audience,
          featured: input.featured,
          sortOrder: (last?.max ?? -1) + 1,
          createdByUserId: createdBy,
          createdAt: now,
          updatedAt: now,
        })
        .returning()
      if (!row) throw new Error('editorial track insert returned no row')
      await this.replaceCourses(tx, row.id, input.courseIds)
      const [view] = await this.views(tx, [row])
      if (!view) throw new Error('editorial track view missing')
      return view
    })
  }

  update(id: string, patch: EditorialTrackPatch, now: Date): Promise<EditorialTrackView | null> {
    const { version, courseIds, archived, ...fields } = patch
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(editorialTracks)
        .set({
          ...(fields.name !== undefined ? { name: fields.name } : {}),
          ...(fields.objective !== undefined ? { objective: fields.objective } : {}),
          ...(fields.featured !== undefined ? { featured: fields.featured } : {}),
          ...(archived !== undefined ? { archivedAt: archived ? now : null } : {}),
          version: sql`${editorialTracks.version} + 1`,
          updatedAt: now,
        })
        .where(and(eq(editorialTracks.id, id), eq(editorialTracks.version, version)))
        .returning()
      if (!row) return null
      if (courseIds) await this.replaceCourses(tx, id, courseIds)
      return (await this.views(tx, [row]))[0] ?? null
    })
  }

  reorder(audience: 'kids' | 'adult', trackIds: readonly string[], now: Date): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const current = await tx
        .select({ id: editorialTracks.id })
        .from(editorialTracks)
        .where(eq(editorialTracks.audience, audience))
        .orderBy(asc(editorialTracks.id))
        .for('update')
      const wanted = new Set(trackIds)
      if (current.length !== wanted.size || current.some((row) => !wanted.has(row.id))) return false
      for (const [position, id] of trackIds.entries())
        await tx
          .update(editorialTracks)
          .set({
            sortOrder: position,
            version: sql`${editorialTracks.version} + 1`,
            updatedAt: now,
          })
          .where(eq(editorialTracks.id, id))
      return true
    })
  }

  async startCounts(courseIds: readonly string[]): Promise<EditorialTrackStartCounts> {
    if (courseIds.length === 0) return { started: 0, continued: 0, courses: [] }
    const ids = [...courseIds]
    // Começar um curso = ter aberto (posição guardada) ou concluído alguma aula dele.
    const rawStarts = sql`
      select ${lessonProgress.userId} as user_id, ${lessonProgress.lessonId} as lesson_id, ${lessonProgress.courseId} as course_id
        from ${lessonProgress} where ${inArray(lessonProgress.courseId, ids)}
      union
      select ${lessonCompletions.userId} as user_id, ${lessonCompletions.lessonId} as lesson_id, ${lessonCompletions.courseId} as course_id
        from ${lessonCompletions} where ${inArray(lessonCompletions.courseId, ids)}
    `
    return this.db.transaction(
      async (tx) => {
        const [unclassified] = await tx.execute<{ missing: boolean }>(sql`
        select exists(select 1 from (${rawStarts}) r left join ${learningLessonSubjects} b
          on b.subject_id=r.user_id and b.lesson_id=r.lesson_id where b.subject_id is null) as missing`)
        if (unclassified?.missing) throw new LearningSubjectClassificationRequiredError()
        const starts = sql`(select distinct b.subject_kind,r.user_id,r.course_id from (${rawStarts}) r
        join ${learningLessonSubjects} b on b.subject_id=r.user_id and b.lesson_id=r.lesson_id)`
        const perCourse = [
          ...(await tx.execute<{ courseId: string; started: number }>(
            sql`select course_id as "courseId", count(*)::int as started
            from ${starts} as starts group by course_id`,
          )),
        ]
        const [totals] = [
          ...(await tx.execute<{ started: number; continued: number }>(
            sql`select count(*)::int as started, count(*) filter (where courses >= 2)::int as continued
            from (select subject_kind,user_id, count(*) as courses from ${starts} as starts group by subject_kind,user_id) as people`,
          )),
        ]
        return {
          started: Number(totals?.started ?? 0),
          continued: Number(totals?.continued ?? 0),
          courses: ids.map((courseId) => ({
            courseId,
            started: Number(
              perCourse.find((row) => String(row.courseId) === courseId)?.started ?? 0,
            ),
          })),
        }
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async published(audience: 'kids' | 'adult'): Promise<PublishedTrack[]> {
    const rows = await this.db
      .select()
      .from(editorialTracks)
      .where(
        and(
          eq(editorialTracks.audience, audience),
          isNull(editorialTracks.archivedAt),
          eq(editorialTracks.status, 'published'),
          // A vitrine antiga não sabe a faixa de quem vê: só as livres e as dos adultos (as das
          // faixas das crianças aparecem pela leitura por faixa, `/members/band-tracks`).
          or(isNull(editorialTracks.ageBand), eq(editorialTracks.ageBand, 'realizador')),
        ),
      )
      .orderBy(
        desc(editorialTracks.featured),
        asc(editorialTracks.sortOrder),
        asc(editorialTracks.name),
        asc(editorialTracks.id),
      )
    if (rows.length === 0) return []
    const links = await this.db
      .select({
        trackId: editorialTrackItems.trackId,
        courseId: courses.id,
        slug: courses.slug,
        title: courses.title,
        subtitle: courses.subtitle,
        coverImageUrl: courses.coverImageUrl,
      })
      .from(editorialTrackItems)
      .innerJoin(courses, eq(courses.id, editorialTrackItems.courseId))
      .where(
        and(
          inArray(
            editorialTrackItems.trackId,
            rows.map((row) => row.id),
          ),
          eq(courses.status, 'published'),
          // O cadastro parental antigo permanece no Kids, mas sua vitrine é da Família.
          // Jornada única: o curso da Jornada compartilhada também é do adulto (a trilha livre da
          // Jornada aparece na Família).
          audience === 'adult'
            ? or(
                eq(courses.audience, 'adult'),
                eq(courses.learner, 'parents'),
                eq(courses.origin, 'shared_journey'),
              )
            : and(eq(courses.audience, 'kids'), eq(courses.learner, 'child')),
          eq(courses.modality, 'recorded'),
        ),
      )
      .orderBy(asc(editorialTrackItems.position))
    return rows
      .map((row) => ({
        id: row.id,
        name: row.name,
        objective: row.objective,
        featured: row.featured,
        courses: links
          .filter((link) => link.trackId === row.id)
          .map(({ trackId: _trackId, ...course }) => course),
      }))
      .filter((track) => track.courses.length > 0)
  }
}
