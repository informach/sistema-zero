import type { AgeBand } from '@sistemazero/core/age-bands'
import type { BandCoverageFact } from '@sistemazero/core/band-authoring'
import type {
  BandTrackAudience,
  BandTrackItemKind,
  BandTrackItemState,
  BandTrackItemView,
  BandTrackLooseActivity,
  BandTrackMatrixView,
  BandTrackStartCounts,
  BandTrackSummary,
  BandTrackUnitView,
  BandTrackView,
} from '@sistemazero/core/band-tracks'
import { BAND_TRACK_MESSAGES } from '@sistemazero/core/band-tracks'
import type { CourseOrigin } from '@sistemazero/core/course/distribution'
import { moduleAnimation } from '@sistemazero/core/course/module-animation'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import {
  type BandTrackBrief,
  type BandTrackItemRef,
  type BandTrackRecord,
  type BandTrackRepository,
  bandTrackInvalid,
} from '../../../domain/band-tracks/band-tracks'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import { ACTIVITY_REVISION_ACTIVE } from './activity-catalogue.reader'
import type { Database } from './db'
import {
  courses,
  editorialTrackItems,
  editorialTracks,
  editorialTrackUnits,
  learningLessonSubjects,
  lessonCompletions,
  lessonProgress,
} from './schema'

type TrackRow = typeof editorialTracks.$inferSelect
type Executor = Pick<Database, 'select' | 'update' | 'insert' | 'delete' | 'execute'>

/**
 * O título, o estado e a faixa de cada item de atividade: no ar = a régua do catálogo (revisão
 * vigente, não retirada, com a variante de casa, biblioteca publicada); senão, rascunho.
 */
const ACTIVITY_FACTS = sql`
  select a.id, a.library_id, l.title as library_title, r.published_at as published_at,
    coalesce(r.title, d.content ->> 'title', '') as title,
    case when l.state = 'published' and ${ACTIVITY_REVISION_ACTIVE} then 'live' else 'draft' end as state,
    r.content -> 'record' ->> 'ageBand' as age_band
  from members.activities a
  join members.activity_libraries l on l.id = a.library_id
  left join members.activity_revisions r on r.id = a.current_revision_id
  left join members.activity_revision_withdrawals w on w.revision_id = r.id
  left join members.activity_drafts d on d.activity_id = a.id`

/**
 * A etapa biblioteca inteira (Marco B): o título, o estado (no ar = publicada com alguma atividade no
 * ar), a faixa (quando as atividades no ar têm uma faixa só) e quantas atividades estão no ar.
 */
const LIBRARY_FACTS = sql`
  select l.id, l.title, l.published_at,
    case when l.state = 'published' and count(f.id) > 0 then 'live'
      when l.state = 'archived' then 'archived' else 'draft' end as state,
    case when count(f.id) > 0 and count(distinct coalesce(f.age_band, '')) = 1
      then min(f.age_band) end as age_band,
    count(f.id)::int as activities,
    coalesce(array_agg(distinct coalesce(f.age_band, '')) filter (where f.id is not null), '{}') as bands
  from members.activity_libraries l
  left join (${ACTIVITY_FACTS}) f on f.library_id = l.id and f.state = 'live'
  group by l.id`

const BRIEF = {
  id: editorialTracks.id,
  audience: editorialTracks.audience,
  areaSlug: editorialTracks.areaSlug,
  ageBand: editorialTracks.ageBand,
  status: editorialTracks.status,
  archivedAt: editorialTracks.archivedAt,
}

function briefOf({
  archivedAt,
  ...row
}: { archivedAt: Date | null } & Omit<BandTrackBrief, 'archived'>) {
  return { ...row, archived: archivedAt !== null }
}

/** Trilhas por faixa (T6): as trilhas e os itens em `editorial_tracks` e `editorial_track_items`. */
export class DrizzleBandTrackRepository implements BandTrackRepository {
  constructor(private readonly db: Database) {}

  private async items(executor: Executor, trackIds: readonly string[]) {
    if (trackIds.length === 0) return new Map<string, BandTrackItemView[]>()
    const rows = await executor.execute<{
      track_id: string
      kind: BandTrackItemKind
      id: string
      title: string
      state: BandTrackItemState
      age_band: AgeBand | null
      all_ages: boolean
      challenge: boolean
      position: number
      library_activities: number | null
      unit_id: string | null
    }>(sql`
      select i.track_id, i.kind, coalesce(i.course_id, i.activity_id, i.library_id) as id,
        coalesce(c.title, f.title, lf.title, '') as title,
        case when i.kind = 'course' then
          case c.status::text when 'published' then 'live' else c.status::text end
        when i.kind = 'library' then lf.state
        else f.state end as state,
        coalesce(c.age_band, f.age_band, lf.age_band) as age_band,
        coalesce(c.all_ages, false) as all_ages,
        i.challenge, i.position, lf.activities as library_activities, i.unit_id
      from members.editorial_track_items i
      left join members.courses c on c.id = i.course_id
      left join (${ACTIVITY_FACTS}) f on f.id = i.activity_id
      left join (${LIBRARY_FACTS}) lf on lf.id = i.library_id
      where i.track_id in (${sql.join(
        trackIds.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})
      order by i.track_id, i.position`)
    const byTrack = new Map<string, BandTrackItemView[]>()
    for (const row of rows) {
      const list = byTrack.get(row.track_id) ?? []
      list.push({
        kind: row.kind,
        id: row.id,
        title: row.title,
        state: row.state,
        ageBand: row.age_band,
        allAges: row.all_ages,
        challenge: row.challenge,
        position: Number(row.position),
        ...(row.kind === 'library'
          ? { libraryActivities: Number(row.library_activities ?? 0) }
          : {}),
        unitId: row.unit_id,
      })
      byTrack.set(row.track_id, list)
    }
    return byTrack
  }

  /** As unidades de cada trilha pedida, em ordem (Marco B, B5). */
  private async units(executor: Executor, trackIds: readonly string[]) {
    const byTrack = new Map<string, BandTrackUnitView[]>()
    if (trackIds.length === 0) return byTrack
    const rows = await executor
      .select()
      .from(editorialTrackUnits)
      .where(inArray(editorialTrackUnits.trackId, [...trackIds]))
      .orderBy(asc(editorialTrackUnits.trackId), asc(editorialTrackUnits.position))
    for (const row of rows)
      byTrack.set(row.trackId, [
        ...(byTrack.get(row.trackId) ?? []),
        {
          id: row.id,
          title: row.title,
          position: row.position,
          chest:
            row.chestXp === null || row.chestCoins === null
              ? null
              : { xp: row.chestXp, coins: row.chestCoins },
          summary: row.summary,
          animation: moduleAnimation(row.animation),
        },
      ])
    return byTrack
  }

  private async full(executor: Executor, row: TrackRow): Promise<BandTrackView> {
    const [items, units] = await Promise.all([
      this.items(executor, [row.id]),
      this.units(executor, [row.id]),
    ])
    return this.view(row, items.get(row.id) ?? [], units.get(row.id) ?? [])
  }

  private view(
    row: TrackRow,
    items: readonly BandTrackItemView[],
    units: readonly BandTrackUnitView[] = [],
  ): BandTrackView {
    return {
      id: row.id,
      name: row.name,
      objective: row.objective,
      audience: row.audience,
      areaSlug: row.areaSlug,
      ageBand: row.ageBand,
      nextTrackId: row.nextTrackId,
      goals: row.goals,
      status: row.status,
      featured: row.featured,
      archived: row.archivedAt !== null,
      sortOrder: row.sortOrder,
      version: row.version,
      updatedAt: row.updatedAt.toISOString(),
      items,
      units,
    }
  }

  async summaries(): Promise<BandTrackSummary[]> {
    const counts = this.db
      .select({
        trackId: editorialTrackItems.trackId,
        items: sql<number>`count(*)::int`.as('items'),
        challenges: sql<number>`(count(*) filter (where ${editorialTrackItems.challenge}))::int`.as(
          'challenges',
        ),
      })
      .from(editorialTrackItems)
      .groupBy(editorialTrackItems.trackId)
      .as('counts')
    const rows = await this.db
      .select({
        id: editorialTracks.id,
        name: editorialTracks.name,
        audience: editorialTracks.audience,
        areaSlug: editorialTracks.areaSlug,
        ageBand: editorialTracks.ageBand,
        nextTrackId: editorialTracks.nextTrackId,
        status: editorialTracks.status,
        archivedAt: editorialTracks.archivedAt,
        items: counts.items,
        challenges: counts.challenges,
      })
      .from(editorialTracks)
      .leftJoin(counts, eq(counts.trackId, editorialTracks.id))
      .orderBy(
        asc(editorialTracks.audience),
        asc(editorialTracks.sortOrder),
        asc(editorialTracks.name),
        asc(editorialTracks.id),
      )
    return rows.map(({ archivedAt, items, challenges, ...row }) => ({
      ...row,
      archived: archivedAt !== null,
      items: Number(items ?? 0),
      challenges: Number(challenges ?? 0),
    }))
  }

  async itemsWithoutTrack(limit: number): Promise<BandTrackMatrixView['itemsWithoutTrack']> {
    const rows = await this.db.execute<{
      kind: BandTrackItemKind
      id: string
      title: string
      age_band: AgeBand | null
      audiences: ('kids' | 'adult')[]
    }>(sql`
      select * from (
        select 'course' as kind, c.id, c.title, c.age_band, case when c.origin = 'shared_journey' then array['kids','adult']::text[] else array[case when c.learner = 'parents' then 'adult' else c.audience::text end] end as audiences
        from members.courses c
        where c.status = 'published' and c.modality = 'recorded'
          and not exists (select 1 from members.editorial_track_items i where i.course_id = c.id)
        union all
        select 'activity' as kind, f.id, f.title, f.age_band, array['kids']::text[] as audiences
        from (${ACTIVITY_FACTS}) f
        where f.state = 'live'
          and not exists (select 1 from members.editorial_track_items i
            where i.activity_id = f.id or i.library_id = f.library_id)
      ) as items
      order by title, id
      limit ${limit}`)
    return rows.map((row) => ({
      kind: row.kind,
      id: row.id,
      title: row.title,
      ageBand: row.age_band,
      audiences: row.audiences,
    }))
  }

  /**
   * "Atividades fora de trilha" (Marco B): as atividades no ar fora de trilha (nem soltas, nem pela
   * biblioteca inteira) e as bibliotecas publicadas que não são etapa de nenhuma trilha.
   */
  async activitiesWithoutTrack(limit: number): Promise<BandTrackLooseActivity[]> {
    const rows = await this.db.execute<{
      kind: 'activity' | 'library'
      id: string
      title: string
      library_id: string
      library_title: string
      age_band: AgeBand | null
      published_at: string | null
      activities: number | null
    }>(sql`
      select * from (
        select 'activity' as kind, f.id, f.title, f.library_id, f.library_title, f.age_band,
          to_char(f.published_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as published_at,
          null::int as activities
        from (${ACTIVITY_FACTS}) f
        where f.state = 'live'
          and not exists (select 1 from members.editorial_track_items i
            where i.activity_id = f.id or i.library_id = f.library_id)
        union all
        select 'library' as kind, lf.id, lf.title, lf.id as library_id, lf.title as library_title,
          lf.age_band,
          to_char(lf.published_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as published_at,
          lf.activities
        from (${LIBRARY_FACTS}) lf
        where lf.state = 'live'
          and not exists (select 1 from members.editorial_track_items i where i.library_id = lf.id)
      ) as items
      order by title, kind, id
      limit ${limit}`)
    return [...rows].map((row) => ({
      kind: row.kind,
      id: row.id,
      title: row.title,
      libraryId: row.library_id,
      libraryTitle: row.library_title,
      ageBand: row.age_band || null,
      publishedAt: row.published_at,
      ...(row.kind === 'library' ? { activities: Number(row.activities ?? 0) } : {}),
    }))
  }

  async get(id: string): Promise<BandTrackView | null> {
    const [row] = await this.db.select().from(editorialTracks).where(eq(editorialTracks.id, id))
    if (!row) return null
    return this.full(this.db, row)
  }

  async brief(id: string): Promise<BandTrackBrief | null> {
    const [row] = await this.db
      .select(BRIEF)
      .from(editorialTracks)
      .where(eq(editorialTracks.id, id))
    return row ? briefOf(row) : null
  }

  async pointingTo(id: string): Promise<BandTrackBrief[]> {
    const rows = await this.db
      .select(BRIEF)
      .from(editorialTracks)
      .where(eq(editorialTracks.nextTrackId, id))
    return rows.map(briefOf)
  }

  async coverageFacts(band: AgeBand): Promise<BandCoverageFact[]> {
    const rows = await this.db.execute<{
      kind: 'course' | 'activity'
      id: string
      title: string
      codes: string[] | null
      socio: string[] | null
    }>(sql`
      with items as (
        select distinct i.kind, i.course_id, i.activity_id
        from members.editorial_track_items i
        join members.editorial_tracks t on t.id = i.track_id
        where t.age_band = ${band} and t.status = 'published' and t.archived_at is null
          and i.kind <> 'library'
        union
        -- A etapa biblioteca inteira conta as atividades dela (a régua de quem aprende: a da faixa).
        select distinct 'activity', null::uuid, a.id
        from members.editorial_track_items i
        join members.editorial_tracks t on t.id = i.track_id
        join members.activities a on a.library_id = i.library_id
        join members.activity_revisions r on r.id = a.current_revision_id
        where t.age_band = ${band} and t.status = 'published' and t.archived_at is null
          and i.kind = 'library' and r.content -> 'record' ->> 'ageBand' = ${band}
      )
      select 'course' as kind, c.id, c.title,
        array(
          select r.code from members.course_curriculum_refs r where r.course_id = c.id
          union
          select lr.code from members.lesson_curriculum_refs lr
          join members.lessons l on l.id = lr.lesson_id
          join members.modules m on m.id = l.module_id
          where l.course_id = c.id and l.is_published and l.archived_at is null
            and m.archived_at is null
        ) as codes,
        array(select s.skill from members.course_socio_skills s where s.course_id = c.id) as socio
      from items join members.courses c on c.id = items.course_id
      where c.status = 'published'
      union all
      select 'activity' as kind, a.id, r.title,
        array(
          select ref ->> 'code'
          from jsonb_array_elements(coalesce(r.content -> 'curricularReferences', '[]'::jsonb)) as ref
        ) as codes,
        array(
          select jsonb_array_elements_text(coalesce(r.content -> 'record' -> 'socioSkills', '[]'::jsonb))
        ) as socio
      from items join members.activities a on a.id = items.activity_id
      join members.activity_libraries l on l.id = a.library_id
      join members.activity_revisions r on r.id = a.current_revision_id
      left join members.activity_revision_withdrawals w on w.revision_id = r.id
      where l.state = 'published' and ${ACTIVITY_REVISION_ACTIVE}
      order by title, id`)
    return [...rows].map((row) => ({
      kind: row.kind,
      id: row.id,
      title: row.title,
      bnccCodes: row.codes ?? [],
      socioSkills: row.socio ?? [],
    }))
  }

  async startCounts(courseIds: readonly string[]): Promise<BandTrackStartCounts> {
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
    // Cada aluno pelo sujeito classificado da aula (a conta adulta ou a criança): sem a
    // classificação, a leitura recusa em vez de contar a mesma pessoa duas vezes.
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

  async itemRefs(
    items: readonly { kind: BandTrackItemKind; id: string }[],
  ): Promise<BandTrackItemRef[]> {
    const courseIds = items.filter((item) => item.kind === 'course').map((item) => item.id)
    const activityIds = items.filter((item) => item.kind === 'activity').map((item) => item.id)
    const libraryIds = items.filter((item) => item.kind === 'library').map((item) => item.id)
    const [courseRows, activityRows, libraryRows] = await Promise.all([
      courseIds.length === 0
        ? []
        : this.db
            .select({
              id: courses.id,
              audience: courses.audience,
              learner: courses.learner,
              modality: courses.modality,
              origin: courses.origin,
              ageBand: courses.ageBand,
              allAges: courses.allAges,
            })
            .from(courses)
            .where(inArray(courses.id, courseIds)),
      activityIds.length === 0
        ? []
        : this.db.execute<{ id: string; age_band: AgeBand | null }>(sql`
            select f.id, f.age_band from (${ACTIVITY_FACTS}) f
            where f.id in (${sql.join(
              activityIds.map((id) => sql`${id}::uuid`),
              sql`, `,
            )})`),
      libraryIds.length === 0
        ? []
        : this.db.execute<{ id: string; state: string; bands: string[] }>(sql`
            select l.id, l.state, lf.bands from members.activity_libraries l
            join (${LIBRARY_FACTS}) lf on lf.id = l.id
            where l.id in (${sql.join(
              libraryIds.map((id) => sql`${id}::uuid`),
              sql`, `,
            )})`),
    ])
    const courseBy = new Map(courseRows.map((row) => [row.id, row]))
    const activityBy = new Map([...activityRows].map((row) => [row.id, row]))
    const libraryBy = new Map([...libraryRows].map((row) => [row.id, row]))
    return items.flatMap((item): BandTrackItemRef[] => {
      if (item.kind === 'course') {
        const row = courseBy.get(item.id)
        return row ? [{ kind: 'course', ...row, origin: row.origin as CourseOrigin }] : []
      }
      if (item.kind === 'library') {
        const library = libraryBy.get(item.id)
        return library
          ? [
              {
                kind: 'library',
                id: library.id,
                published: library.state === 'published',
                liveBands: (library.bands ?? []).map((band) => (band ? (band as AgeBand) : null)),
              },
            ]
          : []
      }
      const row = activityBy.get(item.id)
      return row ? [{ kind: 'activity', id: row.id, ageBand: row.age_band }] : []
    })
  }

  /**
   * Grava as unidades (Marco B, B5): as que saíram são apagadas, as que ficam guardam o id (a chave
   * do baú aberto), as novas entram com o id do editor. Um id de unidade de OUTRA trilha recusa.
   */
  private async replaceUnits(
    executor: Executor,
    trackId: string,
    units: NonNullable<BandTrackRecord['units']>,
  ): Promise<void> {
    const keep = units.map((unit) => unit.id.toLowerCase())
    await executor.delete(editorialTrackUnits).where(
      keep.length > 0
        ? and(
            eq(editorialTrackUnits.trackId, trackId),
            sql`${editorialTrackUnits.id} not in (${sql.join(
              keep.map((id) => sql`${id}::uuid`),
              sql`, `,
            )})`,
          )
        : eq(editorialTrackUnits.trackId, trackId),
    )
    for (const [position, unit] of units.entries()) {
      const fields = {
        title: unit.title,
        position,
        chestXp: unit.chest?.xp ?? null,
        chestCoins: unit.chest?.coins ?? null,
        // Marco B (B6): o resumo vazio vira nulo; a animação é a referência já conferida.
        summary: unit.summary?.trim() ? unit.summary.trim() : null,
        animation: unit.animation ?? null,
      }
      const saved = await executor
        .insert(editorialTrackUnits)
        .values({ id: unit.id.toLowerCase(), trackId, ...fields })
        .onConflictDoUpdate({
          target: editorialTrackUnits.id,
          set: fields,
          setWhere: eq(editorialTrackUnits.trackId, trackId),
        })
        .returning({ id: editorialTrackUnits.id })
      if (saved.length === 0) throw bandTrackInvalid(BAND_TRACK_MESSAGES.unitUnknown)
    }
  }

  private async replaceItems(
    executor: Executor,
    trackId: string,
    items: BandTrackRecord['items'],
    units: BandTrackRecord['units'],
  ): Promise<void> {
    await executor.delete(editorialTrackItems).where(eq(editorialTrackItems.trackId, trackId))
    await this.replaceUnits(executor, trackId, units ?? [])
    if (items.length > 0)
      await executor.insert(editorialTrackItems).values(
        items.map((item, position) => ({
          trackId,
          kind: item.kind,
          courseId: item.kind === 'course' ? item.id : null,
          activityId: item.kind === 'activity' ? item.id : null,
          libraryId: item.kind === 'library' ? item.id : null,
          unitId: item.unit ? item.unit.toLowerCase() : null,
          position,
          challenge: item.challenge,
        })),
      )
  }

  private fields(record: BandTrackRecord, now: Date) {
    return {
      name: record.name,
      objective: record.objective,
      areaSlug: record.areaSlug,
      ageBand: record.ageBand,
      nextTrackId: record.nextTrackId,
      goals: [...record.goals],
      status: record.status,
      featured: record.featured,
      archivedAt: record.archived ? now : null,
      updatedAt: now,
    }
  }

  create(
    audience: BandTrackAudience,
    record: BandTrackRecord,
    actorId: string,
    now: Date,
  ): Promise<BandTrackView> {
    return this.db.transaction(async (tx) => {
      const [last] = await tx
        .select({ max: sql<number>`coalesce(max(${editorialTracks.sortOrder}), -1)::int` })
        .from(editorialTracks)
        .where(eq(editorialTracks.audience, audience))
      const [row] = await tx
        .insert(editorialTracks)
        .values({
          ...this.fields(record, now),
          audience,
          sortOrder: Number(last?.max ?? -1) + 1,
          createdByUserId: actorId,
          createdAt: now,
        })
        .returning()
      if (!row) throw new Error('band track insert returned no row')
      await this.replaceItems(tx, row.id, record.items, record.units)
      return this.full(tx, row)
    })
  }

  update(
    id: string,
    version: number,
    record: BandTrackRecord,
    now: Date,
  ): Promise<BandTrackView | null> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx
        .select({ archivedAt: editorialTracks.archivedAt })
        .from(editorialTracks)
        .where(eq(editorialTracks.id, id))
      const [row] = await tx
        .update(editorialTracks)
        .set({
          ...this.fields(record, now),
          // Arquivar guarda o instante da primeira vez.
          archivedAt: record.archived ? (current?.archivedAt ?? now) : null,
          version: sql`${editorialTracks.version} + 1`,
        })
        .where(and(eq(editorialTracks.id, id), eq(editorialTracks.version, version)))
        .returning()
      if (!row) return null
      await this.replaceItems(tx, id, record.items, record.units)
      return this.full(tx, row)
    })
  }
}
