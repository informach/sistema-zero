import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { leaguePosition } from '../../src/domain/gamification/league'
import { monthBoundsUtc, weekBoundsUtc } from '../../src/domain/gamification/missions'
import { DrizzleAdminBandScoreboardReader } from '../../src/infrastructure/persistence/drizzle/admin-band-scoreboard.reader'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Trilhas por faixa (U4) no Postgres real, com todas as migrations: o placar da faixa para a equipe
 * ("XP e liga") devolve as MESMAS posições do ranking do mês por faixa que as crianças veem
 * (`listRanking` com `band` e `period`), mais quem está fora (a família ou o padrão da faixa), o
 * XP do período, o total, a divisão da liga da semana e as contagens. Opt-in por
 * `ACCESS_RIGHTS_TEST_DATABASE_URL`.
 */
describe.skipIf(!accessRightsDatabaseUrl)('o placar da faixa no Postgres', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  let connection: DbConnection
  let reader: DrizzleAdminBandScoreboardReader
  let repo: DrizzleGamificationRepository
  const NOW = new Date('2026-12-09T15:00:00.000Z') // quarta-feira em São Paulo
  const WEEK = 'w:2026-12-07'
  const MONTH = monthBoundsUtc('m:2026-12')
  const LAST_MONTH = '2026-11-20T15:00:00.000Z'
  const LAST_WEEK = '2026-12-02T15:00:00.000Z'
  const THIS_WEEK = '2026-12-08T15:00:00.000Z'
  const courseSlug = `placar-${randomUUID()}`

  interface Kid {
    profile: string
    account: string
  }
  const kid = (): Kid => ({ profile: randomUUID(), account: randomUUID() })
  const k = {
    duda: kid(), // Explorador, 1.320 no mês
    cometa: kid(), // Explorador, 1.180 no mês
    raio: kid(), // Explorador, 690 no mês, a família ligou
    empate: kid(), // Explorador, 690 no mês (empata com o Raio)
    lua: kid(), // Explorador, 810 no mês, a família desligou
    semMes: kid(), // Explorador, só XP do mês passado
    semAcesso: kid(), // Explorador, a conta sem matrícula
    equipe: kid(), // Explorador, perfil da equipe
    faisca: kid(), // Faísca sem escolha: fora pelo padrão
    faiscaLigada: kid(), // Faísca, a família ligou
    inventor: kid(), // outra faixa
  }

  async function seed(
    who: Kid,
    band: AgeBand,
    xp: readonly (readonly [amount: number, at: string])[],
    options: {
      ranking?: boolean | null
      entitled?: boolean
      privileged?: boolean
      /** Na turma: a faixa efetiva é a da turma (`band`) e esta é a da idade. */
      classAgeBand?: AgeBand | null
    } = {},
  ) {
    const db = connection.sql
    await db`insert into members.canonical_learner_profiles (profile_id, creator_account_snapshot_id, created_at)
      values (${who.profile}, ${who.account}, ${NOW.toISOString()})`
    if (options.entitled !== false)
      await db`insert into members.entitlements
        (id, user_id, product_id, product_kind, source_kind, source_id, access_type, course_ref, status,
          granted_at, idempotency_key, created_at, updated_at, snapshot)
        values (${randomUUID()}, ${who.account}, ${randomUUID()}, 'course', 'payment', ${`placar-${who.account}`},
          'course', ${courseSlug}, 'active', ${NOW.toISOString()}, ${`placar-${who.account}`},
          ${NOW.toISOString()}, ${NOW.toISOString()}, ${JSON.stringify({ name: 'Placar' })}::jsonb)`
    const total = xp.reduce((sum, [amount]) => sum + amount, 0)
    await db`insert into members.gamification_profiles
      (id, user_id, account_id, audience, xp, streak_current, streak_best, last_activity_date, privileged,
       coin_balance, coins_earned_today, lifetime_coins_earned, streak_freezes, created_at, updated_at)
      values (${randomUUID()}, ${who.profile}, ${who.account}, 'kids', ${total}, 1, 1, '2026-12-08',
        ${options.privileged === true}, 0, 0, 0, 0, ${NOW.toISOString()}, ${NOW.toISOString()})`
    for (const [amount, at] of xp)
      await db`insert into members.xp_events (id, user_id, audience, source_type, source_id, amount, created_at)
        values (${randomUUID()}, ${who.profile}, 'kids', 'lesson_complete', ${randomUUID()}, ${amount}, ${at})`
    if (options.classAgeBand === undefined)
      await db`insert into members.learner_band_snapshots (profile_id, band, source, age_band, computed_on, updated_at)
        values (${who.profile}, ${band}, 'age', ${band}, '2026-12-09', ${NOW.toISOString()})`
    else
      await db`insert into members.learner_band_snapshots (profile_id, band, source, age_band,
          active_institution_id, active_class_id, active_class_band, active_class_ends_on, computed_on, updated_at)
        values (${who.profile}, ${band}, 'class', ${options.classAgeBand}, ${randomUUID()}, ${randomUUID()},
          ${band}, '2027-12-15', '2026-12-09', ${NOW.toISOString()})`
    if (options.ranking !== undefined)
      await db`insert into members.parent_controls (user_id, ranking, updated_by, updated_at)
        values (${who.profile}, ${options.ranking}, ${who.account}, ${NOW.toISOString()})`
  }

  const join = (who: Kid, tier: string, band: AgeBand, weekKey = WEEK) =>
    connection.sql`insert into members.league_membership (id, user_id, account_id, audience, week_key, tier, band, created_at)
      values (${randomUUID()}, ${who.profile}, ${who.account}, 'kids', ${weekKey}, ${tier}, ${band}, ${NOW.toISOString()})`

  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    connection = database.connection
    reader = new DrizzleAdminBandScoreboardReader(connection.db)
    repo = new DrizzleGamificationRepository(connection.db)
    await connection.sql`insert into members.courses (id, slug, title, audience, status, created_at, updated_at)
      values (${randomUUID()}, ${courseSlug}, 'Placar', 'kids', 'published', now(), now())`
    await seed(k.duda, 'explorador', [
      [1000, THIS_WEEK],
      [320, LAST_WEEK],
      [8090, LAST_MONTH],
    ])
    await seed(k.cometa, 'explorador', [
      [1180, LAST_WEEK],
      [4845, LAST_MONTH],
    ])
    await seed(
      k.raio,
      'explorador',
      [
        [690, THIS_WEEK],
        [4130, LAST_MONTH],
      ],
      { ranking: true },
    )
    await seed(k.empate, 'explorador', [[690, LAST_WEEK]])
    await seed(
      k.lua,
      'explorador',
      [
        [810, THIS_WEEK],
        [4490, LAST_MONTH],
      ],
      { ranking: false },
    )
    await seed(k.semMes, 'explorador', [[300, LAST_MONTH]], { ranking: null })
    await seed(k.semAcesso, 'explorador', [[5000, THIS_WEEK]], { entitled: false })
    await seed(k.equipe, 'explorador', [[9000, THIS_WEEK]], { privileged: true })
    await seed(k.faisca, 'faisca', [[200, THIS_WEEK]])
    await seed(k.faiscaLigada, 'faisca', [[100, THIS_WEEK]], { ranking: true })
    await seed(k.inventor, 'inventor', [[7000, THIS_WEEK]])
    await join(k.duda, 'diamante', 'explorador')
    await join(k.cometa, 'ouro', 'explorador')
    await join(k.raio, 'ouro', 'explorador')
    // A Lua entrou na liga antes de a família desligar: a divisão não aparece.
    await join(k.lua, 'ouro', 'explorador')
    // A semana passada não conta como a liga desta semana.
    await join(k.empate, 'prata', 'explorador', 'w:2026-11-30')
  }, 120_000)

  afterAll(async () => {
    await database?.close()
  }, 30_000)

  test('as posições são as do ranking do mês por faixa; quem está fora vem sem posição', async () => {
    const page = await reader.scoreboard({
      band: 'explorador',
      kind: 'month',
      period: MONTH,
      weekKey: WEEK,
      now: NOW,
      limit: 50,
      offset: 0,
    })
    const children = await repo.listRanking({
      audience: 'kids',
      now: NOW,
      limit: 50,
      offset: 0,
      period: MONTH,
      band: 'explorador',
    })
    const ranked = page.rows.filter((row) => row.position !== null)
    expect(ranked.map((row) => [row.profileId, row.position, row.periodXp])).toEqual(
      children.entries.map((entry) => [entry.userId, entry.position, entry.xp]),
    )
    const name = new Map(Object.entries(k).map(([key, who]) => [who.profile, key]))
    const raio = ['raio', 3, 690, 4820, true, true, 'ouro']
    const empate = ['empate', 3, 690, 690, true, null, null]
    expect(
      page.rows.map((row) => [
        name.get(row.profileId),
        row.position,
        row.periodXp,
        row.totalXp,
        row.shown,
        row.parentChoice,
        row.division,
      ]),
    ).toEqual([
      ['duda', 1, 1320, 9410, true, null, 'diamante'],
      ['cometa', 2, 1180, 6025, true, null, 'ouro'],
      // Empate: a mesma posição (competition rank), na ordem do id como na lista das crianças.
      ...(k.raio.profile < k.empate.profile ? [raio, empate] : [empate, raio]),
      // Sem posição: primeiro quem tem mais XP no período.
      ['lua', null, 810, 5300, false, false, null],
      ['semMes', null, 0, 300, true, null, null],
    ])
    expect(page.counts).toEqual({
      inBand: 6,
      shown: 5,
      hiddenByFamily: 1,
      hiddenByBandDefault: 0,
      inLeague: 3,
      leagueDivisions: 2,
    })
    expect(page.rows.find((row) => row.profileId === k.raio.profile)?.lastActivityDate).toBe(
      '2026-12-08',
    )
  })

  test('a semana, a paginação e a Faísca (fora pelo padrão, a não ser que a família ligue)', async () => {
    const week = await reader.scoreboard({
      band: 'explorador',
      kind: 'week',
      period: weekBoundsUtc(WEEK),
      weekKey: WEEK,
      now: NOW,
      limit: 2,
      offset: 0,
    })
    // Na semana, a posição é a da liga, dentro da divisão (a divisão mais alta primeiro): a Duda é
    // a 1ª do Diamante; no Ouro, o Raio (690) é o 1º e o Cometa (sem XP na semana) o 2º.
    expect(
      week.rows.map((row) => [row.profileId, row.division, row.position, row.periodXp]),
    ).toEqual([
      [k.duda.profile, 'diamante', 1, 1000],
      [k.raio.profile, 'ouro', 1, 690],
    ])
    // A mesma régua do GetLeagueService: a coorte do Ouro da faixa e o XP da semana.
    const { from, to } = weekBoundsUtc(WEEK)
    const ouro = await repo.listLeagueCohort('kids', WEEK, 'ouro', NOW, 'explorador')
    const ouroXp = await repo.sumWeeklyXp('kids', ouro, from, to)
    expect(
      [k.raio, k.cometa].map((who) =>
        leaguePosition(who.profile, new Map(ouro.map((id) => [id, ouroXp.get(id) ?? 0]))),
      ),
    ).toEqual([1, 2])
    expect(week.counts.inBand).toBe(6)
    const second = await reader.scoreboard({
      band: 'explorador',
      kind: 'week',
      period: weekBoundsUtc(WEEK),
      weekKey: WEEK,
      now: NOW,
      limit: 2,
      offset: 2,
    })
    // Depois o Cometa (2º do Ouro) e, sem posição, a Lua (fora do ranking, 810 na semana).
    expect(second.rows.map((row) => [row.profileId, row.position, row.periodXp])).toEqual([
      [k.cometa.profile, 2, 0],
      [k.lua.profile, null, 810],
    ])

    const faisca = await reader.scoreboard({
      band: 'faisca',
      kind: 'month',
      period: MONTH,
      weekKey: WEEK,
      now: NOW,
      limit: 50,
      offset: 0,
    })
    expect(faisca.rows.map((row) => [row.profileId, row.position, row.shown])).toEqual([
      [k.faiscaLigada.profile, 1, true],
      [k.faisca.profile, null, false],
    ])
    expect(faisca.counts).toMatchObject({
      inBand: 2,
      shown: 1,
      hiddenByFamily: 0,
      hiddenByBandDefault: 1,
      inLeague: 0,
      leagueDivisions: 0,
    })
  })

  test('proteção do menor (07/12): na turma, o padrão do ranking é o da faixa da IDADE', async () => {
    // Uma turma Construtor: a Faísca de 5 anos (de antes da régua da escola), uma criança sem data
    // de nascimento, uma de 9 anos e uma Faísca que a família ligou.
    const turma = { pequena: kid(), semIdade: kid(), nove: kid(), ligada: kid() }
    await seed(turma.pequena, 'construtor', [[400, THIS_WEEK]], { classAgeBand: 'faisca' })
    await seed(turma.semIdade, 'construtor', [[300, THIS_WEEK]], { classAgeBand: null })
    await seed(turma.nove, 'construtor', [[200, THIS_WEEK]], { classAgeBand: 'construtor' })
    await seed(turma.ligada, 'construtor', [[100, THIS_WEEK]], {
      classAgeBand: 'faisca',
      ranking: true,
    })
    // O ranking que as crianças veem (SQL `shownInRanking`): só a de 9 anos e a ligada pelos pais.
    const children = await repo.listRanking({
      audience: 'kids',
      now: NOW,
      limit: 50,
      offset: 0,
      period: MONTH,
      band: 'construtor',
    })
    expect(children.entries.map((entry) => [entry.userId, entry.position])).toEqual([
      [turma.nove.profile, 1],
      [turma.ligada.profile, 2],
    ])
    const page = await reader.scoreboard({
      band: 'construtor',
      kind: 'month',
      period: MONTH,
      weekKey: WEEK,
      now: NOW,
      limit: 50,
      offset: 0,
    })
    const row = (who: Kid) => page.rows.find((item) => item.profileId === who.profile)
    expect([row(turma.pequena)?.shown, row(turma.pequena)?.rankingDefault]).toEqual([false, false])
    expect([row(turma.semIdade)?.shown, row(turma.semIdade)?.rankingDefault]).toEqual([
      false,
      false,
    ])
    expect([row(turma.nove)?.shown, row(turma.nove)?.rankingDefault]).toEqual([true, true])
    expect([row(turma.ligada)?.shown, row(turma.ligada)?.rankingDefault]).toEqual([true, false])
    expect(page.counts).toMatchObject({ inBand: 4, shown: 2, hiddenByBandDefault: 2 })
  })

  test('a ficha confere o registro canônico da criança (apagada = não existe)', async () => {
    expect(await reader.learnerExists(k.duda.profile)).toBe(true)
    expect(await reader.learnerExists(randomUUID())).toBe(false)
    const removida = randomUUID()
    await connection.sql`insert into members.canonical_learner_profiles (profile_id, creator_account_snapshot_id, created_at, deleted_at)
      values (${removida}, ${randomUUID()}, now(), now())`
    expect(await reader.learnerExists(removida)).toBe(false)
  })
})
