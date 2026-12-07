import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AGE_BAND_DEFAULT_CAPABILITIES } from '@sistemazero/core/age-bands'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleToolAccessRepository,
  learnerToolCapabilitiesOn,
} from '../../src/infrastructure/persistence/drizzle/tool-access.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (T8): a migração 0294 (política das faixas e ferramentas que a criança guarda),
 * o repositório e a leitura dentro da transação usada pelas missões. Opt-in por
 * `ACCESS_RIGHTS_TEST_DATABASE_URL`.
 */
describe.skipIf(!accessRightsDatabaseUrl)('as ferramentas por faixa no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let connection: DbConnection
  let tools: DrizzleToolAccessRepository
  const sql = () => connection.sql
  /** Recusa do banco sem `expect(...).rejects`, que no Bun 1.3.11 trava sobre o postgres-js. */
  const failure = (query: PromiseLike<unknown>) =>
    Promise.resolve(query).then(
      () => null,
      (error: unknown) => (error instanceof Error ? error.message : String(error)),
    )

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    tools = new DrizzleToolAccessRepository(connection.db)
  }, 180_000)

  afterAll(async () => {
    await database?.close()
  })

  const snapshot = (profileId: string, band: string) =>
    sql()`insert into members.learner_band_snapshots (profile_id, band, source, computed_on)
          values (${profileId}, ${band}, 'age', current_date)`

  test('a política: grava, troca e o banco recusa faixa ou ferramenta desconhecida', async () => {
    expect((await tools.policy()).size).toBe(0)
    await tools.save('faisca', ['studio', 'pinta'], randomUUID())
    await tools.save('faisca', ['studio', 'pinta', 'pensa'], randomUUID())
    expect(await tools.policy()).toEqual(new Map([['faisca', ['studio', 'pinta', 'pensa']]]))
    expect(
      await failure(sql()`insert into members.age_band_tool_policy (band, capabilities, updated_by)
            values ('faisca', '["voar"]'::jsonb, ${randomUUID()})
            on conflict (band) do update set capabilities = excluded.capabilities`),
    ).toContain('age_band_tool_policy_capabilities_check')
    expect(
      await failure(sql()`insert into members.age_band_tool_policy (band, capabilities, updated_by)
            values ('bebe', '[]'::jsonb, ${randomUUID()})`),
    ).toContain('age_band_tool_policy_band_check')
    await sql()`delete from members.age_band_tool_policy`
  })

  test('o que a criança guarda: idempotente, e nada entra depois da exclusão do perfil', async () => {
    const crianca = randomUUID()
    await tools.retain(crianca, 'construtor', ['pensa', 'ai'])
    await tools.retain(crianca, 'inventor', ['ai', 'bridge'])
    expect((await tools.retained(crianca)).sort()).toEqual(['ai', 'bridge', 'pensa'])
    const [ai] = await sql()`select band from members.learner_retained_capabilities
      where profile_id = ${crianca} and capability = 'ai'`
    expect(ai?.band).toBe('construtor')

    const apagada = randomUUID()
    await sql()`insert into members.learner_profile_erasure_fences (profile_id, operation_id, fenced_at)
      values (${apagada}, ${randomUUID()}, now())`
    await tools.retain(apagada, 'construtor', ['pensa'])
    expect(await tools.retained(apagada)).toEqual([])
  })

  test('a leitura na transação: faixa do retrato, política, guardadas e a Jornada antiga', async () => {
    const crianca = randomUUID()
    await snapshot(crianca, 'explorador')
    await tools.retain(crianca, 'construtor', ['molda-intermediate'])
    await sql()`insert into members.kids_journey_earned
      (user_id, account_id, level, capabilities, policy_version, updated_at)
      values (${crianca}, ${randomUUID()}, 'coder', '["studio","bridge"]'::jsonb, 1, now())`
    const leitura = () =>
      connection.db.transaction((tx) =>
        learnerToolCapabilitiesOn(
          tx,
          { kind: 'learner_profile', profileId: crianca, creatorAccountSnapshotId: randomUUID() },
          false,
        ),
      )
    expect([...(await leitura())].sort()).toEqual(
      [
        ...new Set([
          ...AGE_BAND_DEFAULT_CAPABILITIES.explorador,
          'molda-intermediate',
          'studio',
          'bridge',
        ]),
      ].sort(),
    )

    // A política editada da faixa vale no lugar do padrão.
    await tools.save('explorador', ['studio'], randomUUID())
    expect([...(await leitura())].sort()).toEqual(['bridge', 'molda-intermediate', 'studio'])

    // Sem retrato, a primeira faixa; o adulto e a equipe, o Realizador.
    const nova = randomUUID()
    expect(
      [
        ...(await connection.db.transaction((tx) =>
          learnerToolCapabilitiesOn(
            tx,
            { kind: 'learner_profile', profileId: nova, creatorAccountSnapshotId: randomUUID() },
            false,
          ),
        )),
      ].sort(),
    ).toEqual([...AGE_BAND_DEFAULT_CAPABILITIES.faisca].sort())
    expect(
      [
        ...(await connection.db.transaction((tx) =>
          learnerToolCapabilitiesOn(
            tx,
            { kind: 'learner_profile', profileId: nova, creatorAccountSnapshotId: randomUUID() },
            true,
          ),
        )),
      ].sort(),
    ).toEqual([...AGE_BAND_DEFAULT_CAPABILITIES.realizador].sort())
    await sql()`delete from members.age_band_tool_policy`
  })
})
