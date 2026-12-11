import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { DEFAULT_LEAGUE_TIER } from '../../src/domain/gamification/league'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Trilhas por faixa (G1): o ranking é o do mês e a liga é a da semana, os dois DENTRO da faixa de
 * quem vê; a chave dos pais segue o padrão da faixa (desligada na Faísca) até eles escolherem.
 */
const TOKEN = 'internal-token-16-chars!!'
const NOW = new Date('2026-06-15T12:00:00.000Z')
const LAST_MONTH = new Date('2026-05-20T12:00:00.000Z')

type Ctx = ReturnType<typeof buildApp>

function familias(bands: Record<string, AgeBand | null>) {
  const ctx = buildApp({ now: NOW, internalToken: TOKEN })
  const course = seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
  const people = Object.fromEntries(
    Object.entries(bands).map(([name, band]) => {
      const account = randomUUID()
      const profile = randomUUID()
      grantLifetime(ctx.entitlements, { userId: account, courseRef: course.slug })
      ctx.kidsJourneySnapshots.owners.set(profile, account)
      ctx.parentControlsRepo.admitKidsProfile(profile, account)
      ctx.gamification.learnerBands.set(profile, band)
      return [name, { account, profile }]
    }),
  )
  return { ctx, people }
}

async function award(
  ctx: Ctx,
  who: { profile: string; account: string },
  amount: number,
  now = NOW,
) {
  await ctx.gamification.award({
    userId: who.profile,
    accountId: who.account,
    audience: 'kids',
    events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount, coins: 0 }],
    today: now.toISOString().slice(0, 10),
    now,
    privileged: false,
  })
}

const headers = (who: { profile: string; account: string }) => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': who.profile,
  'x-auth-account-id': who.account,
  'x-auth-kids-context': 'student',
})
const get = (ctx: Ctx, path: string, who: { profile: string; account: string }) =>
  ctx.app.handle(new Request(`http://local${path}`, { headers: headers(who) }))
const json = (res: Response): Promise<any> => res.json()
const RANKING = '/members/gamification/ranking?audience=kids&limit=20'
const LEAGUE = '/members/gamification/league/me?audience=kids'

async function setRanking(
  ctx: Ctx,
  who: { profile: string; account: string },
  ranking: boolean | null,
) {
  const res = await ctx.app.handle(
    new Request(`http://local/members/parents/children/${who.profile}/controls`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': TOKEN,
        'x-auth-user-id': who.account,
        'x-auth-regular-session-id': '11111111-1111-4111-8111-111111111111',
      },
      body: JSON.stringify({ ranking }),
    }),
  )
  expect(res.status).toBe(200)
}

describe('ranking e liga por faixa (trilhas por faixa, G1)', () => {
  test('cada faixa vê só o próprio ranking do mês e a própria liga', async () => {
    const { ctx, people } = familias({
      ana: 'explorador',
      bia: 'explorador',
      caio: 'inventor',
    })
    await award(ctx, people.ana!, 40)
    await award(ctx, people.bia!, 70)
    await award(ctx, people.caio!, 90)

    const ana = await json(await get(ctx, RANKING, people.ana!))
    expect([ana.band, ana.monthKey, ana.total]).toEqual(['explorador', 'm:2026-06', 2])
    expect(ana.items.map((i: { xp: number }) => i.xp)).toEqual([70, 40])
    const caio = await json(await get(ctx, RANKING, people.caio!))
    expect([caio.band, caio.total, caio.me.position]).toEqual(['inventor', 1, 1])

    // A liga da semana: cada pessoa entra na coorte da faixa dela ao abrir a liga.
    for (const who of [people.bia!, people.caio!]) await get(ctx, LEAGUE, who)
    const ligaAna = await json(await get(ctx, LEAGUE, people.ana!))
    expect(ligaAna.band).toBe('explorador')
    expect(ligaAna.entries.map((e: { weeklyXp: number }) => e.weeklyXp)).toEqual([70, 40])
    const ligaCaio = await json(await get(ctx, LEAGUE, people.caio!))
    expect(ligaCaio.entries.map((e: { weeklyXp: number }) => e.weeklyXp)).toEqual([90])
    // A cor em volta do avatar é a divisão da liga da semana (G1), no ranking e na liga.
    expect(ligaAna.entries.map((e: { division: string | null }) => e.division)).toEqual([
      DEFAULT_LEAGUE_TIER,
      DEFAULT_LEAGUE_TIER,
    ])
    const depois = await json(await get(ctx, RANKING, people.ana!))
    expect(depois.items.map((i: { division: string | null }) => i.division)).toEqual([
      DEFAULT_LEAGUE_TIER,
      DEFAULT_LEAGUE_TIER,
    ])
    // Os pais desligam o ranking da Ana no meio da semana: a inscrição continua, a cor some
    // (no Clube e no Mural, que pintam o avatar pelo lote).
    await setRanking(ctx, people.ana!, false)
    const avatars = await json(
      await get(
        ctx,
        `/members/avatars?audience=kids&ids=${people.ana!.profile},${people.bia!.profile}`,
        people.bia!,
      ),
    )
    // Explorador consulta o próprio avatar; a regra de pares não abre o perfil alheio.
    expect(avatars.avatars[people.ana!.profile]).toBeUndefined()
    expect(avatars.avatars[people.bia!.profile].division).toBe(DEFAULT_LEAGUE_TIER)
  })

  test('o ranking é do mês: o XP do mês passado não conta', async () => {
    const { ctx, people } = familias({ ana: 'construtor', bia: 'construtor' })
    await award(ctx, people.ana!, 500, LAST_MONTH)
    await award(ctx, people.ana!, 10)
    await award(ctx, people.bia!, 20)
    const ranking = await json(await get(ctx, RANKING, people.ana!))
    expect(ranking.items.map((i: { xp: number }) => i.xp)).toEqual([20, 10])
  })

  test('na Faísca o ranking começa desligado; os pais ligam, e `null` volta ao padrão', async () => {
    const { ctx, people } = familias({ lia: 'faisca', teo: 'faisca' })
    await award(ctx, people.lia!, 30)
    await award(ctx, people.teo!, 50)
    const fora = await get(ctx, RANKING, people.lia!)
    expect(fora.status).toBe(403)
    expect((await json(fora)).error.code).toBe('RANKING_HIDDEN_BY_PARENT')

    await setRanking(ctx, people.lia!, true)
    await setRanking(ctx, people.teo!, true)
    const dentro = await json(await get(ctx, RANKING, people.lia!))
    expect(dentro.items.map((i: { xp: number }) => i.xp)).toEqual([50, 30])

    // O Teo volta ao padrão da Faísca: some da lista da Lia.
    await setRanking(ctx, people.teo!, null)
    const sozinha = await json(await get(ctx, RANKING, people.lia!))
    expect(sozinha.items.map((i: { xp: number }) => i.xp)).toEqual([30])
  })

  test('perfil público: a posição é a do mês na faixa, e quem está fora do ranking não a vê', async () => {
    const { ctx, people } = familias({
      ana: 'construtor',
      bia: 'construtor',
      caio: 'inventor',
      lia: 'faisca',
    })
    ctx.authProfiles.set(people.ana!.profile, { firstName: 'Ana', public: true })
    // A Bia tem mais XP na vida (o mês passado) e o Caio, de outra faixa, mais XP no mês: nenhum
    // dos dois passa a Ana, que lidera o mês na faixa dela (no ranking antigo, ela seria a 3ª).
    await award(ctx, people.bia!, 500, LAST_MONTH)
    await award(ctx, people.ana!, 80)
    await award(ctx, people.bia!, 70)
    await award(ctx, people.caio!, 200)
    const perfil = async (who: { profile: string; account: string }) =>
      json(
        await ctx.app.handle(
          new Request(`http://local/members/profiles/${people.ana!.profile}/public?audience=kids`, {
            headers: headers(who),
          }),
        ),
      )
    expect((await perfil(people.bia!)).ranking).toMatchObject({ position: 1, totalStudents: 2 })
    // A Lia é da Faísca (fora do ranking por padrão): não vê a posição de ninguém.
    expect((await perfil(people.lia!)).error.code).toBe('ACCESS_DENIED')
  })

  test('a Faísca de 5 anos numa turma Explorador: disputa na Explorador, mas fora sem os pais', async () => {
    const { ctx, people } = familias({ lia: 'explorador', ana: 'explorador', bia: 'explorador' })
    // A Lia está numa turma Explorador, mas a faixa da IDADE é a Faísca (decisão de 07/12/2026); a
    // Bia, também na turma, não tem data de nascimento.
    ctx.gamification.learnerAgeBands.set(people.lia!.profile, 'faisca')
    ctx.gamification.learnerAgeBands.set(people.bia!.profile, null)
    await award(ctx, people.lia!, 90)
    await award(ctx, people.ana!, 40)
    await award(ctx, people.bia!, 20)
    for (const who of [people.lia!, people.bia!]) {
      const fora = await get(ctx, RANKING, who)
      expect(fora.status).toBe(403)
      expect((await json(fora)).error.code).toBe('RANKING_HIDDEN_BY_PARENT')
      expect((await get(ctx, LEAGUE, who)).status).toBe(403)
    }
    // A Ana (7 anos) vê o ranking da Explorador sem a Lia nem a Bia.
    const ana = await json(await get(ctx, RANKING, people.ana!))
    expect(ana.items.map((i: { xp: number }) => i.xp)).toEqual([40])
    // Os pais da Lia ligam: ela entra no ranking da faixa da turma.
    await setRanking(ctx, people.lia!, true)
    const comLia = await json(await get(ctx, RANKING, people.ana!))
    expect(comLia.items.map((i: { xp: number }) => i.xp)).toEqual([90, 40])
  })

  test('sem faixa conhecida (sem data de nascimento nem turma), fora do ranking por padrão', async () => {
    const { ctx, people } = familias({ sem: null, ana: 'explorador' })
    await award(ctx, people.sem!, 30)
    const fora = await get(ctx, RANKING, people.sem!)
    expect(fora.status).toBe(403)
    expect((await json(fora)).error.code).toBe('RANKING_HIDDEN_BY_PARENT')
  })
})
