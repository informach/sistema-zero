import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { AdminShowcasePlaysSchema } from '@sistemazero/core/multiplayer/admin-rooms'
import type { Thread } from '../../src/domain/thread/thread'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'

/**
 * MP-48 (28/12/2026): a fila das publicações do Multiplayer no Admin lê, pelo `playId`, o estado
 * de revisão de cada post do Mural; aprovar e retirar são as ações que o Hub já tinha.
 */
async function setup(
  options: { withdrawn?: (notice: { playId: string; status: string }) => void } = {},
) {
  const ctx = buildApp({
    requireAdmin: true,
    ...(options.withdrawn ? { publications: { withdrawn: options.withdrawn } } : {}),
  })
  const space = await ctx.repo.createSpace({
    slug: CREATOR_SHOWCASE_SLUGS.kids,
    name: 'Mural',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: { visibility: 'public', courses: [], roles: [] },
    requiresApproval: true,
    teaserWhenLocked: true,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: 'parede',
    name: 'Parede',
    topic: null,
    accessConfig: null,
    postingPolicy: 'staff_only',
    requiresApproval: null,
    status: 'active',
  })
  const post = (playId: string, status: Thread['status']): Thread => {
    const now = new Date()
    const thread: Thread = {
      id: randomUUID(),
      version: 0,
      channelId: channel.id,
      authorId: randomUUID(),
      authorAccountId: null,
      title: 'Coleta na floresta',
      slug: randomUUID(),
      body: 'Meu jogo',
      isPinned: false,
      isLocked: false,
      status,
      commentCount: 0,
      isShowcase: true,
      authorDisplayName: 'Ana',
      authorPublic: false,
      coverImageUrl: null,
      playId,
      playsCount: 0,
      challengeKey: null,
      studioMeta: null,
      gameUpdatedAt: null,
      authorGrade: null,
      lastActivityAt: now,
      createdAt: now,
      editedAt: null,
    }
    ctx.threadRepo.threads.push(thread)
    return thread
  }
  return { ...ctx, post }
}

const read = (
  app: { handle(request: Request): Promise<Response> },
  query: string,
  headers = adminHeaders(),
) => app.handle(jsonRequest('GET', `/hub/admin/showcase-plays?${query}`, { headers }))

test('a equipe lê o estado de revisão de cada post pelo playId; só os pedidos', async () => {
  const ctx = await setup()
  const playA = randomUUID()
  const playB = randomUUID()
  const visible = ctx.post(playA, 'visible')
  const pending = ctx.post(playB, 'pending')
  ctx.post(randomUUID(), 'visible')
  const response = await read(ctx.app, `playIds=${playA},${playB.toUpperCase()}`)
  expect(response.status).toBe(200)
  const body = AdminShowcasePlaysSchema.parse(await response.json())
  expect(
    body.plays
      .map((play) => [play.playId, play.threadId, play.status, play.audience])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  ).toEqual(
    [
      [playA, visible.id, 'visible', 'kids'],
      [playB, pending.id, 'pending', 'kids'],
    ].sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  )
})

test('retirar pela rota que o Hub já tinha muda o estado que a fila lê e avisa as salas', async () => {
  const notices: { playId: string; status: string }[] = []
  const ctx = await setup({ withdrawn: (notice) => notices.push(notice) })
  const play = randomUUID()
  const visible = ctx.post(play, 'visible')
  const hidden = await ctx.app.handle(
    jsonRequest('POST', `/hub/admin/threads/${visible.id}/hide`, {
      headers: adminHeaders(),
      body: { reason: 'Jogo com conteúdo impróprio.' },
    }),
  )
  expect(hidden.status).toBe(200)
  const body = AdminShowcasePlaysSchema.parse(await (await read(ctx.app, `playIds=${play}`)).json())
  expect(body.plays.map((item) => item.status)).toEqual(['hidden'])
  // MP-25: o post de vitrine que saiu do ar avisa o serviço de salas.
  expect(notices).toEqual([{ playId: play, status: 'hidden' }])
})

test('sem papel da equipe ou com ids fora do contrato, nada é lido', async () => {
  const ctx = await setup()
  const play = randomUUID()
  ctx.post(play, 'visible')
  const customer = await read(ctx.app, `playIds=${play}`, studentHeaders(randomUUID()))
  expect(customer.status).toBe(403)
  for (const query of ['', 'playIds=nao-e-id', `playIds=${Array(101).fill(play).join(',')}`])
    expect((await read(ctx.app, query)).status).toBe(400)
})
