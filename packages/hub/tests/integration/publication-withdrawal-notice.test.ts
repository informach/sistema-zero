import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessConfig } from '../../src/domain/access/access-config'
import type { PublicationWithdrawalNotifier } from '../../src/domain/ports/publication-withdrawal-notifier.port'
import {
  adminHeaders,
  buildApp,
  jsonRequest,
  learnerHeaders,
  postApprovedThreadRequest,
} from '../helpers'

// MP-25: quando a moderação tira do ar um post de vitrine do Estúdio (com `playId`), o Hub avisa o
// Multiplayer para as salas daquela publicação conferirem já. Post comum não avisa nada.

const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }

function spy() {
  const notices: { playId: string; status: string }[] = []
  const publications: PublicationWithdrawalNotifier = {
    withdrawn: (input) => {
      notices.push(input)
    },
  }
  return { notices, publications }
}

async function showcasePost(ctx: ReturnType<typeof buildApp>, showcase: boolean) {
  const space = await ctx.repo.createSpace({
    slug: `s-${randomUUID().slice(0, 6)}`,
    name: 'Clube',
    description: null,
    iconUrl: null,
    audience: 'kids',
    accessConfig: PUBLIC,
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: `c-${randomUUID().slice(0, 6)}`,
    name: 'Geral',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: false,
    status: 'active',
  })
  const response = await postApprovedThreadRequest(
    ctx.app,
    jsonRequest('POST', `/hub/channels/${channel.id}/threads`, {
      headers: learnerHeaders(randomUUID()),
      body: { title: 'Meu jogo de corrida', body: 'corpo' },
    }),
  )
  expect(response.status).toBe(201)
  const { id } = (await response.json()) as { id: string }
  const row = ctx.threadRepo.threads.find((thread) => thread.id === id)
  if (!row) throw new Error('Post não criado.')
  const playId = randomUUID()
  if (showcase) {
    row.isShowcase = true
    row.playId = playId
  }
  return { id, playId }
}

describe('MP-25: post de vitrine fora do ar avisa o Multiplayer', () => {
  test('esconder e apagar um post de vitrine avisam com o playId e o estado novo', async () => {
    const { notices, publications } = spy()
    const ctx = buildApp({ fixturePersonalBand: 'construtor', publications })
    const hidden = await showcasePost(ctx, true)
    const hide = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${hidden.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'Fora das combinações.' },
      }),
    )
    expect(hide.status).toBe(200)
    expect(notices).toEqual([{ playId: hidden.playId, status: 'hidden' }])
    const removed = await showcasePost(ctx, true)
    const remove = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${removed.id}/delete`, {
        headers: adminHeaders(),
        body: { reason: 'Apagado pela equipe.' },
      }),
    )
    expect(remove.status).toBe(200)
    expect(notices).toEqual([
      { playId: hidden.playId, status: 'hidden' },
      { playId: removed.playId, status: 'deleted' },
    ])
  })

  test('post comum (sem jogo) escondido não avisa nada', async () => {
    const { notices, publications } = spy()
    const ctx = buildApp({ fixturePersonalBand: 'construtor', publications })
    const plain = await showcasePost(ctx, false)
    const hide = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${plain.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'Fora das combinações.' },
      }),
    )
    expect(hide.status).toBe(200)
    expect(notices).toEqual([])
  })

  test('decisão recusada (estado que não permite esconder) não avisa', async () => {
    const { notices, publications } = spy()
    const ctx = buildApp({ fixturePersonalBand: 'construtor', publications })
    const post = await showcasePost(ctx, true)
    const row = ctx.threadRepo.threads.find((thread) => thread.id === post.id)
    if (!row) throw new Error('Post não criado.')
    row.status = 'deleted'
    const hide = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/threads/${post.id}/hide`, {
        headers: adminHeaders(),
        body: { reason: 'Fora das combinações.' },
      }),
    )
    expect(hide.status).not.toBe(200)
    expect(notices).toEqual([])
  })
})
