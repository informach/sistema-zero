import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { and, eq } from 'drizzle-orm'
import { bandGiftSourceId } from '../../src/domain/learner-band/band-celebration'
import type { AwardXpEventInput } from '../../src/domain/ports/gamification-repository.port'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  DrizzleGamificationRepository,
  grantBandGiftOn,
} from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import {
  coinEvents,
  gamificationProfiles,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (G2) no Postgres real, com todas as migrations (inclusive a 0297): os prêmios
 * de trilha disparados pela conclusão no próprio award (trilha completa da faixa, de faixa anterior
 * e livre; a da faixa à frente não; o item feito como desafio rende de novo o que rendeu) e o
 * presente da faixa nova (uma vez por faixa, fora do teto). Opt-in por
 * `ACCESS_RIGHTS_TEST_DATABASE_URL`.
 */
describe.skipIf(!accessRightsDatabaseUrl)('os prêmios das trilhas no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let connection: DbConnection
  let repo: DrizzleGamificationRepository
  const NOW = new Date('2026-12-07T15:00:00.000Z')
  const TODAY = '2026-12-07'

  /** Um curso do Kids no ar, com um módulo, uma aula e um bloco (o quiz). */
  interface Course {
    id: string
    moduleId: string
    lessonId: string
    blockId: string
  }
  const course = (): Course => ({
    id: randomUUID(),
    moduleId: randomUUID(),
    lessonId: randomUUID(),
    blockId: randomUUID(),
  })
  const c = {
    um: course(),
    dois: course(),
    desafio: course(),
    comum: course(),
    revisao: course(),
  }
  const t = {
    explorador: randomUUID(),
    construtor: randomUUID(),
    livre: randomUUID(),
    inventor: randomUUID(),
    faisca: randomUUID(),
  }

  async function insertCourse(db: DbConnection, item: Course) {
    await db.sql`
      insert into members.courses (id, slug, title, audience, status, created_at, updated_at)
      values (${item.id}, ${`c-${item.id}`}, 'Curso', 'kids', 'published', now(), now())`
    await db.sql`
      insert into members.modules (id, course_id, title, created_at, updated_at)
      values (${item.moduleId}, ${item.id}, 'Mundo', now(), now())`
    await db.sql`
      insert into members.lessons (id, module_id, course_id, slug, title, sort_order, is_published, created_at, updated_at)
      values (${item.lessonId}, ${item.moduleId}, ${item.id}, 'fase-1', 'Fase', 0, true, now(), now())`
    await db.sql`
      insert into members.lesson_blocks (id, lesson_id, kind, sort_order, content, content_revision)
      values (${item.blockId}, ${item.lessonId}, 'rich_text', 0, ${JSON.stringify({ kind: 'rich_text', html: '<p>Oi</p>' })}::jsonb, 'r1')`
  }

  async function insertTrack(
    db: DbConnection,
    id: string,
    band: AgeBand | null,
    items: readonly (readonly [Course, boolean])[],
    next: string | null = null,
  ) {
    await db.sql`
      insert into members.editorial_tracks
        (id, name, objective, audience, age_band, next_track_id, status, created_by_user_id)
      values (${id}, ${`Trilha ${band ?? 'livre'}`}, 'Uma trilha para provar os prêmios.', 'kids',
        ${band}, ${next}, 'published', ${randomUUID()})`
    for (const [position, [item, challenge]] of items.entries())
      await db.sql`
        insert into members.editorial_track_items (track_id, kind, course_id, position, challenge)
        values (${id}, 'course', ${item.id}, ${position}, ${challenge})`
  }

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    repo = new DrizzleGamificationRepository(connection.db)
    for (const item of Object.values(c)) await insertCourse(connection, item)
    // A trilha seguinte primeiro (a chave da trilha seguinte).
    await insertTrack(connection, t.construtor, 'construtor', [
      [c.desafio, true],
      [c.comum, false],
    ])
    await insertTrack(
      connection,
      t.explorador,
      'explorador',
      [
        [c.um, false],
        [c.dois, false],
      ],
      t.construtor,
    )
    await insertTrack(connection, t.livre, null, [[c.um, false]])
    await insertTrack(connection, t.inventor, 'inventor', [[c.um, false]])
    await insertTrack(connection, t.faisca, 'faisca', [[c.revisao, false]])
  }, 180_000)

  afterAll(async () => {
    await database?.close()
  })

  /** Uma criança do Explorador (o retrato guardado). */
  async function explorer() {
    const kid = { userId: randomUUID(), accountId: randomUUID() }
    await connection.sql`
      insert into members.learner_band_snapshots (profile_id, band, source, celebrated_band, computed_on, updated_at)
      values (${kid.userId}, 'explorador', 'age', 'explorador', ${TODAY}, ${NOW.toISOString()})`
    return kid
  }

  /** A aula, o quiz e a conclusão do curso, como a conclusão nativa da aula manda. */
  const finish = (item: Course): AwardXpEventInput[] => [
    { sourceType: 'lesson_complete', sourceId: item.lessonId, amount: 10, coins: 5 },
    { sourceType: 'quiz_passed', sourceId: item.blockId, amount: 25, coins: 12 },
    { sourceType: 'course_complete', sourceId: item.id, amount: 0 },
  ]

  const award = (kid: { userId: string; accountId: string }, events: AwardXpEventInput[]) =>
    repo.award({
      userId: kid.userId,
      accountId: kid.accountId,
      audience: 'kids',
      events,
      today: TODAY,
      now: NOW,
      privileged: false,
    })

  const ledger = async (userId: string) =>
    (
      await connection.db
        .select({
          sourceType: xpEvents.sourceType,
          sourceId: xpEvents.sourceId,
          amount: xpEvents.amount,
        })
        .from(xpEvents)
        .where(eq(xpEvents.userId, userId))
    ).filter((row) => ['track_complete', 'challenge_bonus'].includes(row.sourceType))

  test('trilha completa: a livre e a da faixa quando o último item termina; a da faixa à frente, não', async () => {
    const kid = await explorer()
    const first = await award(kid, finish(c.um))
    // O curso um sozinho completa a livre (só ele) e não a do Explorador; a do Inventor está à frente.
    expect(first.newEvents.filter((e) => e.sourceType === 'track_complete')).toEqual([
      { sourceType: 'track_complete', sourceId: t.livre, amount: 100 },
    ])
    expect(first.xpAwarded).toBe(10 + 25 + 100)
    expect(first.coinsAwarded).toBe(5 + 12 + 60)
    await award(kid, finish(c.dois))
    expect((await ledger(kid.userId)).map((row) => row.sourceId).sort()).toEqual(
      [t.livre, t.explorador].sort(),
    )
    // Concluir de novo não premia de novo.
    const again = await award(kid, finish(c.dois))
    expect(again.newEvents).toEqual([])
    const [profile] = await connection.db
      .select()
      .from(gamificationProfiles)
      .where(eq(gamificationProfiles.userId, kid.userId))
    expect(profile?.xp).toBe(2 * 35 + 2 * 100)
  })

  test('a trilha de faixa anterior também vale', async () => {
    const kid = await explorer()
    await award(kid, finish(c.revisao))
    expect(await ledger(kid.userId)).toEqual([
      { sourceType: 'track_complete', sourceId: t.faisca, amount: 100 },
    ])
  })

  test('desafio: o item marcado na trilha seguinte rende de novo o que rendeu; o não marcado, não', async () => {
    const kid = await explorer()
    const done = await award(kid, finish(c.desafio))
    expect(done.newEvents.filter((e) => e.sourceType === 'challenge_bonus')).toEqual([
      { sourceType: 'challenge_bonus', sourceId: c.desafio.id, amount: 35 },
    ])
    const coins = await connection.db
      .select({ amount: coinEvents.amount })
      .from(coinEvents)
      .where(
        and(
          eq(coinEvents.userId, kid.userId),
          eq(coinEvents.sourceType, 'challenge_bonus'),
          eq(coinEvents.sourceId, c.desafio.id),
        ),
      )
    expect(coins).toEqual([{ amount: 17 }])
    // A trilha do Construtor (à frente) não fica completa nem com os dois itens feitos.
    await award(kid, finish(c.comum))
    expect((await ledger(kid.userId)).map((row) => row.sourceType)).toEqual(['challenge_bonus'])
  })

  test('quem já é da faixa do desafio não ganha o dobro', async () => {
    const kid = await explorer()
    await connection.sql`
      update members.learner_band_snapshots set band = 'construtor', celebrated_band = 'construtor'
      where profile_id = ${kid.userId}`
    await award(kid, finish(c.desafio))
    expect((await ledger(kid.userId)).map((row) => row.sourceType)).toEqual([])
    // Agora a trilha do Construtor é a dela: o segundo item a completa.
    await award(kid, finish(c.comum))
    expect(await ledger(kid.userId)).toEqual([
      { sourceType: 'track_complete', sourceId: t.construtor, amount: 100 },
    ])
  })

  test('presente da faixa nova: 100 moedas sem XP, fora do teto, uma vez por faixa', async () => {
    const kid = await explorer()
    // O teto do dia já cheio não corta o presente.
    await connection.sql`
      insert into members.gamification_profiles
        (id, user_id, account_id, audience, xp, coin_balance, coins_earned_today, coins_earned_date,
         lifetime_coins_earned, created_at, updated_at)
      values (${randomUUID()}, ${kid.userId}, ${kid.accountId}, 'kids', 40, 100, 100, ${TODAY}, 100,
        ${NOW.toISOString()}, ${NOW.toISOString()})`
    const give = () =>
      connection.db.transaction((tx) =>
        grantBandGiftOn(tx, {
          userId: kid.userId,
          accountId: kid.accountId,
          sourceId: bandGiftSourceId('construtor'),
          amount: 100,
          now: NOW,
        }),
      )
    expect(await give()).toBe(100)
    expect(await give()).toBe(0)
    const [profile] = await connection.db
      .select()
      .from(gamificationProfiles)
      .where(eq(gamificationProfiles.userId, kid.userId))
    expect([
      profile?.xp,
      profile?.coinBalance,
      profile?.coinsEarnedToday,
      profile?.lifetimeCoinsEarned,
    ]).toEqual([40, 200, 100, 200])
    // A criança sem perfil ainda ganha o perfil com o presente.
    const nova = await explorer()
    const granted = await connection.db.transaction((tx) =>
      grantBandGiftOn(tx, {
        userId: nova.userId,
        accountId: nova.accountId,
        sourceId: bandGiftSourceId('construtor'),
        amount: 100,
        now: NOW,
      }),
    )
    expect(granted).toBe(100)
    const [criado] = await connection.db
      .select()
      .from(gamificationProfiles)
      .where(eq(gamificationProfiles.userId, nova.userId))
    expect([criado?.xp, criado?.coinBalance, criado?.accountId]).toEqual([0, 100, nova.accountId])
  })

  test('o retrato só guarda a celebração inteira (faixa, quando e por quê)', async () => {
    const kid = await explorer()
    const failure = await connection.sql`
      update members.learner_band_snapshots set celebrated_source = 'age'
      where profile_id = ${kid.userId}`.then(
      () => null,
      (error: Error) => error.message,
    )
    expect(failure).toContain('learner_band_snapshots_celebration_check')
    await connection.sql`
      update members.learner_band_snapshots
      set celebrated_band = 'construtor', celebrated_source = 'age', celebrated_at = now()
      where profile_id = ${kid.userId}`
  })
})
