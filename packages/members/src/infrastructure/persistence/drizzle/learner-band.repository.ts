import { asc, inArray, lt, sql } from 'drizzle-orm'
import type { LearnerBandSnapshot } from '../../../domain/learner-band/learner-band-snapshot'
import type { LearnerBandSnapshotRepository } from '../../../domain/ports/learner-band-snapshot-repository.port'
import type { Database } from './db'
import { learnerBandSnapshots as t } from './learner-band.schema'

type Row = typeof t.$inferSelect

function snapshotOf(row: Row): LearnerBandSnapshot {
  return {
    profileId: row.profileId,
    band: row.band,
    source: row.source,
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
  }
}

/** Trilhas por faixa (T4): os retratos da faixa em `members.learner_band_snapshots`. */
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

  async save(snapshots: readonly LearnerBandSnapshot[]): Promise<void> {
    if (snapshots.length === 0) return
    await this.db
      .insert(t)
      .values(
        snapshots.map((snapshot) => ({
          profileId: snapshot.profileId,
          band: snapshot.band,
          source: snapshot.source,
          classFloorBand: snapshot.classFloorBand,
          activeInstitutionId: snapshot.activeClass?.institutionId ?? null,
          activeClassId: snapshot.activeClass?.classId ?? null,
          activeClassBand: snapshot.activeClass?.ageBand ?? null,
          activeClassEndsOn: snapshot.activeClass?.endsOn ?? null,
          celebratedBand: snapshot.celebratedBand,
          computedOn: snapshot.computedOn,
        })),
      )
      .onConflictDoUpdate({
        target: t.profileId,
        set: {
          band: sql`excluded.band`,
          source: sql`excluded.source`,
          classFloorBand: sql`excluded.class_floor_band`,
          activeInstitutionId: sql`excluded.active_institution_id`,
          activeClassId: sql`excluded.active_class_id`,
          activeClassBand: sql`excluded.active_class_band`,
          activeClassEndsOn: sql`excluded.active_class_ends_on`,
          // Quem celebra é o presente de faixa nova (G2): aqui só preenche o que falta.
          celebratedBand: sql`coalesce(${t.celebratedBand}, excluded.celebrated_band)`,
          computedOn: sql`excluded.computed_on`,
          updatedAt: sql`now()`,
        },
      })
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
}
