import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { COMMUNITY_AGREEMENT } from '@sistemazero/core/community-agreements'
import {
  ADULT_FORUM_REACTIONS,
  CREATOR_CLUB_SLUGS,
  CREATOR_SHOWCASE_SLUGS,
} from '@sistemazero/core/creations'
import type { AccessConfig } from '../../src/domain/access/access-config'
import { buildApp, jsonRequest, studentHeaders } from '../helpers'

/**
 * Mesa da família, lote 5 (16/12/2026): as reações curadas do fórum adulto, o filtro "Sem
 * resposta", o número de não lidos por canal e o total da prateleira do Tema do mês.
 */
const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }

type Ctx = ReturnType<typeof buildApp>
type Reaction = { emoji: string; count: number; reactedByMe: boolean }
type ThreadOut = { id: string; reactions: Reaction[] }
type PageOut = { items: ThreadOut[]; hasMore: boolean; challengeTotal?: number }
type ChannelOut = { id: string; hasUnread: boolean; unreadCount?: number }

async function seedSpace(ctx: Ctx, slug = `s-${randomUUID().slice(0, 8)}`) {
  const space = await ctx.repo.createSpace({
    slug,
    name: slug,
    description: null,
    iconUrl: null,
    audience: 'adult',
    accessConfig: PUBLIC,
    requiresApproval: false,
    teaserWhenLocked: false,
    status: 'active',
  })
  const channel = await ctx.repo.createChannel(space.id, {
    slug: `c-${randomUUID().slice(0, 6)}`,
    name: 'Canal',
    topic: null,
    accessConfig: null,
    postingPolicy: 'members',
    requiresApproval: null,
    status: 'active',
  })
  return { spaceSlug: space.slug, spaceId: space.id, channelId: channel.id }
}

async function acceptAgreement(ctx: Ctx, headers: Record<string, string>) {
  const r = await ctx.app.handle(
    jsonRequest('POST', '/hub/community-agreements', {
      headers,
      body: {
        operationId: randomUUID(),
        version: COMMUNITY_AGREEMENT.version,
        documentHash: COMMUNITY_AGREEMENT.documentHash,
      },
    }),
  )
  expect(r.status).toBe(200)
}

async function post(ctx: Ctx, channelId: string, headers: Record<string, string>, title = 'T') {
  const r = await ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
      headers,
      body: { title, body: 'corpo' },
    }),
  )
  expect(r.status).toBe(201)
  return ((await r.json()) as { id: string }).id
}

async function comment(ctx: Ctx, threadId: string, headers: Record<string, string>) {
  const r = await ctx.app.handle(
    jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
      headers,
      body: { body: 'resposta' },
    }),
  )
  expect(r.status).toBe(201)
  return ((await r.json()) as { id: string }).id
}

const react = (ctx: Ctx, path: string, headers: Record<string, string>, emoji: string) =>
  ctx.app.handle(jsonRequest('POST', path, { headers, body: { emoji } }))

const getJson = async <T>(ctx: Ctx, path: string, headers: Record<string, string>) => {
  const r = await ctx.app.handle(jsonRequest('GET', path, { headers }))
  expect(r.status).toBe(200)
  return (await r.json()) as T
}

describe('reações curadas do fórum adulto', () => {
  test('tópico e comentário aceitam só as chaves curadas e a leitura esconde as antigas', async () => {
    const ctx = buildApp()
    const { channelId } = await seedSpace(ctx, CREATOR_CLUB_SLUGS.adult)
    const author = studentHeaders(randomUUID())
    const other = studentHeaders(randomUUID())
    await acceptAgreement(ctx, author)
    await acceptAgreement(ctx, other)
    const threadId = await post(ctx, channelId, author)
    const commentId = await comment(ctx, threadId, other)

    for (const [path, id] of [
      ['/hub/threads/:id/reactions', threadId],
      ['/hub/comments/:id/reactions', commentId],
    ] as const) {
      const url = path.replace(':id', id)
      const refused = await react(ctx, url, other, '👍')
      expect(refused.status).toBe(400)
      const body = (await refused.json()) as { error: { code: string; message: string } }
      expect(body.error.code).toBe('EMOJI_NOT_ALLOWED')
      expect(body.error.message).toBe('Esta reação não existe na Comunidade.')
      for (const key of ADULT_FORUM_REACTIONS)
        expect((await react(ctx, url, other, key)).status).toBe(200)
    }

    // Reação antiga (de antes da regra) continua no banco e não aparece.
    await ctx.reactionRepo.add('thread', threadId, randomUUID(), '🔥')
    await ctx.reactionRepo.add('comment', commentId, randomUUID(), '🔥')

    const detail = await getJson<ThreadOut>(ctx, `/hub/threads/${threadId}`, author)
    expect(detail.reactions.map((r) => r.emoji).sort()).toEqual([...ADULT_FORUM_REACTIONS].sort())
    const list = await getJson<PageOut>(ctx, `/hub/channels/${channelId}/threads`, author)
    expect(list.items[0]?.reactions.map((r) => r.emoji).sort()).toEqual(
      [...ADULT_FORUM_REACTIONS].sort(),
    )
    const comments = await getJson<PageOut>(ctx, `/hub/threads/${threadId}/comments`, author)
    expect(comments.items[0]?.reactions.map((r) => r.emoji).sort()).toEqual(
      [...ADULT_FORUM_REACTIONS].sort(),
    )
    expect(ctx.reactionRepo.rows.some((r) => r.emoji === '🔥')).toBe(true)
  })

  test('o Mural adulto e os outros espaços adultos seguem com emoji', async () => {
    const ctx = buildApp()
    for (const slug of [CREATOR_SHOWCASE_SLUGS.adult, `outro-${randomUUID().slice(0, 6)}`]) {
      const { channelId } = await seedSpace(ctx, slug)
      const headers = studentHeaders(randomUUID())
      const threadId = await post(ctx, channelId, headers)
      expect((await react(ctx, `/hub/threads/${threadId}/reactions`, headers, '👍')).status).toBe(
        200,
      )
      // A chave curada também passa (é texto curto), mas não é regra fora do fórum.
      const detail = await getJson<ThreadOut>(ctx, `/hub/threads/${threadId}`, headers)
      expect(detail.reactions.map((r) => r.emoji)).toEqual(['👍'])
    }
  })
})

describe('"Sem resposta" na lista de tópicos', () => {
  test('só os tópicos sem comentário, combinando com "Os meus" e com a ordem', async () => {
    const ctx = buildApp()
    const { channelId } = await seedSpace(ctx)
    const me = studentHeaders(randomUUID())
    const other = studentHeaders(randomUUID())
    const answered = await post(ctx, channelId, me, 'Respondido')
    const mineOpen = await post(ctx, channelId, me, 'Meu sem resposta')
    const theirsOpen = await post(ctx, channelId, other, 'Dele sem resposta')
    await comment(ctx, answered, other)

    const ids = (page: PageOut) => page.items.map((t) => t.id).sort()
    const all = await getJson<PageOut>(ctx, `/hub/channels/${channelId}/threads`, me)
    expect(all.items).toHaveLength(3)
    expect(all.challengeTotal).toBeUndefined()
    const open = await getJson<PageOut>(ctx, `/hub/channels/${channelId}/threads?semResposta=1`, me)
    expect(ids(open)).toEqual([mineOpen, theirsOpen].sort())
    const mine = await getJson<PageOut>(
      ctx,
      `/hub/channels/${channelId}/threads?semResposta=1&mine=1`,
      me,
    )
    expect(ids(mine)).toEqual([mineOpen])
    const recent = await getJson<PageOut>(
      ctx,
      `/hub/channels/${channelId}/threads?semResposta=1&sort=recent`,
      me,
    )
    expect(ids(recent)).toEqual([mineOpen, theirsOpen].sort())
    // Valor fora do contrato é recusado na borda.
    const bad = await ctx.app.handle(
      jsonRequest('GET', `/hub/channels/${channelId}/threads?semResposta=sim`, { headers: me }),
    )
    expect(bad.status).toBe(400)
  })
})

describe('não lidos por canal', () => {
  test('sem visita conta os últimos 7 dias; depois da visita, só a atividade nova', async () => {
    let ms = Date.parse('2026-12-01T12:00:00.000Z')
    const ctx = buildApp({ clock: () => new Date(ms) })
    const { spaceSlug, channelId } = await seedSpace(ctx)
    const author = studentHeaders(randomUUID())
    const reader = studentHeaders(randomUUID())
    const old = await post(ctx, channelId, author, 'Antigo')
    ms += 8 * 24 * 60 * 60 * 1000 // o antigo fica fora da janela de 7 dias
    await post(ctx, channelId, author, 'Novo 1')
    ms += 1000
    await post(ctx, channelId, author, 'Novo 2')
    ms += 1000

    const channels = () =>
      getJson<{ items: ChannelOut[] }>(ctx, `/hub/spaces/${spaceSlug}/channels`, reader)
    let first = (await channels()).items[0]
    expect(first).toMatchObject({ hasUnread: true, unreadCount: 2 })

    await ctx.app.handle(
      jsonRequest('POST', `/hub/channels/${channelId}/seen`, { headers: reader }),
    )
    ms += 1000
    first = (await channels()).items[0]
    expect(first).toMatchObject({ hasUnread: false, unreadCount: 0 })

    // Uma resposta no tópico antigo traz ele de volta (a atividade é depois da visita).
    await comment(ctx, old, author)
    first = (await channels()).items[0]
    expect(first).toMatchObject({ hasUnread: true, unreadCount: 1 })
  })

  test('a contagem para em 99', async () => {
    const ms = Date.parse('2026-12-01T12:00:00.000Z')
    const ctx = buildApp({ clock: () => new Date(ms) })
    const { spaceSlug, channelId } = await seedSpace(ctx)
    const author = studentHeaders(randomUUID())
    const seedId = await post(ctx, channelId, author)
    const model = ctx.threadRepo.threads.find((t) => t.id === seedId)
    if (!model) throw new Error('sem tópico')
    for (let i = 0; i < 120; i++)
      ctx.threadRepo.threads.push({ ...model, id: randomUUID(), slug: `t-${i}` })
    const { items } = await getJson<{ items: ChannelOut[] }>(
      ctx,
      `/hub/spaces/${spaceSlug}/channels`,
      studentHeaders(randomUUID()),
    )
    expect(items[0]?.unreadCount).toBe(99)
  })
})

describe('total da prateleira do Tema do mês', () => {
  test('challengeTotal conta todos os jogos do tema no canal, não só a página', async () => {
    const ctx = buildApp()
    const { channelId } = await seedSpace(ctx)
    const headers = studentHeaders(randomUUID())
    const ids: string[] = []
    for (let i = 0; i < 5; i++) ids.push(await post(ctx, channelId, headers, `Jogo ${i}`))
    for (const id of ids.slice(0, 4)) {
      const t = ctx.threadRepo.threads.find((x) => x.id === id)
      if (t) t.challengeKey = 'm:2026-12'
    }
    const page = await getJson<PageOut>(
      ctx,
      `/hub/channels/${channelId}/threads?challenge=m:2026-12&limit=2`,
      headers,
    )
    expect(page.items).toHaveLength(2)
    expect(page.hasMore).toBe(true)
    expect(page.challengeTotal).toBe(4)
    const other = await getJson<PageOut>(
      ctx,
      `/hub/channels/${channelId}/threads?challenge=m:2026-11`,
      headers,
    )
    expect(other).toMatchObject({ items: [], challengeTotal: 0 })
  })
})
