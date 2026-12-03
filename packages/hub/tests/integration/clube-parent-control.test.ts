import { beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { adminHeaders, buildApp, jsonRequest } from '../helpers'
import { type Ctx, json, kidHeaders, seedCreatorsMural } from '../institution-walls'

/**
 * A chave dos pais do Clube no hub (lote 17, seção 7; regra adotada 71): desligada, fecha o Clube
 * dos Criadores Kids inteiro para a criança (ver e escrever, inclusive "Recados da equipe") e tira
 * o Clube do sino; a equipe passa; sem o campo do members vale ligada; com o members fora, a tela
 * diz que não conseguiu verificar.
 */
describe('a chave dos pais do Clube dos Criadores', () => {
  let ctx: Ctx
  let geral: string
  let recados: string
  let profileId: string
  let accountId: string
  let headers: Record<string, string>

  beforeEach(async () => {
    ctx = buildApp()
    const space = await ctx.repo.createSpace({
      slug: 'clube-dos-criadores',
      name: 'Clube dos Criadores',
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: {
        visibility: 'community_gated',
        courses: [],
        communities: ['clube-dos-criadores'],
        roles: [],
      },
      requiresApproval: true,
      teaserWhenLocked: true,
      status: 'active',
    })
    const base = {
      topic: null,
      accessConfig: null,
      requiresApproval: null,
      status: 'active' as const,
    }
    geral = (
      await ctx.repo.createChannel(space.id, {
        ...base,
        slug: 'geral',
        name: 'Geral',
        postingPolicy: 'members',
      })
    ).id
    recados = (
      await ctx.repo.createChannel(space.id, {
        ...base,
        slug: 'recados-da-equipe',
        name: 'Recados da equipe',
        postingPolicy: 'staff_only',
      })
    ).id
    profileId = randomUUID()
    accountId = randomUUID()
    ctx.members.communitiesByUser.set(accountId, new Set(['clube-dos-criadores']))
    headers = kidHeaders(ctx, profileId, accountId, [])
  })

  const get = (path: string, h = headers) =>
    ctx.app.handle(jsonRequest('GET', path, { headers: h }))

  async function approvedThread() {
    const created = await ctx.app.handle(
      jsonRequest('POST', `/hub/channels/${geral}/threads`, {
        headers,
        body: { title: 'Meu jogo', body: 'Olha o que eu fiz!' },
      }),
    )
    expect(created.status).toBe(201)
    const { id } = await json<{ id: string }>(created)
    await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${id}/approve`, { headers: adminHeaders() }),
    )
    return id
  }

  test('desligada: o teaser com lockReason, nada de ler nem escrever, e o Clube sai do sino', async () => {
    const threadId = await approvedThread()
    expect(
      (await json<{ items: { id: string }[] }>(await get('/hub/my-threads'))).items.map(
        (t) => t.id,
      ),
    ).toEqual([threadId])

    ctx.members.clubeByProfile.set(profileId, false)
    const detail = await get('/hub/spaces/clube-dos-criadores')
    expect(detail.status).toBe(200)
    expect(await json(detail)).toMatchObject({ locked: true, lockReason: 'parent' })
    expect((await get('/hub/spaces/clube-dos-criadores/channels')).status).toBe(403)
    for (const channel of [geral, recados])
      expect((await get(`/hub/channels/${channel}/threads`)).status).toBe(403)
    expect((await get(`/hub/threads/${threadId}`)).status).toBe(403)
    const write = await ctx.app.handle(
      jsonRequest('POST', `/hub/channels/${geral}/threads`, {
        headers,
        body: { title: 'Outro', body: 'Mais um' },
      }),
    )
    expect(write.status).toBe(403)
    expect((await json<{ items: unknown[] }>(await get('/hub/my-threads'))).items).toEqual([])
    // O access-check foi com o perfil (a chave é por criança).
    expect(ctx.members.profileCalls).toContain(profileId)
    // A lista de servidores mostra o Clube bloqueado (teaser), sem conteúdo.
    const listed = await json<{ items: { slug: string; locked: boolean }[] }>(
      await get('/hub/spaces?audience=kids'),
    )
    expect(listed.items).toMatchObject([{ slug: 'clube-dos-criadores', locked: true }])
  })

  test('ligada (ou sem o campo do members): o Clube de sempre', async () => {
    ctx.members.clubeByProfile.set(profileId, true)
    expect(await json(await get('/hub/spaces/clube-dos-criadores'))).toMatchObject({
      locked: false,
    })
    ctx.members.clubeByProfile.delete(profileId)
    const detail = await json<{ locked: boolean; lockReason?: string }>(
      await get('/hub/spaces/clube-dos-criadores'),
    )
    expect(detail.locked).toBe(false)
    expect(detail.lockReason).toBeUndefined()
    expect((await get(`/hub/channels/${geral}/threads`)).status).toBe(200)
  })

  test('o papel de equipe no token não fura a chave na sessão de estudo; a equipe passa na própria conta e a conta adulta não leva o perfil', async () => {
    ctx.members.clubeByProfile.set(profileId, false)
    // O privilégio vem do papel ATUAL da conta adulta atestada, nunca do cabeçalho de papel
    // dentro de uma sessão de perfil: ali vale a chave dos pais daquela criança.
    const staffInProfile = kidHeaders(ctx, profileId, accountId, [], {
      'x-auth-user-role': 'staff',
    })
    expect(await json(await get('/hub/spaces/clube-dos-criadores', staffInProfile))).toMatchObject({
      locked: true,
      lockReason: 'parent',
    })
    expect((await get('/hub/spaces/clube-dos-criadores/channels', staffInProfile)).status).toBe(403)
    expect((await get(`/hub/channels/${geral}/threads`, staffInProfile)).status).toBe(403)
    // A equipe, na sessão da própria conta, passa (sem perfil não há chave dos pais a conferir).
    const staff = adminHeaders({ 'x-auth-user-role': 'staff' })
    const detail = await json<{ locked: boolean; lockReason?: string }>(
      await get('/hub/spaces/clube-dos-criadores', staff),
    )
    expect(detail.locked).toBe(false)
    expect(detail.lockReason).toBeUndefined()
    expect((await get(`/hub/channels/${geral}/threads`, staff)).status).toBe(200)
    ctx.members.profileCalls = []
    const adult = { ...headers }
    delete adult['x-auth-kids-context']
    delete adult['x-auth-profile-name']
    delete adult['x-auth-account-id']
    await get('/hub/spaces/clube-dos-criadores', adult)
    expect(ctx.members.profileCalls).toEqual([])
  })

  test('o members fora: o detalhe diz que não conseguiu verificar (nunca abre)', async () => {
    ctx.members.failingProfiles.add(profileId)
    const detail = await get('/hub/spaces/clube-dos-criadores')
    expect(detail.status).toBe(503)
    expect((await json<{ error: { code: string } }>(detail)).error.code).toBe('ACCESS_UNAVAILABLE')
    expect((await get(`/hub/channels/${geral}/threads`)).status).toBe(403)
  })

  test('a chave dos pais fecha só o Clube; com a consulta da criança fora, nada abre até ela voltar', async () => {
    await seedCreatorsMural(ctx)
    ctx.members.communitiesByUser.set(
      accountId,
      new Set(['clube-dos-criadores', 'mural-dos-criadores']),
    )
    const listed = async () =>
      Object.fromEntries(
        (
          await json<{ items: { slug: string; locked: boolean }[] }>(
            await get('/hub/spaces?audience=kids'),
          )
        ).items.map((s) => [s.slug, s.locked]),
      )
    // A chave desligada fecha só o Clube: o Mural dos Criadores segue aberto na lista e no detalhe.
    ctx.members.clubeByProfile.set(profileId, false)
    expect(await listed()).toEqual({ 'clube-dos-criadores': true, 'mural-dos-criadores': false })
    expect(await json(await get('/hub/spaces/mural-dos-criadores'))).toMatchObject({
      locked: false,
    })
    // A licença e a chave dos pais vêm da MESMA consulta qualificada da criança. Com ela fora, a
    // lista fecha os dois (nunca abre por falta de resposta) e o detalhe diz que não conseguiu
    // verificar, sem confundir a falha com a decisão dos pais.
    ctx.members.failingProfiles.add(profileId)
    expect(await listed()).toEqual({ 'clube-dos-criadores': true, 'mural-dos-criadores': true })
    for (const slug of ['clube-dos-criadores', 'mural-dos-criadores']) {
      const detail = await get(`/hub/spaces/${slug}`)
      expect(detail.status).toBe(503)
      expect((await json<{ error: { code: string } }>(detail)).error.code).toBe(
        'ACCESS_UNAVAILABLE',
      )
    }
    // A consulta voltou: a chave desligada continua fechando só o Clube.
    ctx.members.failingProfiles.delete(profileId)
    expect(await listed()).toEqual({ 'clube-dos-criadores': true, 'mural-dos-criadores': false })
    expect(await json(await get('/hub/spaces/clube-dos-criadores'))).toMatchObject({
      locked: true,
      lockReason: 'parent',
    })
  })
})
