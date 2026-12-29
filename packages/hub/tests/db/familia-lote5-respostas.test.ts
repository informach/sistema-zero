import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import type { HubActorIdentityContext } from '../../src/domain/identity/hub-actor-identity'
import { DrizzleGeneralThreadRepository } from '../../src/infrastructure/persistence/drizzle/general-thread.repository'
import {
  channels,
  comments,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { openHubDatabase } from '../support/hub-database'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

/**
 * Mesa da família, lote 5 (16/12/2026), no SQL de verdade: o autor apaga a própria resposta
 * (apagamento lógico com `author_deleted_at`, `comment_count` acompanha, `last_activity_at`
 * fica), a marca "Resposta apagada" só quando há resposta visível apontando para ela, e a
 * ordem "Mais recentes" (`desc` + `before`).
 */
const url = process.env.HUB_TEST_DATABASE_URL
const sqlTest = url ? test : test.skip

sqlTest(
  'apagar a própria resposta e "Mais recentes" no repositório geral',
  async () => {
    const { connection, close } = await openHubDatabase(url!)
    try {
      const db = connection.db,
        base = Date.now() - 60_000,
        at = (s: number) => new Date(base + s * 1000),
        author = hubGeneralIdentityFixture(),
        other = hubGeneralIdentityFixture(),
        spaceId = randomUUID(),
        channelId = randomUUID(),
        otherChannel = randomUUID(),
        threadId = randomUUID(),
        repo = new DrizzleGeneralThreadRepository(db)
      await db.insert(spaces).values({
        id: spaceId,
        slug: 'respostas-lote5',
        name: 'Comunidade',
        audience: 'adult',
        accessConfig: { visibility: 'public', courses: [], roles: [] },
        createdAt: at(0),
        updatedAt: at(0),
      })
      for (const id of [channelId, otherChannel])
        await db.insert(channels).values({
          id,
          spaceId,
          slug: id,
          name: 'Canal',
          createdAt: at(0),
          updatedAt: at(0),
        })
      await db.insert(threads).values({
        id: threadId,
        channelId,
        authorId: other.same,
        title: 'Tópico',
        slug: threadId,
        body: 'corpo',
        status: 'visible',
        createdAt: at(0),
        lastActivityAt: at(0),
      })
      const reply = (
        who: ReturnType<typeof hubGeneralIdentityFixture>,
        s: number,
        body: string,
        replyToId: string | null = null,
      ) =>
        repo.createComment({
          context: who.adult(),
          id: randomUUID(),
          threadId,
          expectedChannelId: channelId,
          allowLocked: false,
          authorId: who.same,
          authorAccountId: who.same,
          authorDisplayName: 'Apelido',
          authorPublic: true,
          body,
          status: 'visible',
          replyToId,
          attachmentIds: [],
          now: at(s),
        })
      const c1 = await reply(author, 1, 'um')
      const c2 = await reply(other, 2, 'dois', c1.id)
      const c3 = await reply(author, 3, 'três')
      const c4 = await reply(other, 4, 'quatro')
      const thread = async () =>
        (await db.select().from(threads).where(eq(threads.id, threadId)))[0]!
      const before = await thread()
      expect(before.commentCount).toBe(4)
      const lastActivity = before.lastActivityAt.getTime()

      const del = (
        who: ReturnType<typeof hubGeneralIdentityFixture>,
        commentId: string,
        expectedChannelId = channelId,
      ) =>
        repo.deleteOwnComment({
          context: who.adult(),
          commentId,
          expectedChannelId,
          now: at(10),
        })
      // Outra pessoa não apaga por aqui (o serviço responde 403 antes; o SQL também recusa).
      expect(
        await del(other, c1.id).then(
          () => 'ok',
          () => 'recusado',
        ),
      ).toBe('recusado')
      // O post mudou de canal entre a leitura e a escrita.
      expect(await del(author, c1.id, otherChannel)).toBe('conflict')
      expect(await del(author, c1.id)).toBe('deleted')
      expect(await del(author, c1.id)).toBe('already_deleted')
      expect(await del(author, c3.id)).toBe('deleted')
      // Sem vínculo de sujeito não há o que apagar (o serviço já respondeu 404 na leitura).
      expect(
        await del(author, randomUUID()).then(
          () => 'ok',
          () => 'recusado',
        ),
      ).toBe('recusado')

      const after = await thread()
      expect(after.commentCount).toBe(2)
      expect(after.lastActivityAt.getTime()).toBe(lastActivity)
      const [row] = await db.select().from(comments).where(eq(comments.id, c1.id))
      expect(row!.status).toBe('deleted')
      expect(row!.body).toBe('um')
      expect(row!.authorDeletedAt?.getTime()).toBe(at(10).getTime())
      expect(row!.version).toBe(c1.version + 1)

      const list = (
        context: HubActorIdentityContext,
        over: Partial<Parameters<typeof repo.listComments>[1]> = {},
      ) =>
        repo.listComments(threadId, {
          context,
          viewerId: author.same,
          includeAllPending: false,
          after: null,
          limit: 10,
          ...over,
        })
      // A de sempre: só as visíveis.
      expect((await list(author.adult())).items.map((c) => c.body)).toEqual(['dois', 'quatro'])
      // Com a marca: c1 (tem resposta) entra; c3 (sem resposta) não.
      const marked = await list(author.adult(), { includeAuthorDeleted: true })
      expect(marked.items.map((c) => c.id)).toEqual([c1.id, c2.id, c4.id])
      expect(marked.items[0]!.authorDeletedAt?.getTime()).toBe(at(10).getTime())

      // "Mais recentes": desc paginado pelo `before`, sem pular nem repetir.
      const first = await list(author.adult(), { order: 'desc', limit: 1 })
      expect(first.items.map((c) => c.id)).toEqual([c4.id])
      expect(first.hasMore).toBe(true)
      const second = await list(author.adult(), {
        order: 'desc',
        limit: 1,
        before: { t: first.items[0]!.createdAt, id: first.items[0]!.id },
      })
      expect(second.items.map((c) => c.id)).toEqual([c2.id])
      expect(second.hasMore).toBe(false)
      const markedDesc = await list(author.adult(), {
        order: 'desc',
        limit: 10,
        includeAuthorDeleted: true,
      })
      expect(markedDesc.items.map((c) => c.id)).toEqual([c4.id, c2.id, c1.id])
    } finally {
      await close()
    }
  },
  60000,
)
