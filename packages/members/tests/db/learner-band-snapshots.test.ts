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
    ageBand: 'explorador',
    classFloorBand: null,
    activeClass: null,
    celebratedBand: 'explorador',
    computedOn: '2026-06-09',
    computedAt: '2026-06-09T15:00:00.000Z',
    ...extra,
  })
  const canonico = async (profileId: string, deletedAt: string | null = null) =>
    connection.db.execute(sql`insert into members.canonical_learner_profiles
      (profile_id, creator_account_snapshot_id, created_at, deleted_at)
      values (${profileId}::uuid, ${randomUUID()}::uuid, '2026-01-01T00:00:00Z', ${deletedAt}::timestamptz)`)

  test('grava, a leitura velha perde, a celebrada fica e a varredura pega os de antes de hoje', async () => {
    const ana = randomUUID()
    const bia = randomUUID()
    await repository.save(
      [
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
          computedAt: '2026-06-10T15:00:00.000Z',
        }),
      ],
      { insert: true },
    )
    expect(await repository.staleProfileIds('2026-06-10', 10)).toEqual([ana])
    const nova = retrato(ana, {
      band: 'construtor',
      source: 'class-floor',
      classFloorBand: 'construtor',
      celebratedBand: 'construtor',
      computedOn: '2026-06-10',
      computedAt: '2026-06-10T15:00:00.000Z',
    })
    await repository.save([nova], { insert: false })
    // Uma leitura feita antes (gravada depois) não desfaz a mais nova.
    await repository.save([retrato(ana, { computedAt: '2026-06-10T14:00:00.000Z' })], {
      insert: true,
    })
    expect(await repository.find([ana])).toEqual([{ ...nova, celebratedBand: 'explorador' }])
    expect((await repository.find([bia]))[0]?.activeClass?.endsOn).toBe('2026-12-15')
    expect(await repository.staleProfileIds('2026-06-10', 10)).toEqual([])
  })

  test('só atualização não cria; perfil apagado ou cercado não ganha retrato; a carga inicial', async () => {
    const viva = randomUUID()
    const apagada = randomUUID()
    const cercada = randomUUID()
    await repository.save([retrato(viva)], { insert: false })
    expect(await repository.find([viva])).toEqual([])
    await canonico(viva)
    await canonico(apagada, '2026-05-01T00:00:00Z')
    await canonico(cercada)
    await connection.db.execute(sql`insert into members.learner_profile_erasure_fences
      (profile_id, operation_id, fenced_at) values (${cercada}::uuid, ${randomUUID()}::uuid, now())`)
    const faltam = await repository.missingProfileIds(100)
    expect(faltam).toContain(viva)
    expect(faltam).not.toContain(apagada)
    expect(faltam).not.toContain(cercada)
    await repository.save([retrato(viva), retrato(apagada), retrato(cercada)], { insert: true })
    expect((await repository.find([viva, apagada, cercada])).map((row) => row.profileId)).toEqual([
      viva,
    ])
    expect(await repository.missingProfileIds(100)).not.toContain(viva)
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
      // Proteção do menor (0304): a faixa da idade fora das faixas, ou diferente com origem `age`.
      sql`insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on) values (${id()}, null, 'none', 'bebe', '2026-06-10')`,
      sql`insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on) values (${id()}, 'construtor', 'age', 'faisca', '2026-06-10')`,
    ])
      expect(await recusa(statement)).toBe('23514')
    // A origem `age` sem a faixa da idade passa (o members de antes da coluna, na troca ou na volta
    // de versão): nula é o lado fechado.
    expect(
      await recusa(
        sql`insert into members.learner_band_snapshots (profile_id, band, source, computed_on) values (${id()}, 'construtor', 'age', '2026-06-10')`,
      ),
    ).toBeNull()
  })

  test('a faixa da idade vai e volta com a turma (proteção do menor, 0304)', async () => {
    const lia = randomUUID()
    const turma = {
      institutionId: randomUUID(),
      classId: randomUUID(),
      ageBand: 'explorador' as const,
      endsOn: '2026-12-15',
    }
    await repository.save(
      [
        retrato(lia, {
          band: 'explorador',
          source: 'class',
          ageBand: 'faisca',
          activeClass: turma,
        }),
      ],
      { insert: true },
    )
    expect((await repository.find([lia]))[0]?.ageBand).toBe('faisca')
    // A varredura relê sem a data de nascimento (o Auth não sabe mais): a idade fica nula.
    await repository.save(
      [
        retrato(lia, {
          band: 'explorador',
          source: 'class',
          ageBand: null,
          activeClass: turma,
          computedOn: '2026-06-11',
          computedAt: '2026-06-11T15:00:00.000Z',
        }),
      ],
      { insert: false },
    )
    expect((await repository.find([lia]))[0]?.ageBand).toBeNull()
  })
})

/**
 * Proteção do menor (07/12/2026): a migration 0304 sobre os retratos e as ferramentas guardadas de
 * antes dela. O retrato com origem `age` ganha a faixa da idade (ela é a própria faixa); os outros
 * ficam sem. Sai o que foi guardado acima da faixa da idade, e tudo de quem não a tem.
 */
describe.skipIf(!accessRightsDatabaseUrl)('a migration 0304 (a faixa da idade)', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const pelaIdade = randomUUID()
  const daFaisca = randomUUID()
  const naTurma = randomUUID()
  const semRetrato = randomUUID()

  beforeAll(async () => {
    database = await openAccessRightsDatabase(undefined, {
      beforeTag: '0304_learner_age_band',
      run: async (db) => {
        await db.sql.unsafe(
          `insert into members.learner_band_snapshots (profile_id, band, source, computed_on)
           values ($1, 'construtor', 'age', '2026-12-06'), ($2, 'faisca', 'age', '2026-12-06')`,
          [pelaIdade, daFaisca],
        )
        await db.sql.unsafe(
          `insert into members.learner_band_snapshots (profile_id, band, source, active_institution_id,
             active_class_id, active_class_band, active_class_ends_on, computed_on)
           values ($1, 'construtor', 'class', $2, $3, 'construtor', '2027-12-15', '2026-12-06')`,
          [naTurma, randomUUID(), randomUUID()],
        )
        await db.sql.unsafe(
          `insert into members.learner_retained_capabilities (profile_id, capability, band) values
             ($1, 'ai', 'construtor'), ($1, 'bridge', 'inventor'),
             ($2, 'studio', 'faisca'),
             ($3, 'ai', 'construtor'), ($3, 'studio', 'construtor'),
             ($4, 'studio', 'faisca')`,
          [pelaIdade, daFaisca, naTurma, semRetrato],
        )
      },
    })
  }, 180_000)

  afterAll(async () => {
    await database?.close()
  })

  test('preenche a idade do retrato pela idade e limpa o que veio só da turma', async () => {
    const sql = database.connection.sql
    const retratos = await sql<{ profile_id: string; age_band: string | null }[]>`
      select profile_id, age_band from members.learner_band_snapshots
      where profile_id in ${sql([pelaIdade, daFaisca, naTurma])} order by profile_id`
    expect(Object.fromEntries(retratos.map((row) => [row.profile_id, row.age_band]))).toEqual({
      [pelaIdade]: 'construtor',
      [daFaisca]: 'faisca',
      [naTurma]: null,
    })
    const guardadas = await sql<{ profile_id: string; capability: string }[]>`
      select profile_id, capability from members.learner_retained_capabilities
      where profile_id in ${sql([pelaIdade, daFaisca, naTurma, semRetrato])}
      order by profile_id, capability`
    const nome = new Map<string, string>([
      [pelaIdade, 'pelaIdade'],
      [daFaisca, 'daFaisca'],
      [naTurma, 'naTurma'],
      [semRetrato, 'semRetrato'],
    ])
    // Fica o que a idade dá; sai o guardado acima da idade (o `bridge` do Inventor) e tudo de quem
    // não tem a idade no retrato (na turma ou sem retrato).
    expect(guardadas.map((row) => `${nome.get(row.profile_id)}:${row.capability}`).sort()).toEqual([
      'daFaisca:studio',
      'pelaIdade:ai',
    ])
  })
})
