import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import type { LearnerBandSnapshot } from '../../src/domain/learner-band/learner-band-snapshot'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearnerBandSnapshotRepository } from '../../src/infrastructure/persistence/drizzle/learner-band.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (T4): o retrato da faixa no Postgres, num banco novo com as migrations reais
 * (a 0291). Opt-in pela mesma variável das provas de direitos (`ACCESS_RIGHTS_TEST_DATABASE_URL`).
 */
describe.skipIf(!accessRightsDatabaseUrl)('o retrato da faixa no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let connection: DbConnection
  let repository: DrizzleLearnerBandSnapshotRepository

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repository = new DrizzleLearnerBandSnapshotRepository(connection.db)
  }, 120_000)

  afterAll(async () => {
    await database?.close()
  })

  const retrato = (
    profileId: string,
    extra: Partial<LearnerBandSnapshot> = {},
  ): LearnerBandSnapshot => ({
    profileId,
    band: 'explorador',
    source: 'age',
    classFloorBand: null,
    activeClass: null,
    celebratedBand: 'explorador',
    computedOn: '2026-06-09',
    ...extra,
  })

  test('grava, troca e nunca troca a faixa celebrada; a varredura pega os de antes de hoje', async () => {
    const ana = randomUUID()
    const bia = randomUUID()
    await repository.save([
      retrato(ana),
      retrato(bia, {
        band: 'faisca',
        source: 'class',
        activeClass: {
          institutionId: randomUUID(),
          classId: randomUUID(),
          ageBand: 'faisca',
          endsOn: '2026-12-15',
        },
        celebratedBand: 'faisca',
        computedOn: '2026-06-10',
      }),
    ])
    expect(await repository.staleProfileIds('2026-06-10', 10)).toEqual([ana])
    await repository.save([
      retrato(ana, {
        band: 'construtor',
        source: 'class-floor',
        classFloorBand: 'construtor',
        celebratedBand: 'construtor',
        computedOn: '2026-06-10',
      }),
    ])
    const [lida] = await repository.find([ana])
    expect(lida).toEqual(
      retrato(ana, {
        band: 'construtor',
        source: 'class-floor',
        classFloorBand: 'construtor',
        celebratedBand: 'explorador',
        computedOn: '2026-06-10',
      }),
    )
    expect((await repository.find([bia]))[0]?.activeClass?.endsOn).toBe('2026-12-15')
    expect(await repository.staleProfileIds('2026-06-10', 10)).toEqual([])
  })

  test('as travas do banco recusam o retrato incoerente', async () => {
    const recusa = async (statement: ReturnType<typeof sql>) => {
      try {
        await connection.db.execute(statement)
        return null
      } catch (error) {
        return (
          (error as { code?: string; cause?: { code?: string } }).cause?.code ??
          (error as { code?: string }).code
        )
      }
    }
    const id = () => randomUUID()
    for (const statement of [
      // Faixa sem origem coerente.
      sql`insert into members.learner_band_snapshots (profile_id, band, source, computed_on) values (${id()}, null, 'age', '2026-06-10')`,
      sql`insert into members.learner_band_snapshots (profile_id, band, source, computed_on) values (${id()}, 'faisca', 'none', '2026-06-10')`,
      // A turma de adulto não existe.
      sql`insert into members.learner_band_snapshots (profile_id, band, source, class_floor_band, computed_on) values (${id()}, 'realizador', 'class-floor', 'realizador', '2026-06-10')`,
      // A origem da turma sem a turma.
      sql`insert into members.learner_band_snapshots (profile_id, band, source, computed_on) values (${id()}, 'faisca', 'class', '2026-06-10')`,
      // A turma pela metade.
      sql`insert into members.learner_band_snapshots (profile_id, band, source, active_class_id, computed_on) values (${id()}, 'faisca', 'age', ${id()}, '2026-06-10')`,
    ])
      expect(await recusa(statement)).toBe('23514')
  })
})
