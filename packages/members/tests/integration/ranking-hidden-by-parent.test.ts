import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * A chave dos pais "Deixar <nome> aparecer no ranking" (29/11/2026, Famílias e Escolas, lote 12).
 * Desligada: o perfil sai do ranking e da liga GERAIS para os outros (não aparece na lista de
 * ninguém e não ocupa posição), a própria criança recebe 403 `RANKING_HIDDEN_BY_PARENT` (recado
 * neutro na tela), e a posição some do perfil público, do "Meu perfil" e da área dos pais. O XP
 * continua contando. Ligar de novo devolve tudo.
 */
const TOKEN = 'internal-token-16-chars!!'
const NOW = new Date('2026-06-02T12:00:00.000Z')
const TODAY = '2026-06-02'
const WEEK = 'w:2026-06-01'
const PREV_WEEK = 'w:2026-05-25'

type Ctx = ReturnType<typeof buildApp>

function family() {
  const ctx = buildApp({ now: NOW, internalToken: TOKEN })
  const account = randomUUID()
  const hidden = randomUUID()
  const sibling = randomUUID()
  const otherAccount = randomUUID()
  const other = randomUUID()
  const course = seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
  for (const userId of [account, otherAccount])
    grantLifetime(ctx.entitlements, { userId, courseRef: course.slug })
  for (const [profile, owner] of [
    [hidden, account],
    [sibling, account],
    [other, otherAccount],
  ] as const) {
    ctx.kidsJourneySnapshots.owners.set(profile, owner)
    ctx.parentControlsRepo.admitKidsProfile(profile, owner)
  }
  return { ctx, account, hidden, sibling, otherAccount, other }
}

async function award(ctx: Ctx, userId: string, accountId: string, amount: number) {
  await ctx.gamification.award({
    userId,
    accountId,
    audience: 'kids',
    events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount, coins: 0 }],
    today: TODAY,
    now: NOW,
    privileged: false,
  })
}

function childHeaders(profileId: string, accountId: string) {
  return {
    'x-internal-token': TOKEN,
    'x-auth-user-id': profileId,
    'x-auth-account-id': accountId,
    'x-auth-kids-context': 'student',
  }
}

async function setRanking(ctx: Ctx, profileId: string, accountId: string, ranking: boolean) {
  const res = await ctx.app.handle(
    new Request(`http://local/members/parents/children/${profileId}/controls`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-auth-user-id': accountId,
        'x-auth-regular-session-id': '11111111-1111-4111-8111-111111111111',
      },
      body: JSON.stringify({ ranking }),
    }),
  )
  expect(res.status).toBe(200)
}

const get = (ctx: Ctx, path: string, headers: Record<string, string>) =>
  ctx.app.handle(new Request(`http://local${path}`, { headers }))
const json = (res: Response): Promise<any> => res.json()

const RANKING = '/members/gamification/ranking?audience=kids&limit=20'
const LEAGUE = '/members/gamification/league/me?audience=kids'

describe('chave dos pais: aparecer no ranking (lote 12)', () => {
  test('desligada: a própria criança recebe RANKING_HIDDEN_BY_PARENT e não entra na liga', async () => {
    const { ctx, account, hidden } = family()
    await award(ctx, hidden, account, 50)
    await setRanking(ctx, hidden, account, false)

    for (const path of [RANKING, LEAGUE]) {
      const res = await get(ctx, path, childHeaders(hidden, account))
      expect({ path, status: res.status }).toEqual({ path, status: 403 })
      expect((await json(res)).error.code).toBe('RANKING_HIDDEN_BY_PARENT')
    }
    expect(ctx.gamification.leagueMemberships).toHaveLength(0)

    // O XP e a gamificação continuam; só a posição some do "Meu perfil".
    const plain = await get(ctx, '/members/gamification/me?audience=kids', {
      ...childHeaders(hidden, account),
    })
    expect(plain.status).toBe(200)
    const me = await json(plain)
    expect(me.xp).toBe(50)
    expect(me.ranking).toBeUndefined()
    expect(me.parentControls.ranking).toBe(false)

    // Pedir a posição preserva a Jornada, com indisponibilidade explícita até a
    // coorte nativa ser conferida. Para a chave dos pais o que importa segue valendo: nenhuma
    // posição sai nessa resposta, com a chave desligada ou não.
    const withRanking = await get(ctx, '/members/gamification/me?audience=kids&ranking=true', {
      ...childHeaders(hidden, account),
    })
    expect(withRanking.status).toBe(200)
    const refused = await json(withRanking)
    expect(refused.rankingUnavailable).toBe(true)
    expect(refused.xp).toBe(me.xp)
    expect(refused.parentControls.ranking).toBe(false)
    expect(refused.ranking).toBeUndefined()
  })

  test('para os outros: some da lista, não ocupa posição e sai da liga da semana', async () => {
    const { ctx, account, hidden, sibling, otherAccount, other } = family()
    await award(ctx, hidden, account, 100)
    await award(ctx, sibling, account, 60)
    await award(ctx, other, otherAccount, 30)
    // O perfil já estava na liga desta semana antes de os pais desligarem.
    // A coorte da liga é por faixa (G1): os perfis do fake são do Construtor.
    for (const [userId, accountId] of [
      [hidden, account],
      [sibling, account],
    ] as const)
      await ctx.gamification.createLeagueMembership(
        userId,
        accountId,
        'kids',
        WEEK,
        'bronze',
        NOW,
        'construtor',
      )
    await setRanking(ctx, hidden, account, false)

    const ranking = await json(await get(ctx, RANKING, childHeaders(other, otherAccount)))
    expect(ranking.total).toBe(2)
    expect(ranking.items.map((i: { position: number; xp: number }) => [i.position, i.xp])).toEqual([
      [1, 60],
      [2, 30],
    ])
    expect(ranking.me).toMatchObject({ position: 2, isMe: true })

    const league = await json(await get(ctx, LEAGUE, childHeaders(other, otherAccount)))
    expect(league.entries.map((e: { weeklyXp: number }) => e.weeklyXp)).toEqual([60, 30])
    expect(league.myPosition).toBe(2)

    ctx.authProfiles.set(hidden, { firstName: 'Autor', public: true })
    ctx.authProfiles.set(sibling, { firstName: 'Autor', public: true })
    // Perfil público: sem posição para quem está fora; o irmão segue com a dele.
    const hiddenPublic = await json(
      await get(
        ctx,
        `/members/profiles/${hidden}/public?audience=kids`,
        childHeaders(other, otherAccount),
      ),
    )
    expect(hiddenPublic.xp).toBe(100)
    expect(hiddenPublic.ranking).toBeNull()
    const siblingPublic = await json(
      await get(
        ctx,
        `/members/profiles/${sibling}/public?audience=kids`,
        childHeaders(other, otherAccount),
      ),
    )
    expect(siblingPublic.ranking).toEqual({ position: 1, totalStudents: 2 })

    // Serviço V1 do cron; a rota parental atual não recebe este relatório financeiro.
    const stats = await ctx.legacyChildrenStats.execute(account, [hidden, sibling], {
      audience: 'kids',
    })
    const position = (id: string) =>
      stats.find((c: { profileId: string }) => c.profileId === id)?.rankingPosition
    expect(position(hidden)).toBeNull()
    expect(position(sibling)).toBe(1)
  })

  test('ligar de novo devolve a posição na hora, sem perder XP', async () => {
    const { ctx, account, hidden, otherAccount, other } = family()
    await award(ctx, hidden, account, 100)
    await award(ctx, other, otherAccount, 30)
    await setRanking(ctx, hidden, account, false)
    await setRanking(ctx, hidden, account, true)

    const own = await get(ctx, RANKING, childHeaders(hidden, account))
    expect(own.status).toBe(200)
    expect((await json(own)).me).toMatchObject({ position: 1, xp: 100, isMe: true })
    const others = await json(await get(ctx, RANKING, childHeaders(other, otherAccount)))
    expect(others.total).toBe(2)
  })

  test('só vale no Kids: a chave do perfil-padrão antigo (id = conta) não tira o adulto', async () => {
    const ctx = buildApp({ now: NOW, internalToken: TOKEN })
    const account = randomUUID()
    const course = seedSampleCourse(ctx.courses, 'curso-adulto', 'published', 'adult')
    grantLifetime(ctx.entitlements, { userId: account, courseRef: course.slug })
    await ctx.gamification.award({
      userId: account,
      accountId: account,
      audience: 'adult',
      events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 20, coins: 0 }],
      today: TODAY,
      now: NOW,
      privileged: false,
    })
    ctx.parentControlsRepo.admitKidsProfile(account, account)
    await setRanking(ctx, account, account, false)

    const res = await get(ctx, '/members/gamification/ranking?audience=adult&limit=20', {
      'x-internal-token': TOKEN,
      'x-auth-user-id': account,
    })
    expect(res.status).toBe(200)
    expect((await json(res)).me).toMatchObject({ position: 1, isMe: true })
  })

  test('a semana já fechada não muda quando os pais mexem na chave depois', async () => {
    const { ctx, account, hidden, sibling, otherAccount, other } = family()
    for (const [userId, accountId] of [
      [hidden, account],
      [sibling, account],
      [other, otherAccount],
    ] as const) {
      await award(ctx, userId, accountId, 10)
      for (const week of [PREV_WEEK, WEEK])
        await ctx.gamification.createLeagueMembership(
          userId,
          accountId,
          'kids',
          week,
          'bronze',
          NOW,
        )
    }
    const sorted = (ids: string[]) => [...ids].sort()
    const before = await ctx.gamification.listLeagueCohort('kids', PREV_WEEK, 'bronze', NOW)
    await setRanking(ctx, hidden, account, false)

    // A semana passada, refeita sob demanda pelo fechamento, segue com o mesmo tamanho.
    const after = await ctx.gamification.listLeagueCohort('kids', PREV_WEEK, 'bronze', NOW)
    expect(sorted(after)).toEqual(sorted(before))
    expect(after).toContain(hidden)
    // A semana corrente é a que a chave mexe.
    const current = await ctx.gamification.listLeagueCohort('kids', WEEK, 'bronze', NOW)
    expect(sorted(current)).toEqual(sorted([sibling, other]))
  })
})
