import type { AgeBand } from '@sistemazero/core/age-bands'
import type { BandTrackAudience, BandTrackItemKind } from '@sistemazero/core/band-tracks'
import { and, eq, inArray, isNotNull, type SQL, sql } from 'drizzle-orm'
import type {
  LearnerTrackReader,
  OpenableTrackItem,
  PublishedBandTrack,
} from '../../../domain/band-tracks/band-tracks'
import { ACTIVITY_REVISION_ACTIVE } from './activity-catalogue.reader'
import type { Database } from './db'
import { activityAttempts, xpEvents } from './schema'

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

interface ItemRow {
  track_id: string
  kind: BandTrackItemKind
  id: string
  slug: string | null
  title: string
  cover_image_url: string | null
  age_band: AgeBand | null
  challenge: boolean
}

function item(row: ItemRow): OpenableTrackItem {
  return {
    kind: row.kind,
    id: row.id,
    slug: row.slug,
    title: row.title,
    coverImageUrl: row.cover_image_url,
    ageBand: row.age_band,
    challenge: row.challenge,
  }
}

/** Trilhas por faixa (T6b): a leitura de quem aprende. Só `select`. */
export class DrizzleLearnerTrackReader implements LearnerTrackReader {
  constructor(private readonly db: Database) {}

  private async tracks(where: SQL, viewer: BandTrackAudience): Promise<PublishedBandTrack[]> {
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
    const ids = sql.join(
      [...tracks].map((track) => sql`${track.id}::uuid`),
      sql`, `,
    )
    const items = await this.db.execute<ItemRow>(sql`
      select i.track_id, i.kind, coalesce(i.course_id, i.activity_id) as id,
        c.slug, coalesce(c.title, r.title, '') as title, c.cover_image_url,
        coalesce(c.age_band, r.content -> 'record' ->> 'ageBand') as age_band, i.challenge
      from members.editorial_track_items i
      left join members.courses c on c.id = i.course_id
      left join members.activities a on a.id = i.activity_id
      left join members.activity_libraries l on l.id = a.library_id
      left join members.activity_revisions r on r.id = a.current_revision_id
      left join members.activity_revision_withdrawals w on w.revision_id = r.id
      where i.track_id in (${ids})
        and ((i.kind = 'course' and ${courseOpenable(viewer)})
          or (i.kind = 'activity' and ${activityOpenable(viewer)}))
      order by i.track_id, i.position`)
    return [...tracks].map((track) => ({
      id: track.id,
      name: track.name,
      objective: track.objective,
      areaSlug: track.area_slug,
      ageBand: track.age_band,
      nextTrackId: track.next_track_id,
      goals: track.goals,
      items: [...items].filter((row) => row.track_id === track.id).map(item),
    }))
  }

  published(audience: BandTrackAudience): Promise<PublishedBandTrack[]> {
    return this.tracks(sql`t.audience = ${audience}`, audience)
  }

  byIds(ids: readonly string[], viewer: BandTrackAudience): Promise<PublishedBandTrack[]> {
    if (ids.length === 0) return Promise.resolve([])
    return this.tracks(
      sql`t.id in (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})`,
      viewer,
    )
  }

  async allAgesCourses(audience: BandTrackAudience): Promise<OpenableTrackItem[]> {
    const rows = await this.db.execute<ItemRow>(sql`
      select null as track_id, 'course' as kind, c.id, c.slug, c.title, c.cover_image_url,
        c.age_band, false as challenge
      from members.courses c
      where c.all_ages and ${courseOpenable(audience)}
      order by c.title, c.id`)
    return [...rows].map(item)
  }

  async completedCourses(userId: string, courseIds: readonly string[]): Promise<Set<string>> {
    if (courseIds.length === 0) return new Set()
    const rows = await this.db
      .selectDistinct({ id: xpEvents.sourceId })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.userId, userId),
          eq(xpEvents.sourceType, 'course_complete'),
          inArray(xpEvents.sourceId, [...courseIds]),
        ),
      )
    return new Set(rows.flatMap((row) => (row.id ? [row.id] : [])))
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
