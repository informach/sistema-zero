import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import postgres from 'postgres'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleParentControlsRepository } from '../../src/infrastructure/persistence/drizzle/parent-controls.repository'

const serverUrl = process.env.TEST_DATABASE_URL
if (serverUrl && !['localhost', '127.0.0.1'].includes(new URL(serverUrl).hostname))
  throw new Error('A prova de controles exige PostgreSQL local descartável.')
const databaseName = `parent_controls_${randomUUID().replaceAll('-', '')}`
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let created = false
function current() {
  if (!connection) throw new Error('Banco da prova ausente.')
  return connection
}
const now = new Date('2026-11-30T12:00:00Z'),
  legacyProfile = randomUUID(),
  legacyWriter = randomUUID()
const authorization = {
  validUntil: new Date(now.getTime() + 2_000).toISOString(),
  authorizationVersion: 1,
}

describe.skipIf(!serverUrl)('parent_controls: migração real e estado por perfil', () => {
  beforeAll(async () => {
    if (!serverUrl) throw new Error('URL ausente.')
    const base = new URL(serverUrl)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, onnotice: () => {} })
    if (!/^parent_controls_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    base.pathname = `/${databaseName}`
    connection = createDbConnection(base.toString(), { max: 3 })
    await connection.sql`create schema members`
    // A tabela anterior real recebe uma linha existente antes da expansão183.
    const before = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0177_parent_controls.sql',
        import.meta.url,
      ),
    ).text()
    for (const statement of before.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
    await connection.sql`insert into members.parent_controls (user_id, account_id, ai_chat, updated_by, updated_at) values (${legacyProfile}, ${legacyWriter}, false, ${legacyWriter}, ${now.toISOString()})`
    const migration = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0183_wise_lady_mastermind.sql',
        import.meta.url,
      ),
    ).text()
    for (const statement of migration.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
    // 0263: voz e chat da criança nas oficinas ao vivo (ligados por padrão).
    const live = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0263_salty_magik.sql',
        import.meta.url,
      ),
    ).text()
    for (const statement of live.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
    // 0271 (E6, "Feita antes"): só o comando que expande `parent_controls`; o resto da migration
    // monta as referências da BNCC sobre `lessons`, que esta prova não cria.
    const e6 = (
      await Bun.file(
        new URL(
          '../../src/infrastructure/persistence/drizzle/migrations/0271_e6_bncc_e_feita_antes.sql',
          import.meta.url,
        ),
      ).text()
    )
      .split('--> statement-breakpoint')
      .filter((statement) => statement.includes('ALTER TABLE "members"."parent_controls"'))
    if (e6.length !== 1) throw new Error('A 0271 mudou: ajuste a expansão de parent_controls.')
    for (const statement of e6) await connection.sql.unsafe(statement)
    // 0301 (trilhas por faixa, G1): só os comandos de `parent_controls` — o ranking aceita nulo
    // (o padrão da faixa) e o `true` antigo vira nulo; o resto mexe no ranking e na liga.
    const band = (
      await Bun.file(
        new URL(
          '../../src/infrastructure/persistence/drizzle/migrations/0301_band_ranking.sql',
          import.meta.url,
        ),
      ).text()
    )
      .split('--> statement-breakpoint')
      .filter((statement) => statement.includes('"members"."parent_controls"'))
    if (band.length !== 3) throw new Error('A 0301 mudou: ajuste o ranking de parent_controls.')
    for (const statement of band) await connection.sql.unsafe(statement)
    // 0303 (trilhas por faixa, U2): a chave "falas gravadas" dos pais (desligada por padrão).
    const voices = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0303_parent_recorded_voices.sql',
        import.meta.url,
      ),
    ).text()
    for (const statement of voices.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
    // Multiplayer, Etapa 5.2: as chaves de jogar online (0319), desligadas por padrão.
    const multiplayer = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0319_multiplayer_parent_controls.sql',
        import.meta.url,
      ),
    ).text()
    for (const statement of multiplayer.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
    const creations = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0337_guardian_creation_drops.sql',
        import.meta.url,
      ),
    ).text()
    for (const statement of creations.split('--> statement-breakpoint'))
      if (statement.trim()) await connection.sql.unsafe(statement)
  })
  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (created) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })
  test('espera real por lock não estende o prazo da autoridade nem conserva uma escrita vencida', async () => {
    const profileId = randomUUID(),
      beforeWriter = randomUUID(),
      nextWriter = randomUUID()
    let observedAt = new Date()
    const deadline = new Date(observedAt.getTime() + 2_000).toISOString()
    await current()
      .sql`insert into members.parent_controls (user_id, ai_chat, updated_by, updated_at) values (${profileId}, false, ${beforeWriter}, ${observedAt.toISOString()})`
    const repository = new DrizzleParentControlsRepository(current().db, () => observedAt)
    const held = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().sql.begin(async (tx) => {
      await tx`select user_id from members.parent_controls where user_id = ${profileId} for update`
      held.resolve()
      await release.promise
    })
    await held.promise
    const pending = repository
      .save(profileId, { aiChat: true }, nextWriter, observedAt, {
        validUntil: deadline,
        authorizationVersion: 1,
      })
      .then(
        () => ({ kind: 'saved' }),
        (error: unknown) => ({ kind: 'rejected', error }),
      )
    try {
      let witnessed = false
      for (let attempt = 0; attempt < 100 && !witnessed; attempt++) {
        const [row] = await current().sql<
          { waiting: boolean }[]
        >`select exists (select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock') as waiting`
        witnessed = row?.waiting === true
      }
      expect(witnessed).toBe(true)
      observedAt = new Date(Date.parse(deadline) + 1)
    } finally {
      release.resolve()
      await holder
    }
    expect(await pending).toMatchObject({
      kind: 'rejected',
      error: { code: 'PARENT_AUTHORITY_UNAVAILABLE' },
    })
    const [row] = await current()
      .sql`select ai_chat, updated_by from members.parent_controls where user_id = ${profileId}`
    expect(row).toMatchObject({ ai_chat: false, updated_by: beforeWriter })
  })
  test('expiração durante o UPSERT faz rollback integral antes da confirmação', async () => {
    const profileId = randomUUID(),
      beforeWriter = randomUUID()
    let observedAt = new Date()
    const deadline = new Date(observedAt.getTime() + 2_000).toISOString()
    await current()
      .sql`insert into members.parent_controls (user_id, ai_chat, updated_by, updated_at) values (${profileId}, false, ${beforeWriter}, ${observedAt.toISOString()})`
    await current().sql.unsafe(
      `create function members.controls_write_expiry_test() returns trigger language plpgsql as $$ begin if new.user_id = '${profileId}'::uuid then perform pg_advisory_xact_lock(982023::bigint); end if; return new; end $$`,
    )
    await current().sql.unsafe(
      'create trigger controls_write_expiry_test before update on members.parent_controls for each row execute function members.controls_write_expiry_test()',
    )
    const held = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(982023::bigint)`
      held.resolve()
      await release.promise
    })
    await held.promise
    const repository = new DrizzleParentControlsRepository(current().db, () => observedAt)
    const pending = repository
      .save(profileId, { aiChat: true }, randomUUID(), observedAt, {
        validUntil: deadline,
        authorizationVersion: 1,
      })
      .then(
        () => ({ kind: 'saved' }),
        (error: unknown) => ({ kind: 'rejected', error }),
      )
    try {
      let witnessed = false
      for (let attempt = 0; attempt < 100 && !witnessed; attempt++) {
        const [row] = await current().sql<
          { waiting: boolean }[]
        >`select exists (select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock') as waiting`
        witnessed = row?.waiting === true
      }
      expect(witnessed).toBe(true)
      observedAt = new Date(Date.parse(deadline) + 1)
    } finally {
      release.resolve()
      await holder
    }
    try {
      expect(await pending).toMatchObject({
        kind: 'rejected',
        error: { code: 'PARENT_AUTHORITY_UNAVAILABLE' },
      })
      const [row] = await current()
        .sql`select ai_chat, updated_by from members.parent_controls where user_id = ${profileId}`
      expect(row).toMatchObject({ ai_chat: false, updated_by: beforeWriter })
    } finally {
      await current().sql.unsafe(
        'drop trigger controls_write_expiry_test on members.parent_controls',
      )
      await current().sql.unsafe('drop function members.controls_write_expiry_test()')
    }
  })
  test('preserva preferências existentes e permite outro responsável já autorizado', async () => {
    const repo = new DrizzleParentControlsRepository(current().db, () => now),
      companion = randomUUID()
    expect(await repo.get(legacyProfile)).toEqual({ ...DEFAULT_PARENT_CONTROLS, aiChat: false })
    expect(
      await repo.save(legacyProfile, { dailyLimitMinutes: 90 }, companion, now, authorization),
    ).toEqual({
      ...DEFAULT_PARENT_CONTROLS,
      aiChat: false,
      dailyLimitMinutes: 90,
    })
    const [row] = await current()
      .sql`select account_id, updated_by from members.parent_controls where user_id = ${legacyProfile}`
    expect(row?.account_id).toBe(legacyWriter)
    expect(row?.updated_by).toBe(companion)
  })
  test('novo estado não inventa proprietário financeiro nem exige matrícula na Jornada', async () => {
    const repo = new DrizzleParentControlsRepository(current().db, () => now),
      profile = randomUUID(),
      writer = randomUUID()
    expect(await repo.get(profile)).toBeNull()
    expect(await repo.save(profile, { clube: false }, writer, now, authorization)).toEqual({
      ...DEFAULT_PARENT_CONTROLS,
      clube: false,
    })
    const [row] = await current()
      .sql`select account_id, updated_by from members.parent_controls where user_id = ${profile}`
    expect(row?.account_id).toBeNull()
    expect(row?.updated_by).toBe(writer)
  })
  test('pedidos concorrentes de chaves diferentes não apagam alterações do outro responsável', async () => {
    const repo = new DrizzleParentControlsRepository(current().db, () => now),
      profile = randomUUID()
    await Promise.all([
      repo.save(profile, { aiChat: false }, randomUUID(), now, authorization),
      repo.save(profile, { clube: false }, randomUUID(), now, authorization),
    ])
    expect(await repo.get(profile)).toEqual({
      ...DEFAULT_PARENT_CONTROLS,
      aiChat: false,
      clube: false,
    })
  })
  test('a folha do Pinta muda só no perfil escolhido e sobrevive a outra preferência', async () => {
    const repo = new DrizzleParentControlsRepository(current().db, () => now)
    const profile = randomUUID()
    await repo.save(profile, { pintaPaperSize: 'grande' }, randomUUID(), now, authorization)
    await repo.save(profile, { clube: false }, randomUUID(), now, authorization)
    expect((await repo.get(profile))?.pintaPaperSize).toBe('grande')
    expect((await repo.get(legacyProfile))?.pintaPaperSize).toBe('media')
  })
  test('o PostgreSQL continua recusando limite fora da régua', async () => {
    let rejected = false
    try {
      await current()
        .sql`update members.parent_controls set daily_limit_minutes = 61 where user_id = ${legacyProfile}`
    } catch (error) {
      if (
        !(typeof error === 'object' && error !== null && 'code' in error && error.code === '23514')
      )
        throw error
      rejected = true
    }
    expect(rejected).toBe(true)
  })
})
