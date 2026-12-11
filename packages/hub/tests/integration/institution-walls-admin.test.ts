import { beforeEach, describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { adminHeaders, buildApp, jsonRequest, TEST_WEBHOOK_SECRET } from '../helpers'
import {
  type Ctx,
  createWall,
  expectAuthorityUnavailable,
  json,
  kid,
  publishApprovedFree,
  seedCreatorsMural,
  seedWallGame,
} from '../institution-walls'

/**
 * Fora do mural (lote 17, regra adotada 67): o perfil público não lista os jogos dos murais de
 * instituição, e o Admin do hub não muda o mural de uma instituição (409).
 */
describe('o mural da instituição fora do perfil público e do Admin do hub', () => {
  let ctx: Ctx
  let school: { institutionId: string; slug: string }

  beforeEach(async () => {
    ctx = buildApp()
    await seedCreatorsMural(ctx)
    school = await createWall(ctx, { kind: 'escola', name: 'Colégio Araucária' })
  })

  const signed = (path: string, body: unknown) => {
    const text = JSON.stringify(body)
    const ts = Math.floor(Date.now() / 1000)
    const sig = signHmac(
      TEST_WEBHOOK_SECRET,
      canonicalHmacMessage({ method: 'POST', path, body: text }),
      ts,
    )
    return new Request(`http://local${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${sig}` },
      body: text,
    })
  }

  test('o perfil público só lista os jogos do Mural dos Criadores; os jogos do próprio perfil, todos', async () => {
    const child = kid(ctx, () => [{ i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' }])
    ctx.members.communitiesByUser.set(
      child.accountId,
      new Set(['estudio-completo', 'mural-dos-criadores']),
    )
    expect(
      (await publishApprovedFree(ctx, child.headers, 'mural-dos-criadores', { title: 'No Mural' }))
        .status,
    ).toBe(200)
    // O mural da escola está contido: a publicação nova é recusada. O jogo "Na escola" é um que já
    // estava lá antes da contenção.
    await expectAuthorityUnavailable(
      await publishApprovedFree(ctx, child.headers, school.slug, { title: 'Recusado na escola' }),
    )
    await seedWallGame(ctx, school.slug, 'anos-finais', child, {
      title: 'Na escola',
      authorGrade: 'ef6',
    })
    const profile = await ctx.app.handle(
      signed('/hub/internal/showcase-by-author', { authorId: child.profileId }),
    )
    expect(profile.status).toBe(200)
    const { items } = await json<{ items: { title: string }[] }>(profile)
    expect(items.map((i) => i.title)).toEqual(['No Mural'])
    // A lista dos jogos da própria criança (Arquipélago) segue com os dois: é só dela, e o jogo
    // antigo da escola continua sendo dela. O recusado não existe em lugar nenhum.
    const mine = await json<{ jogos: { titulo: string }[] }>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/my-playable-showcase', { headers: child.headers }),
      ),
    )
    expect(mine.jogos.map((j) => j.titulo).sort()).toEqual(['Na escola', 'No Mural'])
    // Outra criança (até da mesma escola) não recebe nenhum dos dois nessa lista.
    const classmate = kid(ctx, () => [
      { i: school.institutionId, k: 'escola', r: 'aluno', g: 'ef6' },
    ])
    expect(
      await json(
        await ctx.app.handle(
          jsonRequest('GET', '/hub/my-playable-showcase', { headers: classmate.headers }),
        ),
      ),
    ).toEqual({ jogos: [] })
  })

  test('o Admin do hub não muda nem apaga o mural da instituição (409 INSTITUTION_WALL_MANAGED)', async () => {
    const space = ctx.repo.spaces.find((s) => s.slug === school.slug)
    const channel = ctx.repo.channels.find((c) => c.spaceId === space?.id)
    if (!space || !channel) throw new Error('mural não nasceu')
    const attempts = [
      jsonRequest('PATCH', `/hub/admin/spaces/${space.id}`, {
        headers: adminHeaders(),
        body: { name: 'Outro nome', version: space.version },
      }),
      jsonRequest('DELETE', `/hub/admin/spaces/${space.id}`, { headers: adminHeaders() }),
      jsonRequest('PATCH', `/hub/admin/channels/${channel.id}`, {
        headers: adminHeaders(),
        body: { name: 'Outro canal', version: channel.version },
      }),
      jsonRequest('DELETE', `/hub/admin/channels/${channel.id}`, { headers: adminHeaders() }),
      jsonRequest('POST', `/hub/admin/spaces/${space.id}/channels`, {
        headers: adminHeaders(),
        body: { slug: 'livre', name: 'Livre' },
      }),
    ]
    for (const request of attempts) {
      const res = await ctx.app.handle(request)
      expect(res.status).toBe(409)
      expect((await json<{ error: { code: string; message: string } }>(res)).error).toEqual({
        code: 'INSTITUTION_WALL_MANAGED',
        message: 'Este mural é da instituição: muda pelo Admin das instituições.',
      })
    }
    expect(ctx.repo.spaces.find((s) => s.id === space.id)?.name).toBe('Colégio Araucária')
    // O Admin continua listando o servidor (a fila de moderação mostra o nome da instituição).
    const list = await json<{ items: { slug: string; wallKind: string | null }[] }>(
      await ctx.app.handle(
        jsonRequest('GET', '/hub/admin/spaces?audience=kids', { headers: adminHeaders() }),
      ),
    )
    expect(list.items.find((s) => s.slug === school.slug)?.wallKind).toBe('instituicao')
  })
})
