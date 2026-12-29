import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { TEAM_AUTHOR_LABEL } from '../../src/domain/identity/adult-author-name'
import { FakeAdultPublicIdentities } from '../fakes/adult-public-identities'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'

/** Apelido público do adulto (proposta Família): o Auth é a fonte; o primeiro nome nunca aparece. */
async function setup(nicknames = new FakeAdultPublicIdentities()) {
  const ctx = buildApp({ adultNicknames: nicknames })
  const space = await ctx.repo.createSpace({
    slug: `comunidade-${randomUUID().slice(0, 6)}`,
    name: 'Comunidade',
    description: null,
    iconUrl: null,
    audience: 'adult',
    accessConfig: { visibility: 'public', courses: [], roles: [] },
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: 'geral',
    name: 'Geral',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: null,
    status: 'active',
  })
  return { ctx, nicknames, channelId: channel.id }
}

const adult = (userId: string) => studentHeaders(userId, { 'x-auth-user-name': 'Mariana Souza' })

async function post(ctx: ReturnType<typeof buildApp>, channelId: string, userId: string) {
  return ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
      headers: adult(userId),
      body: { title: 'Ideia para jogo', body: 'Que tal um labirinto?' },
    }),
  )
}

async function list(ctx: ReturnType<typeof buildApp>, channelId: string, userId: string) {
  const response = await ctx.app.handle(
    jsonRequest('GET', `/hub/channels/${channelId}/threads`, { headers: adult(userId) }),
  )
  return ((await response.json()) as { items: Array<{ authorDisplayName: string | null }> }).items
}

describe('apelido público do adulto', () => {
  test('sem apelido não publica; com apelido o post leva o apelido, nunca o primeiro nome', async () => {
    const { ctx, nicknames, channelId } = await setup()
    const userId = randomUUID()
    nicknames.set(userId, null)

    const refused = await post(ctx, channelId, userId)
    expect(refused.status).toBe(409)
    expect(await refused.json()).toMatchObject({
      error: {
        code: 'ADULT_NICKNAME_REQUIRED',
        message: 'Escolha seu apelido em Minha família antes de publicar.',
      },
    })
    expect(ctx.threadRepo.threads).toHaveLength(0)

    nicknames.set(userId, 'Mari Criadora')
    const created = await post(ctx, channelId, userId)
    expect(created.status).toBe(201)
    expect(((await created.json()) as { authorDisplayName: string }).authorDisplayName).toBe(
      'Mari Criadora',
    )
    expect(ctx.threadRepo.threads[0]?.authorDisplayName).toBe('Mari Criadora')
    expect(JSON.stringify(await list(ctx, channelId, userId))).not.toContain('Mariana')
  })

  test('a leitura mostra o apelido ATUAL; moderado ou fonte fora do ar vira Criador(a)', async () => {
    const { ctx, nicknames, channelId } = await setup()
    const userId = randomUUID()
    nicknames.set(userId, 'Mari Criadora')
    expect((await post(ctx, channelId, userId)).status).toBe(201)

    nicknames.set(userId, 'Mari dos Jogos')
    expect((await list(ctx, channelId, userId))[0]?.authorDisplayName).toBe('Mari dos Jogos')

    nicknames.moderate(userId)
    expect((await list(ctx, channelId, userId))[0]?.authorDisplayName).toBe('Criador(a)')

    nicknames.set(userId, 'Mari dos Jogos')
    nicknames.fail = true
    expect((await list(ctx, channelId, userId))[0]?.authorDisplayName).toBe('Criador(a)')
    // Fora do ar ninguém publica sem a prova do apelido.
    expect((await post(ctx, channelId, userId)).status).toBe(503)
  })

  test('post antigo com o primeiro nome no snapshot não volta a mostrá-lo', async () => {
    const { ctx, nicknames, channelId } = await setup()
    const userId = randomUUID()
    expect((await post(ctx, channelId, userId)).status).toBe(201)
    const thread = ctx.threadRepo.threads[0]
    if (!thread) throw new Error('post ausente')
    thread.authorDisplayName = 'Mariana'
    nicknames.set(userId, null)
    expect((await list(ctx, channelId, userId))[0]?.authorDisplayName).toBe('Criador(a)')
  })

  test('equipe sem apelido assina como a equipe; com apelido, pelo apelido', async () => {
    const { ctx, nicknames, channelId } = await setup()
    const staff = adminHeaders()
    const staffId = staff['x-auth-user-id'] as string
    nicknames.set(staffId, null)
    const created = await ctx.app.handle(
      jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
        headers: staff,
        body: { title: 'Aviso', body: 'Novidade na Comunidade.' },
      }),
    )
    expect(created.status).toBe(201)
    expect(((await created.json()) as { authorDisplayName: string }).authorDisplayName).toBe(
      TEAM_AUTHOR_LABEL,
    )
    expect((await list(ctx, channelId, randomUUID()))[0]?.authorDisplayName).toBe(TEAM_AUTHOR_LABEL)
    nicknames.moderate(staffId)
    expect((await list(ctx, channelId, randomUUID()))[0]?.authorDisplayName).toBe('Criador(a)')
  })

  test('comentário segue a mesma régua e o perfil infantil não consulta o apelido adulto', async () => {
    const { ctx, nicknames, channelId } = await setup()
    const author = randomUUID()
    expect((await post(ctx, channelId, author)).status).toBe(201)
    const threadId = ctx.threadRepo.threads[0]?.id
    const commenter = randomUUID()
    nicknames.set(commenter, null)
    const refused = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
        headers: adult(commenter),
        body: { body: 'Gostei!' },
      }),
    )
    expect(refused.status).toBe(409)
    nicknames.calls = []
    nicknames.set(commenter, 'Leo Pai')
    const created = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
        headers: adult(commenter),
        body: { body: 'Gostei!' },
      }),
    )
    expect(created.status).toBe(201)
    expect(((await created.json()) as { authorDisplayName: string }).authorDisplayName).toBe(
      'Leo Pai',
    )
    expect(nicknames.calls.flat()).toContain(commenter)
  })
})
