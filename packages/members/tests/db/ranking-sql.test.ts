import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  CODE_PLAN_PRODUCT_SKU,
  INSTITUTION_SOURCE_PREFIX,
  isFullPlanTier,
} from '@sistemazero/core/family-tier'
import type { EntitlementState } from '../../src/domain/entitlement/entitlement.aggregate'
import { familyTierOfEntitlements } from '../../src/domain/entitlement/family-tier'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import { weeklyPeriodKey } from '../../src/domain/gamification/missions'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import {
  buildFamilyTierCases,
  FAMILY_TIER_COURSES,
  FAMILY_TIER_NOW,
  type FamilyTierCase,
} from '../fixtures/family-tier-cases'
import { prepareTestDatabase } from './test-database'

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — ranking SQL PULADO.')
}

/**
 * Trilhas por faixa (G1): o ranking geral é o do mês, dentro da faixa do retrato. As baterias que
 * só gravavam `gamification_profiles.xp` ganham o XP do mês no ledger e o retrato da faixa.
 */
async function seedMonthlyBandXp(
  conn: DbConnection,
  rows: readonly (readonly [userId: string, audience: 'kids' | 'adult', xp: number])[],
  at: string,
  band: AgeBand = 'construtor',
) {
  for (const [userId, audience, xp] of rows) {
    await conn.sql`
      insert into members.xp_events (id, user_id, audience, source_type, source_id, amount, created_at)
      values (${randomUUID()}, ${userId}, ${audience}, 'lesson_complete', ${randomUUID()}, ${xp}, ${at})`
    if (audience === 'kids')
      await conn.sql`
        insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on, updated_at)
        values (${userId}, ${band}, 'age', ${band}, ${at.slice(0, 10)}, ${at})
        on conflict (profile_id) do update set band = excluded.band, age_band = excluded.age_band`
  }
}

const cleanMonthlyBandXp = async (conn: DbConnection, userIds: readonly string[]) => {
  if (userIds.length === 0) return
  await conn.sql`delete from members.xp_events where user_id in ${conn.sql([...userIds])}`
  await conn.sql`delete from members.learner_band_snapshots where profile_id in ${conn.sql([...userIds])}`
}

describe.skipIf(!testDatabaseUrl)('ranking geral (SQL real)', () => {
  let conn: DbConnection
  let repo: DrizzleGamificationRepository
  const courseId = randomUUID()
  const courseSlug = `ranking-${courseId}`
  const first = randomUUID()
  const tiedA = randomUUID()
  const tiedB = randomUUID()
  const me = randomUUID()
  const zero = randomUUID()
  const expired = randomUUID()
  const privileged = randomUUID()
  const missionUser = randomUUID()
  const users = [first, tiedA, tiedB, me, zero, expired, privileged]

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    await ensureTables(conn)
    repo = new DrizzleGamificationRepository(conn.db)

    const now = '2026-09-06T12:00:00.000Z'
    await conn.sql`
      insert into members.courses
        (id, slug, title, status, audience, level, track, sequential_lock, created_at, updated_at)
      values
        (${courseId}, ${courseSlug}, 'Ranking', 'published', 'kids', 'iniciante', '2d', true, ${now}, ${now})`

    for (const [index, userId] of users.entries()) {
      await conn.sql`
        insert into members.entitlements
          (id, version, user_id, product_id, product_kind, access_type, course_ref, snapshot,
           status, source_kind, source_id, granted_at, expires_at, idempotency_key, created_at, updated_at)
        values
          (${randomUUID()}, 0, ${userId}, ${randomUUID()}, 'course', 'course', ${courseSlug},
           ${JSON.stringify({ name: 'Ranking' })}::jsonb, 'active', 'manual', ${`ranking-${index}`},
           ${now}, ${userId === expired ? '2026-09-01T00:00:00.000Z' : null},
           ${`ranking-${courseId}-${index}`}, ${now}, ${now})`
    }

    const profileXpByUser = new Map([
      // Os 15 XP além do ledger simulam um prêmio de missão histórico, que antes
      // era gravado apenas no perfil.
      [first, 115],
      [tiedA, 80],
      [tiedB, 80],
      [me, 10],
      [zero, 0],
      [expired, 200],
      [privileged, 300],
    ])
    for (const userId of users) {
      await conn.sql`
        insert into members.gamification_profiles
          (id, user_id, account_id, audience, xp, streak_current, streak_best,
           last_activity_date, privileged, coin_balance, coins_earned_today,
           lifetime_coins_earned, streak_freezes, created_at, updated_at)
        values
          (${randomUUID()}, ${userId}, ${userId}, 'kids', ${profileXpByUser.get(userId) ?? 0}, 1, 1,
           '2026-09-06', ${userId === privileged}, 0, 0, 0, 0, ${now}, ${now})`
    }
    const ledgerXpByUser = new Map(profileXpByUser)
    ledgerXpByUser.set(first, 100)
    for (const [userId, xp] of ledgerXpByUser) {
      if (xp <= 0) continue
      await conn.sql`
        insert into members.xp_events
          (id, user_id, audience, source_type, source_id, amount, created_at)
        values
          (${randomUUID()}, ${userId}, 'kids', 'lesson_complete', ${randomUUID()}, ${xp}, ${now})`
    }
  })

  afterAll(async () => {
    if (!conn) return
    const testUsers = [...users, missionUser]
    await conn.sql`delete from members.xp_events where user_id in ${conn.sql(testUsers)}`
    await conn.sql`delete from members.mission_claims where user_id in ${conn.sql(testUsers)}`
    await conn.sql`delete from members.gamification_profiles where user_id in ${conn.sql(testUsers)}`
    await conn.sql`delete from members.entitlements where user_id in ${conn.sql(users)}`
    await conn.sql`delete from members.courses where id = ${courseId}`
    await conn.close()
  })

  test('usa RANK antes do filtro/paginação e exclui zero, expirado e equipe', async () => {
    const page = await repo.listRanking({
      audience: 'kids',
      now: new Date('2026-09-06T12:00:00.000Z'),
      limit: 2,
      offset: 0,
      userIds: [tiedB, me],
      viewerUserId: me,
    })

    expect(page).toMatchObject({ totalParticipants: 4, totalMatches: 2 })
    expect(page.entries.map((entry) => [entry.userId, entry.position])).toEqual([
      [tiedB, 2],
      [me, 4],
    ])
    expect(page.me).toMatchObject({ userId: me, position: 4, xp: 10 })
    expect(
      await repo.getRanking(zero, zero, 'kids', new Date('2026-09-06T12:00:00.000Z')),
    ).toBeNull()
  })

  test('pagina empates com posição de competição determinística', async () => {
    const page = await repo.listRanking({
      audience: 'kids',
      now: new Date('2026-09-06T12:00:00.000Z'),
      limit: 2,
      offset: 1,
    })
    expect(page.entries.map((entry) => entry.position)).toEqual([2, 2])
    expect(page.entries.map((entry) => entry.userId)).toEqual([tiedA, tiedB].sort())
  })

  test('o keyset conserva o snapshot do ledger entre páginas', async () => {
    const firstPageAt = new Date('2026-09-06T12:00:00.000Z')
    const firstPage = await repo.listRanking({
      audience: 'kids',
      now: firstPageAt,
      snapshot: { kind: 'capture' },
      limit: 2,
      offset: 0,
    })
    if (!firstPage.snapshot) throw new Error('snapshot da primeira página ausente')
    const boundary = firstPage.entries.at(-1)
    if (!boundary) throw new Error('primeira página vazia')

    await conn.sql`
      insert into members.xp_events
        (id, user_id, audience, source_type, source_id, amount, created_at)
      values
        (${randomUUID()}, ${me}, 'kids', 'lesson_complete', ${randomUUID()}, 200,
         '2026-09-07T12:00:00.000Z')`
    await conn.sql`
      update members.gamification_profiles
      set xp = xp + 200, updated_at = '2026-09-07T12:00:00.000Z'
      where user_id = ${me} and audience = 'kids'`

    const secondPage = await repo.listRanking({
      audience: 'kids',
      now: new Date('2026-09-07T12:00:00.000Z'),
      snapshot: { kind: 'replay', value: firstPage.snapshot },
      after: { xp: boundary.xp, userId: boundary.userId },
      limit: 2,
      offset: 0,
    })

    expect(firstPage.entries.map((entry) => entry.xp)).toEqual([115, 80])
    expect(secondPage.entries.map((entry) => entry.xp)).toEqual([80, 10])
    expect(secondPage.totalParticipants).toBe(4)
  })

  test('o snapshot não incorpora uma transação iniciada antes dele e confirmada depois', async () => {
    let transactionReady!: () => void
    let releaseTransaction!: () => void
    const ready = new Promise<void>((resolve) => {
      transactionReady = resolve
    })
    const release = new Promise<void>((resolve) => {
      releaseTransaction = resolve
    })
    const concurrentAward = conn.sql.begin(async (sql) => {
      await sql`
        insert into members.xp_events
          (id, user_id, audience, source_type, source_id, amount, created_at)
        values
          (${randomUUID()}, ${me}, 'kids', 'lesson_complete', ${randomUUID()}, 300,
           '2026-09-06T11:59:59.000Z')`
      await sql`
        update members.gamification_profiles
        set xp = xp + 300, updated_at = '2026-09-06T11:59:59.000Z'
        where user_id = ${me} and audience = 'kids'`
      transactionReady()
      await release
    })

    await ready
    try {
      const whileInFlight = await repo.listRanking({
        audience: 'kids',
        now: new Date('2026-09-06T12:00:00.000Z'),
        snapshot: { kind: 'capture' },
        viewerUserId: me,
        limit: 2,
        offset: 0,
      })
      const xpBefore = whileInFlight.me?.xp
      if (xpBefore === undefined) throw new Error('perfil do viewer ausente')
      if (!whileInFlight.snapshot) throw new Error('snapshot da primeira página ausente')

      releaseTransaction()
      await concurrentAward

      const afterCommit = await repo.listRanking({
        audience: 'kids',
        now: new Date('2026-09-07T12:00:00.000Z'),
        snapshot: { kind: 'replay', value: whileInFlight.snapshot },
        viewerUserId: me,
        limit: 2,
        offset: 0,
      })
      expect(afterCommit.me?.xp).toBe(xpBefore)
    } finally {
      releaseTransaction()
      await concurrentAward
    }
  })

  test('claim de missão persiste XP no perfil e no ledger sem mover o streak', async () => {
    const now = new Date('2026-09-06T15:00:00.000Z')
    const nowIso = now.toISOString()
    await conn.sql`
      insert into members.gamification_profiles
        (id, user_id, account_id, audience, xp, streak_current, streak_best,
         last_activity_date, privileged, coin_balance, coins_earned_today,
         coins_earned_date, lifetime_coins_earned, streak_freezes, created_at, updated_at)
      values
        (${randomUUID()}, ${missionUser}, ${missionUser}, 'kids', 20, 4, 7,
         '2026-09-05', true, 0, 0, '2026-09-06', 0, 0, ${nowIso}, ${nowIso})`

    const input = {
      userId: missionUser,
      audience: 'kids' as const,
      missionSlug: 'missao-ledger',
      periodKey: '2026-09-06',
      rewardXp: 15,
      rewardCoins: 0,
      today: '2026-09-06',
      now,
    }
    expect(await repo.claimMission(input)).toMatchObject({ claimed: true, xpAwarded: 15 })
    expect(await repo.claimMission(input)).toMatchObject({ claimed: false, xpAwarded: 0 })

    const [profile] = await conn.sql`
      select xp, streak_current, streak_best, last_activity_date::text
      from members.gamification_profiles
      where user_id = ${missionUser} and audience = 'kids'`
    expect(profile).toMatchObject({
      xp: 35,
      streak_current: 4,
      streak_best: 7,
      last_activity_date: '2026-09-05',
    })

    const events = await conn.sql`
      select e.source_type::text, e.amount, e.transaction_id::text
      from members.xp_events e
      join members.mission_claims c on c.id = e.source_id
      where e.user_id = ${missionUser} and e.source_type::text = 'mission_reward'`
    expect(events).toHaveLength(1)
    expect(events[0]).toMatchObject({ source_type: 'mission_reward', amount: 15 })
    expect(events[0]?.transaction_id).toMatch(/^\d+$/)
  })
})

async function ensureTables(conn: DbConnection) {
  await conn.sql.unsafe('create table if not exists members.courses (id uuid primary key)')
  for (const column of [
    "slug text not null default ''",
    "title text not null default ''",
    "status text not null default 'published'",
    "audience text not null default 'kids'",
    "level text not null default 'iniciante'",
    "track text not null default '2d'",
    'sequential_lock boolean not null default true',
    'video_before_activity boolean not null default false',
    'workload_hours smallint not null default 1',
    'created_at timestamptz not null default now()',
    'updated_at timestamptz not null default now()',
    // Cursos ao vivo (0113): as consultas da Jornada/Estúdio filtram a modalidade.
    "modality text not null default 'recorded'",
  ]) {
    await conn.sql.unsafe(`alter table members.courses add column if not exists ${column}`)
  }

  await conn.sql.unsafe('create table if not exists members.entitlements (id uuid primary key)')
  for (const column of [
    'version integer not null default 0',
    'user_id uuid not null',
    // Como no schema real: cada fixture fornece a identidade do seu produto.
    'product_id uuid not null',
    "product_kind text not null default 'course'",
    "access_type text not null default 'course'",
    'course_ref text',
    "snapshot jsonb not null default '{}'::jsonb",
    "status text not null default 'active'",
    "source_kind text not null default 'manual'",
    "source_id text not null default ''",
    'granted_at timestamptz not null default now()',
    'expires_at timestamptz',
    "idempotency_key text not null default ''",
    'created_at timestamptz not null default now()',
    'updated_at timestamptz not null default now()',
  ]) {
    await conn.sql.unsafe(`alter table members.entitlements add column if not exists ${column}`)
  }

  await conn.sql.unsafe(
    'create table if not exists members.gamification_profiles (id uuid primary key)',
  )
  for (const column of [
    'id uuid',
    'user_id uuid not null',
    'account_id uuid not null',
    "audience text not null default 'kids'",
    'xp integer not null default 0',
    'streak_current integer not null default 0',
    'streak_best integer not null default 0',
    'last_activity_date date',
    'privileged boolean not null default false',
    'coin_balance integer not null default 0',
    'coins_earned_today integer not null default 0',
    'coins_earned_date date',
    'lifetime_coins_earned integer not null default 0',
    'streak_freezes integer not null default 0',
    'created_at timestamptz not null default now()',
    'updated_at timestamptz not null default now()',
  ]) {
    await conn.sql.unsafe(
      `alter table members.gamification_profiles add column if not exists ${column}`,
    )
  }

  await conn.sql.unsafe('create table if not exists members.xp_events (id uuid primary key)')
  for (const column of [
    'user_id uuid not null',
    "audience text not null default 'adult'",
    "source_type text not null default 'lesson_complete'",
    'source_id uuid not null',
    'amount integer not null default 0',
    'source_level text',
    'source_track text',
    'source_career_slot smallint',
    'transaction_id xid8 not null default pg_current_xact_id()',
    'created_at timestamptz not null default now()',
  ]) {
    await conn.sql.unsafe(`alter table members.xp_events add column if not exists ${column}`)
  }
  // Jornada única (J2b-2b): a chave do XP tem o público.
  await conn.sql.unsafe('drop index if exists members.xp_events_user_source_uq')
  await conn.sql.unsafe(
    'create unique index if not exists xp_events_user_audience_source_uq on members.xp_events (user_id, audience, source_type, source_id)',
  )
  await conn.sql.unsafe(
    'create index if not exists xp_events_ranking_snapshot_idx on members.xp_events (audience, transaction_id, user_id)',
  )

  await conn.sql.unsafe('create table if not exists members.mission_claims (id uuid primary key)')
  for (const column of [
    'id uuid',
    'user_id uuid not null',
    "audience text not null default 'kids'",
    "mission_slug text not null default ''",
    "period_key text not null default ''",
    'claimed_at timestamptz not null default now()',
  ]) {
    await conn.sql.unsafe(`alter table members.mission_claims add column if not exists ${column}`)
  }
  await conn.sql.unsafe(
    'create unique index if not exists mission_claims_user_mission_period_uq on members.mission_claims (user_id, audience, mission_slug, period_key)',
  )

  // A coorte do Kids lê a chave dos pais (lote 12): a tabela vem da migration de verdade.
  const [parentControlsTable] =
    await conn.sql`select to_regclass('members.parent_controls') as name`
  if (!parentControlsTable?.name) {
    const ddl = await Bun.file(
      new URL(
        '../../src/infrastructure/persistence/drizzle/migrations/0177_parent_controls.sql',
        import.meta.url,
      ),
    ).text()
    await conn.sql.unsafe(ddl.replaceAll('--> statement-breakpoint', ''))
  }

  await conn.sql.unsafe(
    'create table if not exists members.league_membership (id uuid primary key)',
  )
  for (const column of [
    'user_id uuid not null',
    'account_id uuid not null',
    "audience text not null default 'kids'",
    "week_key text not null default ''",
    "tier text not null default 'bronze'",
    'band text',
    'created_at timestamptz not null default now()',
  ]) {
    await conn.sql.unsafe(
      `alter table members.league_membership add column if not exists ${column}`,
    )
  }
  // Trilhas por faixa (G1, migration 0296): a chave do ranking sem escolha (nula) segue a faixa.
  await conn.sql.unsafe(
    'alter table members.parent_controls alter column ranking drop not null, alter column ranking drop default',
  )
  await conn.sql.unsafe(`create table if not exists members.learner_band_snapshots (
    profile_id uuid primary key,
    band text,
    source text not null default 'age',
    computed_on date not null default current_date,
    updated_at timestamptz not null default now())`)
  // O banco é compartilhado: outra bateria pode ter criado a tabela mínima antes (só a faixa).
  // As colunas que esta bateria usa entram de qualquer jeito. Proteção do menor (07/12/2026,
  // migration 0304): o padrão do ranking segue a faixa da IDADE.
  for (const column of [
    "source text not null default 'age'",
    'computed_on date not null default current_date',
    'updated_at timestamptz not null default now()',
    'age_band text',
  ])
    await conn.sql.unsafe(
      `alter table members.learner_band_snapshots add column if not exists ${column}`,
    )
  // Os perfis Kids destas baterias são do Construtor (faixa em que o ranking aparece por padrão),
  // como o repositório em memória: o retrato nasce e some com o perfil.
  await conn.sql.unsafe(`create or replace function members.test_ranking_band() returns trigger
    language plpgsql as $$
    begin
      if tg_op = 'INSERT' then
        if new.audience = 'kids' then
          insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on)
          values (new.user_id, 'construtor', 'age', 'construtor', current_date)
          on conflict (profile_id) do nothing;
        end if;
        return new;
      end if;
      delete from members.learner_band_snapshots where profile_id = old.user_id;
      return old;
    end $$`)
  await conn.sql.unsafe('drop trigger if exists test_ranking_band on members.gamification_profiles')
  await conn.sql.unsafe(`create trigger test_ranking_band
    after insert or delete on members.gamification_profiles
    for each row execute function members.test_ranking_band()`)
}

describe.skipIf(!testDatabaseUrl)(
  'chave dos pais no ranking e na liga gerais (lote 12, SQL real)',
  () => {
    const now = new Date('2026-11-29T12:00:00.000Z')
    const at = now.toISOString()
    const suffix = randomUUID().slice(0, 8)
    // A chave só mexe na liga da semana CORRENTE; a semana anterior serve de semana fechada.
    const weekKey = weeklyPeriodKey(localDateSaoPaulo(now))
    const prevWeekKey = 'w:2026-11-16'
    const kidsCourseId = randomUUID()
    const adultCourseId = randomUUID()
    const family = randomUUID()
    const otherFamily = randomUUID()
    const adultAccount = randomUUID()
    const hidden = randomUUID()
    const sibling = randomUUID()
    const other = randomUUID()
    // A irmã mais velha, de outra faixa: a área dos pais dá a posição de cada filho na faixa dele.
    const older = randomUUID()
    const accounts = [family, otherFamily, adultAccount]
    const profiles = [hidden, sibling, other, older, adultAccount]
    let conn: DbConnection
    let repo: DrizzleGamificationRepository

    const setRanking = (userId: string, accountId: string, ranking: boolean) => conn.sql`
    insert into members.parent_controls (user_id, account_id, ranking, updated_by, updated_at)
    values (${userId}, ${accountId}, ${ranking}, ${accountId}, ${at})
    on conflict (user_id) do update set ranking = excluded.ranking`
    const positionIn = async (userId: string) => {
      const page = await repo.listRanking({
        audience: 'kids',
        now,
        limit: 10,
        offset: 0,
        userIds: [hidden, sibling, other],
      })
      return page.entries.find((entry) => entry.userId === userId)?.position ?? null
    }

    beforeAll(async () => {
      conn = createDbConnection(testDatabaseUrl as string)
      await conn.sql`create schema if not exists members`
      await ensureTables(conn)
      repo = new DrizzleGamificationRepository(conn.db)
      for (const [id, audience] of [
        [kidsCourseId, 'kids'],
        [adultCourseId, 'adult'],
      ] as const) {
        await conn.sql`
        insert into members.courses
          (id, slug, title, status, audience, level, track, sequential_lock, created_at, updated_at)
        values
          (${id}, ${`chave-${audience}-${suffix}`}, 'Chave', 'published', ${audience}, 'iniciante',
           '2d', true, ${at}, ${at})`
      }
      for (const [account, audience] of [
        [family, 'kids'],
        [otherFamily, 'kids'],
        [adultAccount, 'adult'],
      ] as const) {
        await conn.sql`
        insert into members.entitlements
          (id, version, user_id, product_id, product_kind, access_type, course_ref, snapshot,
           status, source_kind, source_id, granted_at, expires_at, idempotency_key, created_at,
           updated_at)
        values
          (${randomUUID()}, 0, ${account}, ${randomUUID()}, 'course', 'course',
           ${`chave-${audience}-${suffix}`}, ${JSON.stringify({ name: 'Chave' })}::jsonb, 'active',
           'manual', ${randomUUID()}, ${at}, null, ${randomUUID()}, ${at}, ${at})`
      }
      for (const [userId, accountId, audience, xp] of [
        [hidden, family, 'kids', 100],
        [sibling, family, 'kids', 60],
        [other, otherFamily, 'kids', 30],
        [older, family, 'kids', 10],
        [adultAccount, adultAccount, 'adult', 20],
      ] as const) {
        await conn.sql`
        insert into members.gamification_profiles
          (id, user_id, account_id, audience, xp, streak_current, streak_best,
           last_activity_date, privileged, coin_balance, coins_earned_today,
           lifetime_coins_earned, streak_freezes, created_at, updated_at)
        values
          (${randomUUID()}, ${userId}, ${accountId}, ${audience}, ${xp}, 1, 1, '2026-11-29', false,
           0, 0, 0, 0, ${at}, ${at})`
      }
      for (const [userId, accountId] of [
        [hidden, family],
        [sibling, family],
        [other, otherFamily],
      ] as const) {
        for (const week of [prevWeekKey, weekKey])
          await conn.sql`
          insert into members.league_membership (id, user_id, account_id, audience, week_key, tier, created_at)
          values (${randomUUID()}, ${userId}, ${accountId}, 'kids', ${week}, 'bronze', ${at})`
      }
      await seedMonthlyBandXp(
        conn,
        [
          [hidden, 'kids', 100],
          [sibling, 'kids', 60],
          [other, 'kids', 30],
          [adultAccount, 'adult', 20],
        ],
        at,
      )
      await seedMonthlyBandXp(conn, [[older, 'kids', 10]], at, 'inventor')
      // O irmão tem a linha gravada com a chave ligada; o colega nem tem linha (vale o padrão da
      // faixa, ligado no Construtor).
      await setRanking(sibling, family, true)
    })

    afterAll(async () => {
      if (!conn) return
      await conn.sql`delete from members.parent_controls where user_id in ${conn.sql(profiles)}`
      await cleanMonthlyBandXp(conn, profiles)
      await conn.sql`delete from members.league_membership where user_id in ${conn.sql(profiles)}`
      await conn.sql`delete from members.gamification_profiles where user_id in ${conn.sql(profiles)}`
      await conn.sql`delete from members.entitlements where user_id in ${conn.sql(accounts)}`
      await conn.sql`delete from members.courses where id in ${conn.sql([kidsCourseId, adultCourseId])}`
      await conn.close()
    })

    test('desligada: sai da lista, da posição dos outros, da liga e das posições dos pais', async () => {
      await setRanking(hidden, family, true)
      const siblingBefore = await positionIn(sibling)
      const totalBefore = (await repo.getRanking(sibling, family, 'kids', now))?.totalStudents ?? 0
      expect(await positionIn(hidden)).not.toBeNull()

      await setRanking(hidden, family, false)
      expect(await positionIn(hidden)).toBeNull()
      // Quem estava atrás sobe um lugar: o perfil fora não ocupa posição.
      expect(await positionIn(sibling)).toBe((siblingBefore ?? 0) - 1)
      expect(await repo.getRanking(hidden, family, 'kids', now)).toBeNull()
      expect((await repo.getRanking(sibling, family, 'kids', now))?.totalStudents).toBe(
        totalBefore - 1,
      )
      const ranks = await repo.rankProfiles(family, [hidden, sibling], 'kids', now)
      expect(ranks.has(hidden)).toBe(false)
      expect(ranks.has(sibling)).toBe(true)
      const cohort = await repo.listLeagueCohort('kids', weekKey, 'bronze', now)
      expect([...cohort].sort()).toEqual([sibling, other].sort())
      // A semana já fechada não muda: o fechamento refeito depois vê a mesma coorte.
      expect([...(await repo.listLeagueCohort('kids', prevWeekKey, 'bronze', now))].sort()).toEqual(
        [hidden, sibling, other].sort(),
      )

      // Ligar de novo devolve tudo, sem mexer em XP.
      await setRanking(hidden, family, true)
      expect(await positionIn(sibling)).toBe(siblingBefore)
      expect([...(await repo.listLeagueCohort('kids', weekKey, 'bronze', now))].sort()).toEqual(
        [hidden, sibling, other].sort(),
      )
    })

    test('área dos pais: cada filho na posição do mês da faixa dele, uma leitura por faixa', async () => {
      await setRanking(hidden, family, true)
      const ranks = await repo.rankProfiles(family, [hidden, sibling, older], 'kids', now)
      // O Construtor: 100 (hidden) e 60 (sibling), com o colega de 30 atrás. O Inventor: só ela.
      expect<unknown>(ranks.get(hidden)).toBe(await positionIn(hidden))
      expect<unknown>(ranks.get(sibling)).toBe(await positionIn(sibling))
      expect(ranks.get(older)).toBe(1)
      // A faixa da irmã não conta na posição dos irmãos (e vice-versa).
      expect([ranks.get(hidden), ranks.get(sibling)]).toEqual([1, 2])
    })

    test('só vale no Kids: a chave do perfil-padrão antigo (id = conta) não tira o adulto', async () => {
      await setRanking(adultAccount, adultAccount, false)
      const page = await repo.listRanking({
        audience: 'adult',
        now,
        limit: 10,
        offset: 0,
        userIds: [adultAccount],
      })
      expect(page.entries.map((entry) => entry.userId)).toEqual([adultAccount])
      expect(await repo.getRanking(adultAccount, adultAccount, 'adult', now)).not.toBeNull()
    })
  },
)

describe.skipIf(!testDatabaseUrl)('degrau da família na coorte geral (lote 12, SQL real)', () => {
  const now = FAMILY_TIER_NOW
  const suffix = randomUUID().slice(0, 8)
  const courseIds: string[] = []
  const profileIds: string[] = []
  const extraAccounts: string[] = []
  let conn: DbConnection
  let repo: DrizzleGamificationRepository
  let cases: FamilyTierCase[] = []

  // Os slugs dos cursos ganham um sufixo da rodada (o banco de teste é compartilhado); as chaves
  // de comunidade ficam como são (a visita neutra é reconhecida pela chave).
  const courseRef = (state: EntitlementState) =>
    state.accessType === 'course' && state.courseRef
      ? `${state.courseRef}-${suffix}`
      : state.courseRef
  const caseNamed = (prefix: string) => {
    const found = cases.find((c) => c.name.startsWith(prefix))
    if (!found) throw new Error(`caso ausente: ${prefix}`)
    return found
  }

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    await ensureTables(conn)
    repo = new DrizzleGamificationRepository(conn.db)
    cases = await buildFamilyTierCases()
    const at = now.toISOString()
    for (const c of FAMILY_TIER_COURSES) {
      const id = randomUUID()
      courseIds.push(id)
      await conn.sql`
        insert into members.courses
          (id, slug, title, status, audience, level, track, sequential_lock, created_at, updated_at)
        values
          (${id}, ${`${c.slug}-${suffix}`}, ${c.slug}, 'published', ${c.audience}, 'iniciante',
           '2d', true, ${at}, ${at})`
    }
    for (const c of cases) {
      for (const s of c.states) {
        await conn.sql`
          insert into members.entitlements
            (id, version, user_id, product_id, product_kind, access_type, course_ref, snapshot,
             status, source_kind, source_id, granted_at, expires_at, idempotency_key, created_at,
             updated_at)
          values
            (${s.id}, 0, ${s.userId}, ${s.productId}, ${s.productKind}, ${s.accessType},
             ${courseRef(s)}, ${JSON.stringify(s.snapshot)}::jsonb, ${s.status}, ${s.sourceKind},
             ${s.sourceId}, ${s.grantedAt.toISOString()}, ${s.expiresAt?.toISOString() ?? null},
             ${s.idempotencyKey}, ${at}, ${at})`
      }
    }
  })

  afterAll(async () => {
    if (!conn) return
    const accounts = [...cases.map((c) => c.accountId), ...extraAccounts]
    await cleanMonthlyBandXp(conn, profileIds)
    if (profileIds.length > 0)
      await conn.sql`delete from members.gamification_profiles where user_id in ${conn.sql(profileIds)}`
    if (accounts.length > 0)
      await conn.sql`delete from members.entitlements where user_id in ${conn.sql(accounts)}`
    if (courseIds.length > 0)
      await conn.sql`delete from members.courses where id in ${conn.sql(courseIds)}`
    await conn.close()
  })

  test('cada tipo de matrícula: a coorte SQL = a régua de antes E o degrau do core', async () => {
    expect(cases.length).toBeGreaterThanOrEqual(30)
    for (const c of cases) {
      const active = c.states.filter(
        (s) => s.status === 'active' && (s.expiresAt === null || s.expiresAt > now),
      )
      const full = familyTierOfEntitlements(active).fullPlan
      expect({ caso: c.name, full }).toEqual({ caso: c.name, full: isFullPlanTier(c.tier) })
      if (c.kind === 'existing') expect(full).toBe(true)
      for (const audience of ['kids', 'adult'] as const) {
        const inCohort = await repo.hasActiveAudienceAccess(c.accountId, audience, now)
        // Sem a trava do degrau, a régua de antes (escolhe entre NOT_IN_PLAN e ACCESS_DENIED).
        const withoutTier = await repo.hasActiveAudienceAccess(c.accountId, audience, now, {
          ignoreFamilyTier: true,
        })
        expect({ caso: c.name, audience, withoutTier }).toEqual({
          caso: c.name,
          audience,
          withoutTier: c.today[audience],
        })
        // Matrícula de hoje: igual a antes. Caso novo: fecha só sem o degrau completo.
        expect({ caso: c.name, audience, inCohort }).toEqual({
          caso: c.name,
          audience,
          inCohort: c.today[audience] && full,
        })
      }
    }
  })

  test('ranking, posição e coorte dos pais: o perfil herda o degrau da conta', async () => {
    const closed = caseNamed('só a instituição')
    const open = caseNamed('instituição + Comunidade')
    const closedProfile = randomUUID()
    const openProfile = randomUUID()
    profileIds.push(closedProfile, openProfile)
    const at = now.toISOString()
    for (const [profile, account] of [
      [closedProfile, closed.accountId],
      [openProfile, open.accountId],
    ] as const) {
      await conn.sql`
        insert into members.gamification_profiles
          (id, user_id, account_id, audience, xp, streak_current, streak_best,
           last_activity_date, privileged, coin_balance, coins_earned_today,
           lifetime_coins_earned, streak_freezes, created_at, updated_at)
        values
          (${randomUUID()}, ${profile}, ${account}, 'kids', 50, 1, 1, '2026-11-29', false, 0, 0,
           0, 0, ${at}, ${at})`
    }
    await seedMonthlyBandXp(
      conn,
      [
        [closedProfile, 'kids', 50],
        [openProfile, 'kids', 50],
      ],
      at,
    )
    const page = await repo.listRanking({
      audience: 'kids',
      now,
      limit: 10,
      offset: 0,
      userIds: [closedProfile, openProfile],
    })
    expect(page.entries.map((entry) => entry.userId)).toEqual([openProfile])
    expect(await repo.getRanking(closedProfile, closed.accountId, 'kids', now)).toBeNull()
    expect(await repo.getRanking(openProfile, open.accountId, 'kids', now)).not.toBeNull()
    const closedRanks = await repo.rankProfiles(closed.accountId, [closedProfile], 'kids', now)
    expect(closedRanks.size).toBe(0)
    const openRanks = await repo.rankProfiles(open.accountId, [openProfile], 'kids', now)
    expect(openRanks.has(openProfile)).toBe(true)
  })

  test('snapshot antigo com SKU ou oferta que não é texto: o SQL concorda com o TypeScript', async () => {
    const at = now.toISOString()
    const institution: Pick<
      EntitlementState,
      'accessType' | 'sourceId' | 'courseRef' | 'snapshot'
    > = {
      accessType: 'all_kids_courses',
      sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}:vaga`,
      courseRef: null,
      snapshot: { sku: '', offerSlug: '' } as unknown as EntitlementState['snapshot'],
    }
    // Cada caso: a matrícula da instituição + uma matrícula legada com o snapshot estranho.
    const weird: { name: string; snapshot: unknown }[] = [
      {
        name: 'oferta numa lista',
        snapshot: { sku: 7, offerSlug: [`${CODE_PLAN_PRODUCT_SKU}-x`] },
      },
      { name: 'SKU num objeto', snapshot: { sku: { valor: CODE_PLAN_PRODUCT_SKU } } },
      { name: 'snapshot que nem é objeto', snapshot: `${CODE_PLAN_PRODUCT_SKU}-mensal` },
      {
        name: 'oferta do plano como texto',
        snapshot: { offerSlug: `${CODE_PLAN_PRODUCT_SKU}-6-meses` },
      },
    ]
    for (const c of weird) {
      const accountId = randomUUID()
      extraAccounts.push(accountId)
      for (const [row, snapshot] of [
        [institution, institution.snapshot],
        [{ accessType: 'download', sourceId: randomUUID(), courseRef: null }, c.snapshot],
      ] as const) {
        await conn.sql`
          insert into members.entitlements
            (id, version, user_id, product_id, product_kind, access_type, course_ref, snapshot,
             status, source_kind, source_id, granted_at, expires_at, idempotency_key, created_at,
             updated_at)
          values
            (${randomUUID()}, 0, ${accountId}, ${randomUUID()}, 'course', ${row.accessType}, null,
             ${JSON.stringify(snapshot)}::jsonb, 'active', 'manual', ${row.sourceId}, ${at}, null,
             ${randomUUID()}, ${at}, ${at})`
      }
      const legacy = {
        accessType: 'download' as const,
        sourceId: 'legado',
        courseRef: null,
        snapshot: c.snapshot as EntitlementState['snapshot'],
      }
      const full = familyTierOfEntitlements([institution, legacy]).fullPlan
      const inCohort = await repo.hasActiveAudienceAccess(accountId, 'kids', now)
      expect({ caso: c.name, inCohort }).toEqual({ caso: c.name, inCohort: full })
    }
  })
})

describe.skipIf(!testDatabaseUrl)(
  'ranking do mês por faixa (trilhas por faixa G1, SQL real)',
  () => {
    const now = new Date('2026-12-15T12:00:00.000Z')
    const at = now.toISOString()
    const lastMonth = '2026-11-20T12:00:00.000Z'
    const suffix = randomUUID().slice(0, 8)
    const courseId = randomUUID()
    const account = randomUUID()
    const people = {
      ana: { id: randomUUID(), band: 'explorador', now: 40, before: 500 },
      bia: { id: randomUUID(), band: 'explorador', now: 70, before: 0 },
      caio: { id: randomUUID(), band: 'inventor', now: 90, before: 0 },
      lia: { id: randomUUID(), band: 'faisca', now: 30, before: 0 },
      teo: { id: randomUUID(), band: 'faisca', now: 20, before: 0 },
    } as const
    const ids = Object.values(people).map((p) => p.id)
    let conn: DbConnection
    let repo: DrizzleGamificationRepository
    const month = {
      from: new Date('2026-12-01T03:00:00.000Z'),
      to: new Date('2027-01-01T03:00:00.000Z'),
    }
    const board = async (band: string | null) =>
      (
        await repo.listRanking({
          audience: 'kids',
          now,
          limit: 10,
          offset: 0,
          period: month,
          band: band as never,
        })
      ).entries.map((entry) => [entry.userId, entry.xp, entry.position])

    beforeAll(async () => {
      conn = createDbConnection(testDatabaseUrl as string)
      await conn.sql`create schema if not exists members`
      await ensureTables(conn)
      repo = new DrizzleGamificationRepository(conn.db)
      await conn.sql`
      insert into members.courses
        (id, slug, title, status, audience, level, track, sequential_lock, created_at, updated_at)
      values
        (${courseId}, ${`faixa-${suffix}`}, 'Faixa', 'published', 'kids', 'iniciante', '2d', true,
         ${at}, ${at})`
      await conn.sql`
      insert into members.entitlements
        (id, version, user_id, product_id, product_kind, access_type, course_ref, snapshot,
         status, source_kind, source_id, granted_at, expires_at, idempotency_key, created_at,
         updated_at)
      values
        (${randomUUID()}, 0, ${account}, ${randomUUID()}, 'course', 'course', ${`faixa-${suffix}`},
         ${JSON.stringify({ name: 'Faixa' })}::jsonb, 'active', 'manual', ${randomUUID()}, ${at},
         null, ${randomUUID()}, ${at}, ${at})`
      for (const person of Object.values(people)) {
        await conn.sql`
        insert into members.gamification_profiles
          (id, user_id, account_id, audience, xp, streak_current, streak_best,
           last_activity_date, privileged, coin_balance, coins_earned_today,
           lifetime_coins_earned, streak_freezes, created_at, updated_at)
        values
          (${randomUUID()}, ${person.id}, ${account}, 'kids', ${person.now + person.before}, 1, 1,
           '2026-12-15', false, 0, 0, 0, 0, ${at}, ${at})`
        await conn.sql`
        update members.learner_band_snapshots set band = ${person.band}, age_band = ${person.band}
        where profile_id = ${person.id}`
        for (const [amount, when] of [
          [person.now, at],
          [person.before, lastMonth],
        ] as const)
          if (amount > 0)
            await conn.sql`
            insert into members.xp_events
              (id, user_id, audience, source_type, source_id, amount, created_at)
            values
              (${randomUUID()}, ${person.id}, 'kids', 'lesson_complete', ${randomUUID()},
               ${amount}, ${when})`
      }
      // O Teo é da Faísca, mas os pais ligaram o ranking dele.
      await conn.sql`
      insert into members.parent_controls (user_id, account_id, ranking, updated_by, updated_at)
      values (${people.teo.id}, ${account}, true, ${account}, ${at})
      on conflict (user_id) do update set ranking = excluded.ranking`
    })

    afterAll(async () => {
      if (!conn) return
      await conn.sql`delete from members.parent_controls where user_id in ${conn.sql(ids)}`
      await conn.sql`delete from members.xp_events where user_id in ${conn.sql(ids)}`
      await conn.sql`delete from members.gamification_profiles where user_id in ${conn.sql(ids)}`
      await conn.sql`delete from members.entitlements where user_id = ${account}`
      await conn.sql`delete from members.courses where id = ${courseId}`
      await conn.close()
    })

    test('só o XP do mês, dentro da faixa pedida, com a posição da faixa', async () => {
      expect(await board('explorador')).toEqual([
        [people.bia.id, 70, 1],
        [people.ana.id, 40, 2],
      ])
      expect(await board('inventor')).toEqual([[people.caio.id, 90, 1]])
    })

    test('na Faísca só aparece quem os pais ligaram (o padrão da faixa é desligado)', async () => {
      expect(await board('faisca')).toEqual([[people.teo.id, 20, 1]])
      // Os pais voltam ao padrão (`null`): o Teo sai também.
      await conn.sql`update members.parent_controls set ranking = null where user_id = ${people.teo.id}`
      expect(await board('faisca')).toEqual([])
    })
  },
)
