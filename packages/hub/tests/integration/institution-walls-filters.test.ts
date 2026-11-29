import { beforeEach, describe, expect, test } from 'bun:test'
import { buildApp, jsonRequest } from '../helpers'
import {
  type Ctx,
  channelOf,
  createWall,
  json,
  kid,
  publishFree,
  seedCreatorsMural,
} from '../institution-walls'

/**
 * Os filtros do mural da escola (lote 17, seção 10.1): o ano (`grade`), "Os meus" (`mine=1`), os
 * anos com jogo no detalhe e, no mural da instituição, nada de "Mais jogados".
 */
describe('os filtros do mural da escola', () => {
  let ctx: Ctx
  let school: { institutionId: string; slug: string }
  let sixth: ReturnType<typeof kid>
  let seventh: ReturnType<typeof kid>
  let channelId: string

  beforeEach(async () => {
    ctx = buildApp()
    await seedCreatorsMural(ctx)
    school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
    sixth = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    seventh = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef7' }])
    for (const child of [sixth, seventh])
      expect((await publishFree(ctx, child.headers, school.slug)).status).toBe(200)
    channelId = channelOf(ctx, school.slug, 'anos-finais').id
  })

  const list = (query: string, headers = sixth.headers) =>
    ctx.app.handle(jsonRequest('GET', `/hub/channels/${channelId}/threads${query}`, { headers }))
  const grades = async (query: string) =>
    (await json<{ items: { authorGrade: string | null }[] }>(await list(query))).items.map(
      (t) => t.authorGrade,
    )

  test('o ano e "Os meus"', async () => {
    expect((await grades('')).sort()).toEqual(['ef6', 'ef7'])
    expect(await grades('?grade=ef7')).toEqual(['ef7'])
    expect(await grades('?grade=em1')).toEqual([])
    expect(await grades('?mine=1')).toEqual(['ef6'])
    expect((await list('?grade=xx')).status).toBe(400)
  })

  test('o detalhe traz os anos com jogo no canal da criança', async () => {
    const detail = await json<{ wall: { grades: string[]; segment: string } }>(
      await ctx.app.handle(
        jsonRequest('GET', `/hub/spaces/${school.slug}`, { headers: sixth.headers }),
      ),
    )
    expect(detail.wall).toMatchObject({ segment: 'anos-finais', grades: ['ef6', 'ef7'] })
  })

  test('sem "Mais jogados" no mural da instituição; o ano só na escola', async () => {
    const plays = await list('?sort=plays')
    expect(plays.status).toBe(400)
    expect((await json<{ error: { code: string } }>(plays)).error.code).toBe('VALIDATION_ERROR')
    expect((await list('?sort=recent')).status).toBe(200)
    const creators = channelOf(ctx, 'mural-dos-criadores', 'parede')
    ctx.members.communitiesByUser.set(
      sixth.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    const inCreators = await ctx.app.handle(
      jsonRequest('GET', `/hub/channels/${creators.id}/threads?grade=ef6`, {
        headers: sixth.headers,
      }),
    )
    expect(inCreators.status).toBe(400)
    const playsInCreators = await ctx.app.handle(
      jsonRequest('GET', `/hub/channels/${creators.id}/threads?sort=plays`, {
        headers: sixth.headers,
      }),
    )
    expect(playsInCreators.status).toBe(200)
  })
})
