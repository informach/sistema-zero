import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { DrizzleGeneralThreadRepository } from '../../src/infrastructure/persistence/drizzle/general-thread.repository'
import { channels, spaces, threads } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'
import { openHubDatabase } from '../support/hub-database'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

/**
 * Mesa da família, lote 5 (16/12/2026), no SQL de verdade: "Sem resposta"
 * (`comment_count = 0`), o total da lista do Tema do mês (`count(*)` com os mesmos filtros) e
 * os não lidos por canal (uma consulta agrupada, `last_activity_at > since` por canal, teto).
 * Os dois repositórios (Root e o corte geral).
 */
const url = process.env.HUB_TEST_DATABASE_URL
const sqlTest = url ? test : test.skip

sqlTest(
  'sem resposta, total do tema e não lidos por canal nos dois repositórios',
  async () => {
    const { connection, close } = await openHubDatabase(url!)
    try {
      const db = connection.db,
        base = Date.parse('2026-12-01T12:00:00.000Z'),
        at = (min: number) => new Date(base + min * 60_000),
        author = randomUUID(),
        ids = hubGeneralIdentityFixture(author),
        spaceId = randomUUID(),
        channelA = randomUUID(),
        channelB = randomUUID(),
        channelC = randomUUID()
      await db.insert(spaces).values({
        id: spaceId,
        slug: 'clube-dos-criadores-adulto',
        name: 'Comunidade',
        audience: 'adult',
        accessConfig: { visibility: 'public', courses: [], roles: [] },
        createdAt: at(0),
        updatedAt: at(0),
      })
      for (const [id, slug] of [
        [channelA, 'dia-a-dia-em-casa'],
        [channelB, 'telas-e-aparelhos'],
        [channelC, 'criando-jogos'],
      ] as const)
        await db.insert(channels).values({
          id,
          spaceId,
          slug,
          name: slug,
          createdAt: at(0),
          updatedAt: at(0),
        })
      const row = (
        channelId: string,
        min: number,
        over: Partial<typeof threads.$inferInsert> = {},
      ) => ({
        id: randomUUID(),
        channelId,
        authorId: author,
        title: `T${min}`,
        slug: randomUUID(),
        body: 'corpo',
        status: 'visible' as const,
        createdAt: at(min),
        lastActivityAt: at(min),
        ...over,
      })
      // Canal A: 4 tópicos visíveis (2 sem resposta, 3 no tema de dezembro), 1 oculto sem resposta.
      await db
        .insert(threads)
        .values([
          row(channelA, 1, { commentCount: 0, challengeKey: 'm:2026-12' }),
          row(channelA, 2, { commentCount: 3, challengeKey: 'm:2026-12' }),
          row(channelA, 3, { commentCount: 0, challengeKey: 'm:2026-12', isPinned: true }),
          row(channelA, 4, { commentCount: 1 }),
          row(channelA, 5, { commentCount: 0, status: 'hidden', challengeKey: 'm:2026-12' }),
        ])
      // Canal B: 120 tópicos com atividade depois da visita (o teto é 99).
      await db.insert(threads).values(Array.from({ length: 120 }, (_, i) => row(channelB, 10 + i)))
      // Canal C: só atividade antiga.
      await db.insert(threads).values([row(channelC, 1)])

      for (const repo of [
        new DrizzleThreadRepository(db),
        new DrizzleGeneralThreadRepository(db),
      ]) {
        const context = ids.adult()
        const list = (over: Record<string, unknown>) =>
          repo.listThreads(channelA, {
            context,
            viewerId: author,
            includeAllPending: false,
            cursor: null,
            limit: 1,
            ...over,
          })
        for (const sort of ['activity', 'recent'] as const) {
          const open = await list({ unansweredOnly: true, sort, limit: 10 })
          expect(open.items.map((t) => t.title).sort()).toEqual(['T1', 'T3'])
          expect(open.total).toBeUndefined()
          const total = await list({ challengeKey: 'm:2026-12', countTotal: true, sort })
          expect(total.total).toBe(3)
          expect(total.hasMore).toBe(true)
          const both = await list({
            challengeKey: 'm:2026-12',
            unansweredOnly: true,
            countTotal: true,
            sort,
          })
          expect(both.total).toBe(2)
        }

        const unread = await repo.unreadCountByChannel(
          new Map([
            [channelA, at(2)],
            [channelB, at(0)],
            [channelC, at(5)],
          ]),
          99,
          context,
        )
        // A: T3 e T4 depois do minuto 2 (o oculto não conta); B: teto; C: fora do mapa.
        expect(unread.get(channelA)).toBe(2)
        expect(unread.get(channelB)).toBe(99)
        expect(unread.has(channelC)).toBe(false)
        expect((await repo.unreadCountByChannel(new Map(), 99, context)).size).toBe(0)
      }
    } finally {
      await close()
    }
  },
  60000,
)
