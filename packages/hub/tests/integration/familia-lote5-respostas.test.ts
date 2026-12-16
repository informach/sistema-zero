import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AccessConfig } from '../../src/domain/access/access-config'
import { adminHeaders, buildApp, jsonRequest, studentHeaders } from '../helpers'

/**
 * Mesa da família, lote 5 (16/12/2026): o autor apaga a própria resposta (apagamento lógico) e
 * a lista de respostas ganha "Mais recentes" (`order=desc` com o cursor `before`).
 */
const PUBLIC: AccessConfig = { visibility: 'public', courses: [], roles: [] }

type Ctx = ReturnType<typeof buildApp>
type CommentOut = {
  id: string
  body: string
  status: string
  pending: boolean
  deleted?: boolean
  replyToId: string | null
  reactions: unknown[]
}
type PageOut = { items: CommentOut[]; nextCursor: string | null; hasMore: boolean }

async function seedChannel(ctx: Ctx, requiresApproval = false) {
  const space = await ctx.repo.createSpace({
    slug: `s-${randomUUID().slice(0, 8)}`,
    name: 'Espaço',
    description: null,
    iconUrl: null,
    audience: 'adult',
    accessConfig: PUBLIC,
    requiresApproval,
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
  return channel.id
}

async function post(ctx: Ctx, channelId: string, headers: Record<string, string>) {
  const r = await ctx.app.handle(
    jsonRequest('POST', `/hub/channels/${channelId}/threads`, {
      headers,
      body: { title: 'Tópico', body: 'corpo' },
    }),
  )
  expect(r.status).toBe(201)
  return ((await r.json()) as { id: string }).id
}

async function reply(
  ctx: Ctx,
  threadId: string,
  headers: Record<string, string>,
  body: string,
  replyToId?: string,
) {
  const r = await ctx.app.handle(
    jsonRequest('POST', `/hub/threads/${threadId}/comments`, {
      headers,
      body: { body, ...(replyToId ? { replyToId } : {}) },
    }),
  )
  expect(r.status).toBe(201)
  return (await r.json()) as CommentOut
}

const apagar = (ctx: Ctx, id: string, headers: Record<string, string>) =>
  ctx.app.handle(jsonRequest('DELETE', `/hub/comments/${id}`, { headers }))

const listar = async (ctx: Ctx, threadId: string, headers: Record<string, string>, qs = '') => {
  const r = await ctx.app.handle(
    jsonRequest('GET', `/hub/threads/${threadId}/comments${qs}`, { headers }),
  )
  return { status: r.status, body: (await r.json()) as PageOut }
}

const thread = async (ctx: Ctx, id: string, headers: Record<string, string>) => {
  const r = await ctx.app.handle(jsonRequest('GET', `/hub/threads/${id}`, { headers }))
  expect(r.status).toBe(200)
  return (await r.json()) as { commentCount: number; lastActivityAt: string }
}

describe('apagar a própria resposta', () => {
  test('o autor apaga: sai da leitura, a contagem desce e a última atividade não volta', async () => {
    const ctx = buildApp()
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const other = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, other)
    const mine = await reply(ctx, threadId, author, 'Minha resposta')
    await reply(ctx, threadId, other, 'Outra resposta')
    const before = await thread(ctx, threadId, other)
    expect(before.commentCount).toBe(2)

    const res = await apagar(ctx, mine.id, author)
    expect(res.status).toBe(200)
    const tombstone = (await res.json()) as CommentOut
    expect(tombstone).toMatchObject({
      id: mine.id,
      body: '',
      status: 'deleted',
      pending: false,
      deleted: true,
      reactions: [],
    })

    const after = await thread(ctx, threadId, other)
    expect(after.commentCount).toBe(1)
    expect(after.lastActivityAt).toBe(before.lastActivityAt)
    const page = await listar(ctx, threadId, other)
    expect(page.body.items.map((c) => c.body)).toEqual(['Outra resposta'])
    // A linha fica (para denúncia e moderação), com o texto guardado.
    const row = ctx.threadRepo.comments.find((c) => c.id === mine.id)
    expect(row?.status).toBe('deleted')
    expect(row?.body).toBe('Minha resposta')
    expect(row?.authorDeletedAt).toBeInstanceOf(Date)
  })

  test('quem não é o autor recebe 403; a equipe também não apaga por esta rota', async () => {
    const ctx = buildApp()
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, author)
    const mine = await reply(ctx, threadId, author, 'Minha resposta')

    const stranger = await apagar(ctx, mine.id, studentHeaders(randomUUID()))
    expect(stranger.status).toBe(403)
    expect(((await stranger.json()) as { error: { code: string } }).error.code).toBe(
      'ACCESS_DENIED',
    )
    expect((await apagar(ctx, mine.id, adminHeaders())).status).toBe(403)
    expect((await thread(ctx, threadId, author)).commentCount).toBe(1)
  })

  test('apagar de novo devolve a mesma resposta apagada, sem descer a contagem outra vez', async () => {
    const ctx = buildApp()
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, author)
    const mine = await reply(ctx, threadId, author, 'Minha resposta')
    await reply(ctx, threadId, author, 'Segunda')
    expect((await apagar(ctx, mine.id, author)).status).toBe(200)
    const again = await apagar(ctx, mine.id, author)
    expect(again.status).toBe(200)
    expect(((await again.json()) as CommentOut).deleted).toBe(true)
    expect((await thread(ctx, threadId, author)).commentCount).toBe(1)
  })

  test('resposta inexistente ou escondida pela equipe: 404', async () => {
    const ctx = buildApp()
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, author)
    const mine = await reply(ctx, threadId, author, 'Minha resposta')
    expect((await apagar(ctx, randomUUID(), author)).status).toBe(404)
    const row = ctx.threadRepo.comments.find((c) => c.id === mine.id)
    if (row) row.status = 'hidden'
    expect((await apagar(ctx, mine.id, author)).status).toBe(404)
  })

  test('a resposta ainda pendente também pode ser apagada (a contagem não muda)', async () => {
    const ctx = buildApp()
    const channelId = await seedChannel(ctx, true)
    const staff = adminHeaders()
    const author = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, staff)
    const mine = await reply(ctx, threadId, author, 'Pendente')
    expect(mine.pending).toBe(true)
    const res = await apagar(ctx, mine.id, author)
    expect(res.status).toBe(200)
    expect((await thread(ctx, threadId, author)).commentCount).toBe(0)
    expect((await listar(ctx, threadId, author)).body.items).toEqual([])
  })

  test('a resposta que respondia a apagada fica; com `apagadas=1` a apagada aparece sem texto', async () => {
    // Relógio próprio: duas respostas no mesmo milissegundo empatariam e o desempate pelo id
    // (aleatório) trocaria a ordem de vez em quando (falhou assim no CI).
    let ms = Date.parse('2026-12-16T10:00:00.000Z')
    const ctx = buildApp({ clock: () => new Date(ms) })
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const other = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, other)
    ms += 1000
    const mine = await reply(ctx, threadId, author, 'Pergunta')
    ms += 1000
    const answer = await reply(ctx, threadId, other, 'Resposta à pergunta', mine.id)
    ms += 1000
    const lonely = await reply(ctx, threadId, author, 'Sem resposta')
    expect((await apagar(ctx, mine.id, author)).status).toBe(200)
    expect((await apagar(ctx, lonely.id, author)).status).toBe(200)

    // Sem o parâmetro: a lista de sempre, só com o que está no ar.
    const plain = await listar(ctx, threadId, other)
    expect(plain.body.items.map((c) => c.id)).toEqual([answer.id])
    expect(plain.body.items[0]?.replyToId).toBe(mine.id)

    // Com `apagadas=1`: a apagada que tem resposta aparece, sem texto; a sem resposta não.
    const withDeleted = await listar(ctx, threadId, other, '?apagadas=1')
    expect(withDeleted.body.items.map((c) => [c.id, c.deleted ?? false, c.body])).toEqual([
      [mine.id, true, ''],
      [answer.id, false, 'Resposta à pergunta'],
    ])
  })

  test('a apagada pela equipe nunca aparece, nem com `apagadas=1`', async () => {
    const ctx = buildApp()
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, author)
    const first = await reply(ctx, threadId, author, 'Primeira')
    await reply(ctx, threadId, author, 'Resposta', first.id)
    const del = await ctx.app.handle(
      jsonRequest('POST', `/hub/admin/comments/${first.id}/delete`, { headers: adminHeaders() }),
    )
    expect(del.status).toBe(200)
    const page = await listar(ctx, threadId, author, '?apagadas=1')
    expect(page.body.items.map((c) => c.body)).toEqual(['Resposta'])
  })
})

describe('"Mais recentes" nas respostas', () => {
  async function threeReplies() {
    let ms = Date.parse('2026-12-16T10:00:00.000Z')
    const ctx = buildApp({ clock: () => new Date(ms) })
    const channelId = await seedChannel(ctx)
    const author = studentHeaders(randomUUID())
    const threadId = await post(ctx, channelId, author)
    const ids: string[] = []
    for (const body of ['um', 'dois', 'três']) {
      ms += 1000
      ids.push((await reply(ctx, threadId, author, body)).id)
    }
    return { ctx, author, threadId, ids }
  }

  test('sem `order`, a ordem de sempre (mais antigas primeiro)', async () => {
    const { ctx, author, threadId } = await threeReplies()
    const page = await listar(ctx, threadId, author)
    expect(page.body.items.map((c) => c.body)).toEqual(['um', 'dois', 'três'])
  })

  test('`order=desc` com o cursor `before` percorre das mais novas às mais antigas', async () => {
    const { ctx, author, threadId } = await threeReplies()
    const first = await listar(ctx, threadId, author, '?order=desc&limit=2')
    expect(first.status).toBe(200)
    expect(first.body.items.map((c) => c.body)).toEqual(['três', 'dois'])
    expect(first.body.hasMore).toBe(true)
    const cursor = first.body.nextCursor as string
    const second = await listar(
      ctx,
      threadId,
      author,
      `?order=desc&limit=2&before=${encodeURIComponent(cursor)}`,
    )
    expect(second.body.items.map((c) => c.body)).toEqual(['um'])
    expect(second.body.hasMore).toBe(false)
  })

  test('misturar os cursores é 400', async () => {
    const { ctx, author, threadId } = await threeReplies()
    const first = await listar(ctx, threadId, author, '?limit=1')
    const cursor = encodeURIComponent(first.body.nextCursor as string)
    expect((await listar(ctx, threadId, author, `?order=desc&after=${cursor}`)).status).toBe(400)
    expect((await listar(ctx, threadId, author, `?before=${cursor}`)).status).toBe(400)
    expect((await listar(ctx, threadId, author, '?order=sideways')).status).toBe(400)
  })
})
