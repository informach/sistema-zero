import { and, asc, inArray, isNull, lt, type SQL, sql } from 'drizzle-orm'
import type { LearnerBandSnapshot } from '../../../domain/learner-band/learner-band-snapshot'
import type { LearnerBandSnapshotRepository } from '../../../domain/ports/learner-band-snapshot-repository.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { learnerProfileErasureFences } from './creation-subject-erasure.schema'
import type { Database } from './db'
import { learnerBandSnapshots as t } from './learner-band.schema'

type Row = typeof t.$inferSelect

function snapshotOf(row: Row): LearnerBandSnapshot {
  return {
    profileId: row.profileId,
    band: row.band,
    source: row.source,
    ageBand: row.ageBand,
    classFloorBand: row.classFloorBand,
    activeClass:
      row.activeClassId && row.activeInstitutionId && row.activeClassBand && row.activeClassEndsOn
        ? {
            institutionId: row.activeInstitutionId,
            classId: row.activeClassId,
            ageBand: row.activeClassBand,
            endsOn: row.activeClassEndsOn,
          }
        : null,
    celebratedBand: row.celebratedBand,
    computedOn: row.computedOn,
    computedAt: row.updatedAt.toISOString(),
  }
}

/** Uma linha de `values (...)`, com o tipo de cada coluna. */
function valuesRow(snapshot: LearnerBandSnapshot): SQL {
  const active = snapshot.activeClass
  return sql`(${snapshot.profileId}::uuid, ${snapshot.band}::text, ${snapshot.source}::text,
    ${snapshot.ageBand}::text, ${snapshot.classFloorBand}::text, ${active?.institutionId ?? null}::uuid,
    ${active?.classId ?? null}::uuid, ${active?.ageBand ?? null}::text,
    ${active?.endsOn ?? null}::date, ${snapshot.celebratedBand}::text,
    ${snapshot.computedOn}::date, ${snapshot.computedAt}::timestamptz)`
}

const COLUMNS = sql.raw(
  'profile_id, band, source, age_band, class_floor_band, active_institution_id, active_class_id, active_class_band, active_class_ends_on, celebrated_band, computed_on, updated_at',
)

/**
 * Trilhas por faixa (T4): os retratos da faixa em `members.learner_band_snapshots`. `updated_at` é
 * o instante em que as fontes responderam (não o da gravação): a gravação de uma leitura mais velha
 * perde para a mais nova.
 */
export class DrizzleLearnerBandSnapshotRepository implements LearnerBandSnapshotRepository {
  constructor(private readonly db: Database) {}

  async find(profileIds: readonly string[]): Promise<LearnerBandSnapshot[]> {
    if (profileIds.length === 0) return []
    const rows = await this.db
      .select()
      .from(t)
      .where(inArray(t.profileId, [...profileIds]))
    return rows.map(snapshotOf)
  }

  async save(snapshots: readonly LearnerBandSnapshot[], options: { insert: boolean }) {
    if (snapshots.length === 0) return
    const values = sql.join(snapshots.map(valuesRow), sql`, `)
    if (!options.insert) {
      // A varredura só relê o que existe: o retrato apagado com a criança não volta.
      await this.db.execute(sql`
        update members.learner_band_snapshots as s set
          band = v.band, source = v.source, age_band = v.age_band,
          class_floor_band = v.class_floor_band,
          active_institution_id = v.active_institution_id, active_class_id = v.active_class_id,
          active_class_band = v.active_class_band, active_class_ends_on = v.active_class_ends_on,
          celebrated_band = coalesce(s.celebrated_band, v.celebrated_band),
          computed_on = v.computed_on, updated_at = v.updated_at
        from (values ${values}) as v(${COLUMNS})
        where s.profile_id = v.profile_id and s.updated_at <= v.updated_at`)
      return
    }
    // Nunca cria o retrato de perfil apagado ou cercado para apagar (a remoção pode ter rodado
    // enquanto as fontes respondiam).
    await this.db.execute(sql`
      insert into members.learner_band_snapshots (${COLUMNS})
      select v.* from (values ${values}) as v(${COLUMNS})
      where not exists (
          select 1 from members.learner_profile_erasure_fences f where f.profile_id = v.profile_id)
        and not exists (
          select 1 from members.canonical_learner_profiles c
          where c.profile_id = v.profile_id and c.deleted_at is not null)
      on conflict (profile_id) do update set
        band = excluded.band, source = excluded.source, age_band = excluded.age_band,
        class_floor_band = excluded.class_floor_band,
        active_institution_id = excluded.active_institution_id,
        active_class_id = excluded.active_class_id, active_class_band = excluded.active_class_band,
        active_class_ends_on = excluded.active_class_ends_on,
        celebrated_band = coalesce(members.learner_band_snapshots.celebrated_band, excluded.celebrated_band),
        computed_on = excluded.computed_on, updated_at = excluded.updated_at
      where members.learner_band_snapshots.updated_at <= excluded.updated_at`)
  }

  async staleProfileIds(today: string, limit: number): Promise<string[]> {
    const rows = await this.db
      .select({ profileId: t.profileId })
      .from(t)
      .where(lt(t.computedOn, today))
      .orderBy(asc(t.computedOn), asc(t.profileId))
      .limit(limit)
    return rows.map((row) => row.profileId)
  }

  async missingProfileIds(limit: number): Promise<string[]> {
    const c = canonicalLearnerProfiles
    const rows = await this.db
      .select({ profileId: c.profileId })
      .from(c)
      .where(
        and(
          isNull(c.deletedAt),
          sql`not exists (select 1 from ${t} where ${t.profileId} = ${c.profileId})`,
          sql`not exists (select 1 from ${learnerProfileErasureFences} where ${learnerProfileErasureFences.profileId} = ${c.profileId})`,
        ),
      )
      .orderBy(asc(c.createdAt), asc(c.profileId))
      .limit(limit)
    return rows.map((row) => row.profileId)
  }
}
