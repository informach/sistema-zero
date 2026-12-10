import { beforeEach, describe, expect, test } from 'bun:test'
import { buildApp, jsonRequest } from '../helpers'
import {
  type Ctx,
  channelOf,
  createWall,
  expectAuthorityUnavailable,
  expectSpaceNotFound,
  json,
  kid,
  publishApprovedFree,
  seedCreatorsMural,
  seedWallGame,
  wallSnapshot,
} from '../institution-walls'

/**
 * Os filtros do mural da escola (lote 17, seção 10.1: o ano `grade`, "Os meus" `mine=1` e os anos
 * com jogo no detalhe) estão contidos com o mural: nenhuma combinação de filtro lê o canal da
 * escola nem revela os anos que têm jogo. No Mural dos Criadores os filtros seguem como sempre.
 */
describe('os filtros do mural da escola: contidos; os do Mural dos Criadores, como sempre', () => {
  let ctx: Ctx
  let school: { institutionId: string; slug: string }
  let sixth: ReturnType<typeof kid>
  let seventh: ReturnType<typeof kid>
  let channelId: string
  let creatorsChannelId: string
  let mine: string
  let theirs: string

  beforeEach(async () => {
    ctx = buildApp()
    await seedCreatorsMural(ctx)
    school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    sixth = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    seventh = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef7' }])
    // O que já estava no mural da escola antes da contenção: um jogo de cada ano.
    await seedWallGame(ctx, school.slug, 'anos-finais', sixth, {
      title: 'Jogo do sexto ano',
      authorGrade: 'ef6',
    })
    await seedWallGame(ctx, school.slug, 'anos-finais', seventh, {
      title: 'Jogo do sétimo ano',
      authorGrade: 'ef7',
    })
    channelId = channelOf(ctx, school.slug, 'anos-finais').id
    // E as duas crianças publicam no Mural dos Criadores (o mural do Sistema Zero).
    creatorsChannelId = channelOf(ctx, 'mural-dos-criadores', 'parede').id
    const ids: string[] = []
    for (const child of [sixth, seventh]) {
      ctx.members.communitiesByUser.set(
        child.accountId,
        new Set(['estudio-completo', 'mural-dos-criadores']),
      )
      const res = await publishApprovedFree(ctx, child.headers, 'mural-dos-criadores')
      expect(res.status).toBe(200)
      ids.push((await json<{ thread: { id: string } }>(res)).thread.id)
    }
    mine = ids[0] ?? ''
    theirs = ids[1] ?? ''
  })

  const list = (channel: string, query: string, headers = sixth.headers) =>
    ctx.app.handle(jsonRequest('GET', `/hub/channels/${channel}/threads${query}`, { headers }))
  const ids = async (query: string, headers = sixth.headers) =>
    (
      await json<{ items: { id: string }[] }>(await list(creatorsChannelId, query, headers))
    ).items.map((t) => t.id)

  test('o ano e "Os meus" não leem o canal da escola; "Os meus" segue valendo nos Criadores', async () => {
    const before = wallSnapshot(ctx)
    for (const child of [sixth, seventh])
      for (const query of ['', '?grade=ef6', '?grade=ef7', '?grade=em1', '?mine=1'])
        await expectAuthorityUnavailable(await list(channelId, query, child.headers))
    // O valor de ano inválido continua sendo erro de formato (400), sem tocar no mural.
    expect((await list(channelId, '?grade=xx')).status).toBe(400)
    expect(wallSnapshot(ctx)).toBe(before)
    // Mural dos Criadores: a lista inteira e "Os meus" de cada criança.
    expect((await ids('')).sort()).toEqual([mine, theirs].sort())
    expect(await ids('?mine=1')).toEqual([mine])
    expect(await ids('?mine=1', seventh.headers)).toEqual([theirs])
  })

  test('o detalhe da escola não revela os anos com jogo; o do Mural dos Criadores não tem anos', async () => {
    for (const child of [sixth, seventh]) {
      const detail = await ctx.app.handle(
        jsonRequest('GET', `/hub/spaces/${school.slug}`, { headers: child.headers }),
      )
      await expectSpaceNotFound(detail)
    }
    const creators = await json<{ wall: object }>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/spaces/mural-dos-criadores', { headers: sixth.headers }),
      ),
    )
    expect(creators.wall).toEqual({
      kind: 'criadores',
      institution: null,
      segment: null,
      grades: [],
      paused: false,
    })
  })

  test('nenhuma ordem lê o mural da instituição; nos Criadores, "Mais jogados" vale e o ano não existe', async () => {
    for (const query of ['?sort=plays', '?sort=recent', '?sort=activity'])
      await expectAuthorityUnavailable(await list(channelId, query))
    const inCreators = await list(creatorsChannelId, '?grade=ef6')
    expect(inCreators.status).toBe(400)
    expect((await json<{ error: { code: string; message: string } }>(inCreators)).error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'O filtro por ano só existe no mural da escola.',
    })
    const playsInCreators = await list(creatorsChannelId, '?sort=plays')
    expect(playsInCreators.status).toBe(200)
    expect(
      (await json<{ items: { id: string }[] }>(playsInCreators)).items.map((t) => t.id).sort(),
    ).toEqual([mine, theirs].sort())
  })
})
