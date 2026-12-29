import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AGE_BAND_DEFAULT_CAPABILITIES } from '@sistemazero/core/age-bands'
import { CREATOR_CAPABILITIES } from '@sistemazero/core/creator-tools'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleToolAccessRepository,
  learnerToolCapabilitiesOn,
} from '../../src/infrastructure/persistence/drizzle/tool-access.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (T8): as migrações 0294 (política das faixas e ferramentas que a criança guarda)
 * e 0295 (a Jornada antiga congelada), o repositório e a leitura dentro da transação usada pelas
 * missões. Opt-in por `ACCESS_RIGHTS_TEST_DATABASE_URL`.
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

  // Antes da 0295: uma criança com a Jornada, outra com a Jornada e o perfil apagado.
  const veterana = randomUUID()
  const apagadaComJornada = randomUUID()
  // Antes da 0300: duas crianças com o Zappy e o Pensa congelados da Jornada (6 e 9 anos depois).
  const seisAnosComZappy = randomUUID()
  const noveAnosComZappy = randomUUID()

  beforeAll(async () => {
    database = await openAccessRightsDatabase(undefined, {
      beforeTag: '0300_legacy_journey_tools',
      run: async (db) => {
        for (const id of [veterana, apagadaComJornada])
          await db.sql.unsafe(
            `insert into members.kids_journey_earned
               (user_id, account_id, level, capabilities, policy_version, updated_at)
             values ($1, $2, 'coder', '["studio","bridge"]'::jsonb, 1, now())`,
            [id, randomUUID()],
          )
        await db.sql.unsafe(
          `insert into members.canonical_learner_profiles (profile_id, creator_account_snapshot_id, created_at, deleted_at)
           values ($1, $2, now(), now())`,
          [apagadaComJornada, randomUUID()],
        )
        for (const id of [seisAnosComZappy, noveAnosComZappy])
          await db.sql.unsafe(
            `insert into members.kids_journey_earned
               (user_id, account_id, level, capabilities, policy_version, updated_at)
             values ($1, $2, 'coder', '["studio","bridge","ai","pensa"]'::jsonb, 1, now())`,
            [id, randomUUID()],
          )
      },
    })
    connection = database.connection
    tools = new DrizzleToolAccessRepository(connection.db)
  }, 180_000)

  afterAll(async () => {
    await database?.close()
  })

  const snapshot = (profileId: string, band: string) =>
    sql()`insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on)
          values (${profileId}, ${band}, 'age', ${band}, current_date)`

  test('edições concorrentes aceitam uma revisão e registram somente mudanças confirmadas', async () => {
    const band = 'visionario' as const
    const actor = randomUUID()
    try {
      const initial = await tools.save(band, ['studio'], actor, null)
      const results = await Promise.allSettled([
        tools.save(band, ['studio', 'pinta'], actor, initial.revision),
        tools.save(band, ['studio', 'molda'], actor, initial.revision),
      ])
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      const rejected = results.find((result) => result.status === 'rejected')
      expect(rejected?.status === 'rejected' && rejected.reason.code).toBe(
        'BAND_AUTHORING_CONFLICT',
      )
      const history = await tools.history(band)
      expect(history).toHaveLength(2)
      expect(history.every((entry) => entry.actorId === actor)).toBe(true)
      expect((await tools.entries()).find((entry) => entry.band === band)?.revision).toBe(
        history[0]?.revision,
      )
    } finally {
      await sql()`delete from members.age_band_tool_policy_history where band = ${band}`
      await sql()`delete from members.age_band_tool_policy where band = ${band}`
    }
  })

  test('a política: grava, troca e o banco recusa faixa ou ferramenta desconhecida', async () => {
    expect((await tools.policy()).size).toBe(0)
    const initial = await tools.save('faisca', ['studio', 'pinta'], randomUUID(), null)
    await tools.save('faisca', ['studio', 'pinta', 'pensa'], randomUUID(), initial.revision)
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
    expect((await tools.retained(crianca, 'inventor')).sort()).toEqual(['ai', 'bridge', 'pensa'])
    // A leitura só considera o guardado até a faixa da idade de agora; sem ela, nada.
    expect((await tools.retained(crianca, 'construtor')).sort()).toEqual(['ai', 'pensa'])
    expect(await tools.retained(crianca, 'faisca')).toEqual([])
    expect(await tools.retained(crianca, null)).toEqual([])
    const [ai] = await sql()`select band from members.learner_retained_capabilities
      where profile_id = ${crianca} and capability = 'ai'`
    expect(ai?.band).toBe('construtor')

    const apagada = randomUUID()
    await sql()`insert into members.learner_profile_erasure_fences (profile_id, operation_id, fenced_at)
      values (${apagada}, ${randomUUID()}, now())`
    await tools.retain(apagada, 'construtor', ['pensa'])
    expect(await tools.retained(apagada, 'realizador')).toEqual([])

    // O perfil canônico apagado também não recebe nada.
    const removida = randomUUID()
    await sql()`insert into members.canonical_learner_profiles (profile_id, creator_account_snapshot_id, created_at, deleted_at)
      values (${removida}, ${randomUUID()}, now(), now())`
    await tools.retain(removida, 'construtor', ['pensa'])
    expect(await tools.retained(removida, 'realizador')).toEqual([])
  })

  test('a Jornada antiga: congelada na migração; a reprojeção depois não libera mais nada', async () => {
    expect((await tools.legacyJourney(veterana)).sort()).toEqual(['bridge', 'studio'])
    expect(await tools.legacyJourney(apagadaComJornada)).toEqual([])
    // Um caminho antigo (Maestria, publicação da política) reprojeta a Jornada depois da migração.
    await sql()`update members.kids_journey_earned
      set capabilities = '["studio","bridge","ai","pensa"]'::jsonb where user_id = ${veterana}`
    expect((await tools.legacyJourney(veterana)).sort()).toEqual(['bridge', 'studio'])
    // A criança admitida depois da migração não tem Jornada congelada.
    const nova = randomUUID()
    await sql()`insert into members.kids_journey_earned
      (user_id, account_id, level, capabilities, policy_version, updated_at)
      values (${nova}, ${randomUUID()}, 'coder', '["studio","ai"]'::jsonb, 1, now())`
    expect(await tools.legacyJourney(nova)).toEqual([])
  })

  test('a leitura na transação: faixa do retrato, política, guardadas e a Jornada antiga', async () => {
    const crianca = veterana
    await snapshot(crianca, 'explorador')
    // Guardado pela faixa da idade (a Explorador), quando a política dela tinha o Molda intermediário.
    await tools.retain(crianca, 'explorador', ['molda-intermediate'])
    const leitura = () =>
      connection.db.transaction((tx) =>
        learnerToolCapabilitiesOn(
          tx,
          { kind: 'learner_profile', profileId: crianca, creatorAccountSnapshotId: randomUUID() },
          false,
        ),
      )
    expect<string[]>([...(await leitura())].sort()).toEqual(
      [
        ...new Set<string>([
          ...AGE_BAND_DEFAULT_CAPABILITIES.explorador,
          'molda-intermediate',
          'studio',
          'bridge',
        ]),
      ].sort(),
    )

    // A política editada da faixa vale no lugar do padrão.
    await tools.save(
      'explorador',
      ['studio'],
      randomUUID(),
      (await tools.entries()).find((entry) => entry.band === 'explorador')?.revision ?? null,
    )
    expect([...(await leitura())].sort()).toEqual(['bridge', 'molda-intermediate', 'studio'])

    // Sem retrato, a primeira faixa; a equipe, tudo (mesmo com o Realizador editado).
    await tools.save(
      'realizador',
      ['studio'],
      randomUUID(),
      (await tools.entries()).find((entry) => entry.band === 'realizador')?.revision ?? null,
    )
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
    ).toEqual([...CREATOR_CAPABILITIES].sort())
    await sql()`delete from members.age_band_tool_policy`
  })

  test('proteção do menor (07/12): na transação, o Zappy segue a faixa da IDADE do retrato', async () => {
    const leitura = (profileId: string) =>
      connection.db.transaction((tx) =>
        learnerToolCapabilitiesOn(
          tx,
          { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
          false,
        ),
      )
    const naTurma = (profileId: string, band: string, ageBand: string | null) =>
      sql()`insert into members.learner_band_snapshots
              (profile_id, band, source, age_band, active_institution_id, active_class_id,
               active_class_band, active_class_ends_on, computed_on)
            values (${profileId}, ${band}, 'class', ${ageBand}, ${randomUUID()}, ${randomUUID()},
              ${band}, '2027-12-15', current_date)`
    // A Faísca de 5 anos numa turma Construtor (de antes da régua da escola): sem Zappy nem Pensa.
    const faisca = randomUUID()
    await naTurma(faisca, 'construtor', 'faisca')
    const daFaisca = await leitura(faisca)
    expect(daFaisca).toContain('molda-intermediate')
    expect(daFaisca).not.toContain('ai')
    expect(daFaisca).not.toContain('pensa')
    // Sem data de nascimento: também sem Zappy pela faixa.
    const semData = randomUUID()
    await naTurma(semData, 'construtor', null)
    expect(await leitura(semData)).not.toContain('ai')
    // 9 anos numa turma Construtor: o que a idade dá.
    const nove = randomUUID()
    await naTurma(nove, 'construtor', 'construtor')
    expect([...(await leitura(nove))].sort()).toEqual(
      [...AGE_BAND_DEFAULT_CAPABILITIES.construtor].sort(),
    )
    // Um members antigo grava, DEPOIS da 0304, o Zappy da turma Construtor da Faísca: a leitura só
    // considera o guardado até a faixa da idade, e o Zappy não volta.
    await sql()`insert into members.learner_retained_capabilities (profile_id, capability, band)
      values (${faisca}, 'ai', 'construtor'), (${faisca}, 'pensa', 'construtor')`
    const comLinhaAntiga = await leitura(faisca)
    expect(comLinhaAntiga).not.toContain('ai')
    expect(comLinhaAntiga).not.toContain('pensa')
    await sql()`insert into members.learner_retained_capabilities (profile_id, capability, band)
      values (${semData}, 'ai', 'construtor')`
    expect(await leitura(semData)).not.toContain('ai')
    // O banco recusa o retrato com origem `age` e a faixa da idade diferente.
    expect(
      await failure(sql()`insert into members.learner_band_snapshots
              (profile_id, band, source, age_band, computed_on)
            values (${randomUUID()}, 'construtor', 'age', 'faisca', current_date)`),
    ).toContain('learner_band_snapshots_age_source_check')
    // O members de antes da coluna grava a origem `age` sem a faixa da idade: aceito (nula é o lado
    // fechado: sem Zappy pela faixa e fora do ranking até a próxima leitura).
    const antigo = randomUUID()
    expect(
      await failure(sql()`insert into members.learner_band_snapshots
              (profile_id, band, source, computed_on)
            values (${antigo}, 'construtor', 'age', current_date)`),
    ).toBeNull()
    expect(await leitura(antigo)).not.toContain('ai')
  })

  test('em casa, a IA segue a faixa da idade: o Zappy e o Pensa da Jornada antiga também', async () => {
    const leitura = (profileId: string) =>
      connection.db.transaction((tx) =>
        learnerToolCapabilitiesOn(
          tx,
          { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
          false,
        ),
      )
    expect((await tools.legacyJourney(seisAnosComZappy)).sort()).toEqual([
      'ai',
      'bridge',
      'pensa',
      'studio',
    ])
    // Seis anos (Faísca pela idade): sem Zappy nem Pensa; a Ponte e o Estúdio da Jornada continuam.
    await snapshot(seisAnosComZappy, 'faisca')
    const seis = await leitura(seisAnosComZappy)
    expect(seis).not.toContain('ai')
    expect(seis).not.toContain('pensa')
    expect(seis).toEqual(expect.arrayContaining(['studio', 'bridge']))
    // Nove anos (Construtor pela idade): continuam.
    await snapshot(noveAnosComZappy, 'construtor')
    expect(await leitura(noveAnosComZappy)).toEqual(
      expect.arrayContaining(['ai', 'pensa', 'bridge']),
    )
  })

  test('lote FA: o adulto na transação é Realizador ∪ o que a Jornada adulta já tinha dado', async () => {
    const conta = randomUUID()
    const leitura = () =>
      connection.db.transaction((tx) =>
        learnerToolCapabilitiesOn(tx, { kind: 'adult_account', accountId: conta }, false),
      )
    await tools.save(
      'realizador',
      ['studio'],
      randomUUID(),
      (await tools.entries()).find((entry) => entry.band === 'realizador')?.revision ?? null,
    )
    try {
      expect([...(await leitura())]).toEqual(['studio'])
      await sql()`insert into members.adult_journey_grants (user_id, capability, policy_version, granted_at)
        values (${conta}, 'pinta', 1, now())`
      expect(await tools.adultGranted(conta)).toEqual(['pinta'])
      // O Pinta da Jornada antiga era o Pinta inteiro (a regra do `learnerToolsView`).
      expect([...(await leitura())].sort()).toEqual(['pinta', 'pinta-complete', 'studio'])
    } finally {
      await sql()`delete from members.age_band_tool_policy`
      await sql()`delete from members.adult_journey_grants where user_id = ${conta}`
    }
  })
})
