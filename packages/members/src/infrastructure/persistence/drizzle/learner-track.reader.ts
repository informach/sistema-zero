import { type AgeBand, earlierAgeBands } from '@sistemazero/core/age-bands'
import type { BandTrackAudience, BandTrackItemKind } from '@sistemazero/core/band-tracks'
import type { CourseDestination, CourseOrigin } from '@sistemazero/core/course/distribution'
import { moduleAnimation } from '@sistemazero/core/course/module-animation'
import { coursePedagogicalClassifications } from '@sistemazero/core/learning-difficulty'
import { and, eq, inArray, isNotNull, type SQL, sql } from 'drizzle-orm'
import type {
  LearnerTrackReader,
  OpenableTrackItem,
  PublishedBandTrack,
} from '../../../domain/band-tracks/band-tracks'
import { ACTIVITY_REVISION_ACTIVE, LIBRARY_COMPOSITION } from './activity-catalogue.reader'
import type { Database } from './db'
import { activityAttempts } from './schema'

/** O curso que o público pode abrir: no ar, gravado e do app (a regra da Jornada única no adulto). */
function courseOpenable(audience: BandTrackAudience): SQL {
  const fits =
    audience === 'kids'
      ? sql`c.audience = 'kids' and c.learner = 'child'`
      : sql`(c.audience = 'adult' or c.learner = 'parents' or c.origin = 'shared_journey')`
  return sql`(c.status = 'published' and c.modality = 'recorded' and ${fits})`
}

/** A atividade no ar (a régua do catálogo, com a biblioteca publicada); só o Kids joga atividade. */
function activityOpenable(audience: BandTrackAudience): SQL {
  return audience === 'kids'
    ? sql`(l.state = 'published' and ${ACTIVITY_REVISION_ACTIVE})`
    : sql`false`
}

/**
 * A etapa biblioteca inteira (Marco B): a biblioteca publicada, só no Kids. As atividades dela vêm
 * numa leitura à parte (`libraryActivities`); a etapa sem atividade no ar some.
 */
function libraryOpenable(audience: BandTrackAudience): SQL {
  return audience === 'kids' ? sql`(lib.state = 'published')` : sql`false`
}

// Tipo (não interface): `db.execute<T>` exige um registro com índice.
type LibraryActivityRow = {
  track_id: string
  library_id: string
  id: string
  title: string
  revision_id: string
}

// Tipo (não interface): `db.execute<T>` exige um registro com índice.
type ItemRow = {
  track_id: string
  kind: BandTrackItemKind
  id: string
  origin: CourseOrigin | null
  destination: CourseDestination | null
  audience: 'kids' | 'adult' | null
  learner: 'child' | 'parents' | null
  slug: string | null
  title: string
  subtitle: string | null
  trail_badge: string | null
  cover_image_url: string | null
  presenter_name?: string | null
  age_band: AgeBand | null
  pedagogical_classifications?: unknown
  challenge: boolean
  library_id: string | null
  revision_id: string | null
  unit_id?: string | null
}

function item(row: ItemRow): OpenableTrackItem {
  return {
    kind: row.kind,
    id: row.id,
    distribution:
      row.kind === 'course' && row.origin && row.audience && row.learner
        ? {
            origin: row.origin,
            destination: row.destination,
            audience: row.audience,
            learner: row.learner,
          }
        : null,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    trailBadge: row.trail_badge,
    coverImageUrl: row.cover_image_url,
    presenterName: row.presenter_name ?? null,
    ageBand: row.age_band,
    pedagogicalClassifications: coursePedagogicalClassifications({
      pedagogicalClassifications: row.pedagogical_classifications,
    }),
    challenge: row.challenge,
    activity:
      row.kind === 'activity' && row.library_id && row.revision_id
        ? { libraryId: row.library_id, revisionId: row.revision_id }
        : null,
    unitId: row.unit_id ?? null,
  }
}

/** Trilhas por faixa (T6b): a leitura de quem aprende. Só `select`. */
export class DrizzleLearnerTrackReader implements LearnerTrackReader {
  constructor(private readonly db: Database) {}

  private async tracks(
    where: SQL,
    viewer: BandTrackAudience,
    options: { target?: string; challengesOnly?: boolean } = {},
  ): Promise<PublishedBandTrack[]> {
    const tracks = await this.db.execute<{
      id: string
      name: string
      objective: string
      area_slug: string | null
      age_band: AgeBand | null
      next_track_id: string | null
      goals: string[]
    }>(sql`
      select t.id, t.name, t.objective, t.area_slug, t.age_band, t.next_track_id, t.goals
      from members.editorial_tracks t
      where t.status = 'published' and t.archived_at is null and ${where}
      order by t.featured desc, t.sort_order, t.name, t.id`)
    if (tracks.length === 0) return []
    // Uma trilha que só aponta para o desafio pedido fornece o vínculo, sem carregar seus itens.
    const selected = [...tracks].filter((t) => !options.target || t.id === options.target)
    const ids = selected.length
      ? sql.join(
          selected.map((track) => sql`${track.id}::uuid`),
          sql`, `,
        )
      : sql`null`
    const challenge = options.challengesOnly ? sql`i.challenge` : sql`true`
    const items = await this.db.execute<ItemRow>(sql`
      select i.track_id, i.kind, coalesce(i.course_id, i.activity_id, i.library_id) as id,
        c.origin, c.destination, c.audience::text as audience, c.learner, c.slug, coalesce(c.title, r.title, lib.learner->>'title', lib.title, '') as title, c.subtitle, c.cover_image_url,
        case i.kind when 'course' then c.trail_badge when 'activity' then r.content ->> 'trailBadge'
          when 'library' then lib.trail_badge end as trail_badge,
        c.presenter_name, coalesce(c.age_band, r.content -> 'record' ->> 'ageBand') as age_band, i.challenge,
        case when i.kind = 'course' then c.metadata -> 'pedagogicalClassifications'
          when i.kind = 'activity' then r.content -> 'record' -> 'pedagogicalClassifications' end as pedagogical_classifications,
        coalesce(a.library_id, i.library_id) as library_id, r.id as revision_id, i.unit_id
      from members.editorial_track_items i
      left join members.courses c on c.id = i.course_id
      left join members.activities a on a.id = i.activity_id
      left join members.activity_libraries l on l.id = a.library_id
      left join members.activity_revisions r on r.id = a.current_revision_id
      left join members.activity_revision_withdrawals w on w.revision_id = r.id
      left join members.activity_libraries lib on lib.id = i.library_id
      where i.track_id in (${ids}) and ${challenge}
        and ((i.kind = 'course' and ${courseOpenable(viewer)})
          or (i.kind = 'activity' and ${activityOpenable(viewer)})
          or (i.kind = 'library' and ${libraryOpenable(viewer)}))
      order by i.track_id, i.position`)
    const libraries = await this.libraryActivities(
      [...items].filter((row) => row.kind === 'library').map((row) => row.track_id),
      viewer,
      challenge,
    )
    // Marco B (B5): as unidades de cada trilha, em ordem.
    const units = await this.db.execute<{
      track_id: string
      id: string
      title: string
      position: number
      chest_xp: number | null
      chest_coins: number | null
      summary: string | null
      animation: unknown
    }>(sql`
      select u.track_id, u.id, u.title, u.position, u.chest_xp, u.chest_coins, u.summary,
        u.animation
      from members.editorial_track_units u
      where u.track_id in (${ids})
      order by u.track_id, u.position`)
    return [...tracks].map((track) => ({
      id: track.id,
      name: track.name,
      objective: track.objective,
      areaSlug: track.area_slug,
      ageBand: track.age_band,
      nextTrackId: track.next_track_id,
      goals: track.goals,
      units: [...units]
        .filter((unit) => unit.track_id === track.id)
        .map((unit) => ({
          id: unit.id,
          title: unit.title,
          position: Number(unit.position),
          chest:
            unit.chest_xp === null || unit.chest_coins === null
              ? null
              : { xp: Number(unit.chest_xp), coins: Number(unit.chest_coins) },
          summary: unit.summary,
          animation: moduleAnimation(unit.animation),
        })),
      items: [...items]
        .filter((row) => row.track_id === track.id)
        .flatMap((row): OpenableTrackItem[] => {
          if (row.kind !== 'library') return [item(row)]
          const activities = libraries.get(`${row.track_id}:${row.id}`) ?? []
          // A etapa biblioteca sem atividade no ar (da faixa da trilha) não aparece.
          if (activities.length === 0) return []
          return [
            { ...item(row), ageBand: track.age_band, library: { libraryId: row.id, activities } },
          ]
        }),
    }))
  }

  /**
   * As atividades no ar de cada etapa biblioteca das trilhas pedidas, na ordem da biblioteca (a do
   * catálogo: criação e id). Na trilha com faixa, só as atividades da faixa da trilha.
   */
  private async libraryActivities(
    trackIds: readonly string[],
    viewer: BandTrackAudience,
    challenge: SQL,
  ): Promise<Map<string, { id: string; title: string; revisionId: string }[]>> {
    const byItem = new Map<string, { id: string; title: string; revisionId: string }[]>()
    if (trackIds.length === 0 || viewer !== 'kids') return byItem
    const ids = sql.join(
      [...new Set(trackIds)].map((id) => sql`${id}::uuid`),
      sql`, `,
    )
    const rows = await this.db.execute<LibraryActivityRow>(sql`
      select i.track_id, i.library_id, a.id, r.title, r.id as revision_id
      from members.editorial_track_items i
      join members.editorial_tracks t on t.id = i.track_id
      join members.activity_libraries l on l.id = i.library_id
      join members.activities a on a.library_id = l.id
      join members.activity_revisions r on r.id = a.current_revision_id
      left join members.activity_revision_withdrawals w on w.revision_id = r.id
      where i.track_id in (${ids}) and i.kind = 'library' and ${challenge} and ${LIBRARY_COMPOSITION}
        and ${activityOpenable(viewer)}
        and (t.age_band is null or r.content -> 'record' ->> 'ageBand' = t.age_band)
      order by i.track_id, i.position, a.created_at, a.id`)
    for (const row of rows) {
      const key = `${row.track_id}:${row.library_id}`
      const activities = byItem.get(key) ?? []
      activities.push({ id: row.id, title: row.title, revisionId: row.revision_id })
      byItem.set(key, activities)
    }
    return byItem
  }

  published(
    audience: BandTrackAudience,
    selection?: { band: AgeBand | null; trackId?: string },
  ): Promise<PublishedBandTrack[]> {
    const scope = sql`t.audience = ${audience}`
    if (!selection) return this.tracks(scope, audience)
    const { band, trackId } = selection
    // As livres e as de revisão continuam visíveis. A faixa seguinte só entra pelo vínculo
    // da oficial, com itens marcados como desafio, na leitura byIds.
    const visible = band
      ? sql`(t.age_band is null or t.age_band in (${sql.join(
          [...earlierAgeBands(band), band].map((b) => sql`${b}`),
          sql`, `,
        )}))`
      : sql`t.age_band is null`
    if (!trackId) return this.tracks(sql`${scope} and ${visible}`, audience)
    return this.tracks(
      sql`${scope} and ${visible} and (t.id=${trackId}::uuid or (t.age_band=${band} and t.next_track_id=${trackId}::uuid))`,
      audience,
      { target: trackId },
    )
  }

  byIds(
    ids: readonly string[],
    viewer: BandTrackAudience,
    challengeBand?: AgeBand,
  ): Promise<PublishedBandTrack[]> {
    if (ids.length === 0) return Promise.resolve([])
    const requested = sql`t.id in (${sql.join(
      ids.map((id) => sql`${id}::uuid`),
      sql`, `,
    )})`
    return challengeBand
      ? this.tracks(sql`${requested} and t.age_band=${challengeBand}`, viewer, {
          challengesOnly: true,
        })
      : this.tracks(requested, viewer)
  }

  async archivedJourney(
    audience: BandTrackAudience,
    trackId?: string,
  ): Promise<PublishedBandTrack[]> {
    // A cópia adulta mantém seu próprio id, matrícula, aulas e progresso. Só a posição vem do original.
    const rows = await this.db.execute<ItemRow & { name: string; area_slug: string | null }>(sql`
      select t.id as track_id, t.name, t.area_slug, 'course' as kind, c.id,
        c.origin, c.destination, c.audience::text as audience, c.learner, c.slug, c.title,
        c.subtitle, c.cover_image_url, c.trail_badge, c.presenter_name, c.age_band,
        false as challenge, null as library_id, null as revision_id
      from members.editorial_tracks t
      join members.editorial_track_items i on i.track_id=t.id and i.kind='course'
      join members.courses c on c.metadata ->> 'archivedJourneyTrackId' = t.id::text
        and case when t.audience='kids' then c.id=i.course_id
          else c.metadata -> 'contentMirror' ->> 'sourceCourseId'=i.course_id::text end
      where t.archived_at is not null and t.age_band is null and t.status='published'
        and t.audience=${audience} and c.audience::text=t.audience::text
        and c.status='archived' and c.modality='recorded' and c.learner='child'
        ${trackId ? sql`and t.id=${trackId}::uuid` : sql``}
      order by i.position`)
    const first = rows[0]
    if (!first) return []
    return [
      {
        id: first.track_id,
        name: first.name,
        areaSlug: first.area_slug,
        ageBand: null,
        nextTrackId: null,
        objective: 'Continue os cursos que ainda estão disponíveis para você.',
        goals: [],
        items: [...rows].filter((row) => row.track_id === first.track_id).map(item),
      },
    ]
  }

  async allAgesCourses(audience: BandTrackAudience): Promise<OpenableTrackItem[]> {
    const rows = await this.db.execute<ItemRow>(sql`
      select null as track_id, 'course' as kind, c.id, c.origin, c.destination,
        c.audience::text as audience, c.learner, c.slug, c.title, c.subtitle, c.cover_image_url,
        c.trail_badge, c.presenter_name, c.age_band, false as challenge, null as library_id, null as revision_id
        , c.metadata -> 'pedagogicalClassifications' as pedagogical_classifications
      from members.courses c
      where c.all_ages and ${courseOpenable(audience)}
      order by c.title, c.id`)
    return [...rows].map(item)
  }

  async completedCourses(
    userId: string,
    audience: BandTrackAudience,
    courseIds: readonly string[],
  ): Promise<Set<string>> {
    if (courseIds.length === 0) return new Set()
    const ids = sql.join(
      courseIds.map((id) => sql`${id}::uuid`),
      sql`, `,
    )
    const subject = audience === 'kids' ? 'learner_profile' : 'adult_account'
    const rows = await this.db.execute<{ id: string }>(sql`
      select x.source_id as id from members.xp_events x
      where x.user_id = ${userId}::uuid and x.audience = ${audience}
        and x.source_type = 'course_complete' and x.source_id in (${ids})
      union
      select c.id from members.courses c
      where c.id in (${ids}) and c.learner = 'parents'
        and exists (
          select 1 from members.lessons l join members.modules m on m.id = l.module_id
          where l.course_id = c.id and l.is_published and l.archived_at is null
            and m.archived_at is null)
        and not exists (
          select 1 from members.lessons l join members.modules m on m.id = l.module_id
          where l.course_id = c.id and l.is_published and l.archived_at is null
            and m.archived_at is null
            and not exists (
              select 1 from members.lesson_completions lc
              where lc.lesson_id = l.id and lc.user_id = ${userId}::uuid
                and lc.subject_kind = ${subject}))`)
    return new Set([...rows].map((row) => row.id))
  }

  async courseLessons(
    userId: string,
    audience: BandTrackAudience,
    courseIds: readonly string[],
  ): Promise<Map<string, { done: number; total: number }>> {
    if (courseIds.length === 0) return new Map()
    const ids = sql.join(
      courseIds.map((id) => sql`${id}::uuid`),
      sql`, `,
    )
    const subject = audience === 'kids' ? 'learner_profile' : 'adult_account'
    const rows = await this.db.execute<{ id: string; total: number; done: number }>(sql`
      select l.course_id as id, count(*)::int as total,
        count(lc.lesson_id)::int as done
      from members.lessons l
      join members.modules m on m.id = l.module_id
      left join members.lesson_completions lc
        on lc.lesson_id = l.id and lc.user_id = ${userId}::uuid and lc.subject_kind = ${subject}
      where l.course_id in (${ids}) and l.is_published and l.archived_at is null
        and m.archived_at is null
      group by l.course_id`)
    return new Map([...rows].map((row) => [row.id, { done: row.done, total: row.total }]))
  }

  async courseUnitChests(
    userId: string,
    audience: BandTrackAudience,
    courseIds: readonly string[],
  ): Promise<Map<string, { units: number; opened: number }>> {
    if (courseIds.length === 0) return new Map()
    const ids = sql.join(
      courseIds.map((id) => sql`${id}::uuid`),
      sql`, `,
    )
    // A unidade com baú: o módulo no ar com alguma aula no ar (a mesma régua do baú da unidade).
    const rows = await this.db.execute<{ id: string; units: number; opened: number }>(sql`
      select m.course_id as id, count(*)::int as units,
        count(x.source_id)::int as opened
      from members.modules m
      left join members.xp_events x on x.user_id = ${userId}::uuid and x.audience = ${audience}
        and x.source_type = 'unit_complete' and x.source_id = m.id
      where m.course_id in (${ids}) and m.archived_at is null
        and exists (select 1 from members.lessons l where l.module_id = m.id
          and l.is_published and l.archived_at is null)
      group by m.course_id`)
    return new Map(
      [...rows].map((row) => [row.id, { units: Number(row.units), opened: Number(row.opened) }]),
    )
  }

  async openedTrackChests(
    userId: string,
    audience: BandTrackAudience,
    trackIds: readonly string[],
  ): Promise<Set<string>> {
    if (trackIds.length === 0) return new Set()
    const rows = await this.db.execute<{ id: string }>(sql`
      select x.source_id::text as id from members.xp_events x
      where x.user_id = ${userId}::uuid and x.audience = ${audience}
        and x.source_type = 'track_chest'
        and x.source_id in (${sql.join(
          trackIds.map((id) => sql`${id}::uuid`),
          sql`, `,
        )})`)
    return new Set([...rows].map((row) => row.id.toLowerCase()))
  }

  async completedActivities(
    profileId: string,
    activityIds: readonly string[],
  ): Promise<Set<string>> {
    if (activityIds.length === 0) return new Set()
    const rows = await this.db
      .selectDistinct({ id: activityAttempts.activityId })
      .from(activityAttempts)
      .where(
        and(
          eq(activityAttempts.profileId, profileId),
          inArray(activityAttempts.activityId, [...activityIds]),
          isNotNull(activityAttempts.completedAt),
        ),
      )
    return new Set(rows.map((row) => row.id))
  }
}
