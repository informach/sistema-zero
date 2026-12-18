import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessConfig } from '../../src/domain/access/access-config'
import {
  adminHeaders,
  buildApp,
  jsonRequest,
  publishApprovedStudioRequest,
  studentHeaders,
} from '../helpers'

// Achados 1 e 2 do Hub: o jogo do Estúdio livre e da oficina guarda quem publicou (a sessão de
// agora), e o autor do jogo escondido consegue pedir revisão.
const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }
const INTERNAL = 'showcase-internal-token-0001'
const STANDALONE = '/hub/internal/showcase-thread-studio-standalone'

async function setup() {
  const ctx = buildApp({ fixturePersonalBand: 'construtor', internalToken: INTERNAL })
  const space = await ctx.repo.createSpace({
    slug: 'mural-dos-criadores',
    name: 'Mural dos Criadores',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: PUBLIC,
    requiresApproval: false,
    teaserWhenLocked: true,
    status: 'active',
  })
  await ctx.repo.createChannel(space.id, {
    slug: 'parede',
    name: 'Parede',
    topic: null,
    accessConfig: null,
    postingPolicy: 'staff_only',
    requiresApproval: null,
    status: 'active',
  })
  return ctx
}

const child = (id: string) =>
  studentHeaders(id, {
    'x-internal-token': INTERNAL,
    'x-auth-kids-context': 'student',
    'x-auth-account-id': id,
    'x-auth-profile-name': 'Sofia',
  })

describe('achados 1 e 2: o autor do jogo do Estúdio livre', () => {
  test('o tópico nasce vinculado a quem publicou; escondido, só o autor pede revisão', async () => {
    const ctx = await setup()
    const accountId = randomUUID()
    ctx.members.communitiesByUser.set(accountId, new Set(['estudio-completo']))
    const res = await publishApprovedStudioRequest(
      ctx.app,
      jsonRequest('POST', STANDALONE, {
        headers: child(accountId),
        body: {
          spaceSlug: 'mural-dos-criadores',
          title: 'Meu jogo livre',
          description: 'Fiz no Estúdio Completo!',
          coverImageUrl: 'https://cdn.example.com/capa.png',
          playId: randomUUID(),
          clientIdempotencyKey: randomUUID(),
        },
      }),
    )
    expect(res.status).toBe(200)
    const { thread } = (await res.json()) as { thread: { id: string } }
    const stored = ctx.threadRepo.threads.find((item) => item.id === thread.id)
    expect(stored?.authorSubject).toMatchObject({ subjectId: accountId })
    const hide = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${thread.id}/hide`, {
        headers: adminHeaders({ 'x-internal-token': INTERNAL }),
      }),
    )
    expect(hide.status).toBe(200)
    // Outra pessoa não pede revisão do que não é dela.
    const stranger = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/appeal`, {
        headers: child(randomUUID()),
        body: { message: 'volta' },
      }),
    )
    expect(stranger.status).toBe(404)
    const appeal = await ctx.app.handle(
      jsonRequest('POST', `/hub/threads/${thread.id}/appeal`, {
        headers: child(accountId),
        body: { message: 'É o meu jogo de corrida, não tem nada errado.' },
      }),
    )
    expect(appeal.status).toBe(200)
  })
})

test('só a equipe autenticada publica um jogo oficial e a conversa fica na faixa de origem', async () => {
  const ctx = await setup()
  const res = await publishApprovedStudioRequest(
    ctx.app,
    jsonRequest('POST', STANDALONE, {
      headers: adminHeaders({ 'x-internal-token': INTERNAL }),
      body: {
        spaceSlug: 'mural-dos-criadores',
        title: 'Ilha',
        description: 'Projeto da equipe',
        coverImageUrl: 'https://cdn.example.com/capa.png',
        playId: randomUUID(),
        clientIdempotencyKey: randomUUID(),
        studioMeta: { pro: false, extensions: [] },
      },
    }),
  )
  expect(res.status).toBe(200)
  const { thread } = (await res.json()) as {
    thread: import('../../src/application/mappers/thread-views').ThreadView
  }
  expect(thread.isTeamGame).toBe(true)
  expect(thread.studioMeta).toEqual({ pro: false, extensions: [] })
  const headers = child(randomUUID())
  const page = await ctx.app.handle(
    jsonRequest('GET', `/hub/channels/${thread.channelId}/threads?origin=team`, { headers }),
  )
  expect(page.status).toBe(200)
  expect(((await page.json()) as { items: unknown[] }).items).toMatchObject([
    {
      id: thread.id,
      gameOnly: true,
      isTeamGame: true,
      body: '',
      authorPublic: false,
      commentCount: 0,
      reactions: [],
      attachments: [],
    },
  ])
  expect(
    (await ctx.app.handle(jsonRequest('GET', `/hub/threads/${thread.id}`, { headers }))).status,
  ).toBe(404)
  const other = await ctx.app.handle(
    jsonRequest('GET', `/hub/channels/${thread.channelId}/threads?origin=community`, { headers }),
  )
  expect(((await other.json()) as { items: unknown[] }).items).toEqual([])
})
