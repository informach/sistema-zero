import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { eq, sql } from 'drizzle-orm'
import { AccessResolutionService } from '../../src/application/access/access-resolution.service'
import { ShowcaseService } from '../../src/application/showcase/showcase.service'
import { DrizzleCommunityReadRepository } from '../../src/infrastructure/persistence/drizzle/community-read.repository'
import { DrizzleGeneralThreadRepository } from '../../src/infrastructure/persistence/drizzle/general-thread.repository'
import {
  channels,
  showcaseDeliveries,
  spaces,
  studioPublicationEvents,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleShowcaseDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/showcase-delivery.repository'
import { DrizzleStudioEventRepository } from '../../src/infrastructure/persistence/drizzle/studio-event.repository'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'
import { FakeMembersGateway } from '../fakes/in-memory'
import { openHubDatabase } from '../support/hub-database'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

const url = process.env.HUB_TEST_DATABASE_URL
const sqlTest = url ? test : test.skip
sqlTest(
  'migration preserva um único espaço e histórico sem faixa; entregas aguardam aprovação',
  async () => {
    const { connection, close } = await openHubDatabase(url!)
    try {
      const db = connection.db,
        now = new Date(),
        sourceId = randomUUID(),
        author = randomUUID(),
        channelId = randomUUID(),
        threadId = randomUUID()
      await db.insert(spaces).values({
        id: sourceId,
        slug: 'mural-dos-criadores',
        name: 'Mural',
        audience: 'kids',
        wallKind: 'criadores',
        accessConfig: {
          visibility: 'community_gated',
          courses: [],
          communities: ['mural-dos-criadores'],
          roles: [],
        },
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(channels).values({
        id: channelId,
        spaceId: sourceId,
        slug: 'parede',
        name: 'Parede',
        postingPolicy: 'staff_only',
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(threads).values({
        id: threadId,
        channelId,
        authorId: author,
        title: 'Histórico',
        slug: 'historico',
        body: 'Preservado',
        status: 'pending',
        createdAt: now,
        lastActivityAt: now,
      })
      expect((await db.select().from(spaces)).length).toBe(1)
      expect((await db.select().from(channels)).length).toBe(1)
      const historical = await db.select().from(threads)
      expect(historical.length).toBe(1)
      expect(historical[0]?.channelId).toBe(channelId)
      expect(historical[0]?.publishedKidsBand).toBeNull()
      await db.execute(
        sql.raw(`DO $$ BEGIN
        BEGIN
          UPDATE hub.threads SET published_kids_band = 'inexistente';
          RAISE EXCEPTION 'The age band enum did not reject an unknown band';
        EXCEPTION WHEN invalid_text_representation THEN NULL;
        END;
      END $$;`),
      )
      await db.insert(showcaseDeliveries).values({
        threadId,
        userId: author,
        accountId: randomUUID(),
        courseId: randomUUID(),
        audience: 'kids',
        nextAttemptAt: now,
      })
      await db.insert(studioPublicationEvents).values({
        eventId: 'test-cohort',
        threadId,
        event: {
          kind: 'standalone',
          payload: {
            userId: author,
            accountId: randomUUID(),
            audience: 'kids',
            playId: randomUUID(),
            publishedAt: now.toISOString(),
          },
        },
        nextAttemptAt: now,
      })
      const delivery = new DrizzleShowcaseDeliveryRepository(db),
        events = new DrizzleStudioEventRepository(db)
      expect(await delivery.claim(now)).toBeNull()
      expect(await events.claim(now)).toBeNull()
      await db.update(threads).set({ status: 'visible' }).where(eq(threads.id, threadId))
      expect((await delivery.claim(now))?.threadId).toBe(threadId)
      expect((await events.claim(now))?.eventId).toBe('test-cohort')
    } finally {
      await close()
    }
  },
  60000,
)

sqlTest(
  'filtro SQL por faixa antecede fixados, limite, atividade e notificações nos dois repositórios',
  async () => {
    const { connection, close } = await openHubDatabase(url!)
    try {
      const db = connection.db,
        now = new Date(),
        author = randomUUID(),
        ids = hubGeneralIdentityFixture(author)
      const channelIds: string[] = []
      for (const slug of ['mural-dos-criadores', 'clube-dos-criadores']) {
        const spaceId = randomUUID(),
          channelId = randomUUID()
        channelIds.push(channelId)
        await db.insert(spaces).values({
          id: spaceId,
          slug,
          name: slug,
          audience: 'kids',
          accessConfig: { visibility: 'public', courses: [], roles: [] },
          createdAt: now,
          updatedAt: now,
        })
        await db.insert(channels).values({
          id: channelId,
          spaceId,
          slug: 'parede',
          name: 'Parede',
          createdAt: now,
          updatedAt: now,
        })
        for (const [i, band] of AGE_BANDS.entries()) {
          const createdAt = new Date(now.getTime() + i * 60_000)
          await db.insert(threads).values(
            [false, true].map((isPinned) => ({
              id: randomUUID(),
              channelId,
              authorId: author,
              title: band,
              slug: randomUUID(),
              body: band,
              status: 'visible' as const,
              publishedKidsBand: band,
              isPinned,
              createdAt,
              lastActivityAt: createdAt,
            })),
          )
        }
      }
      for (const repo of [
        new DrizzleThreadRepository(db),
        new DrizzleGeneralThreadRepository(db),
      ]) {
        for (const band of AGE_BANDS) {
          const context = ids.child()
          for (const channelId of channelIds) {
            for (const sort of ['activity', 'recent', 'plays'] as const) {
              const first = await repo.listThreads(channelId, {
                context,
                viewerId: author,
                includeAllPending: false,
                cursor: null,
                limit: 1,
                sort,
                publishedKidsBand: band,
              })
              expect(first.items.length).toBe(sort === 'activity' ? 2 : 1)
              expect(first.items.every((t) => t.publishedKidsBand === band)).toBe(true)
              expect(first.hasMore).toBe(sort !== 'activity')
            }
            const activity = await repo.latestActivityByChannel([channelId], context, band)
            expect(new Date(activity.get(channelId)!).getTime()).toBe(
              now.getTime() + AGE_BANDS.indexOf(band) * 60_000,
            )
          }
        }
      }
      // O leitor de notificações Root também filtra antes de LIMIT, sem esconder um post atual atrás dos antigos.
      const own = await new DrizzleThreadRepository(db).listByAuthor(author, 1, undefined, 'faisca')
      expect(own.length).toBe(1)
      expect(own[0]?.publishedKidsBand).toBe('faisca')
    } finally {
      await close()
    }
  },
  60000,
)

sqlTest(
  'portfólio percorre todo o histórico com precisão SQL e omite material privado ou retirado',
  async () => {
    const { connection, close } = await openHubDatabase(url!)
    try {
      const db = connection.db,
        author = randomUUID(),
        source = randomUUID(),
        channel = randomUUID(),
        now = new Date()
      await db.insert(spaces).values({
        id: source,
        slug: 'historico',
        name: 'Histórico',
        audience: 'kids',
        accessConfig: { visibility: 'public', courses: [], roles: [] },
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(channels).values({
        id: channel,
        spaceId: source,
        slug: 'parede',
        name: 'Parede',
        createdAt: now,
        updatedAt: now,
      })
      await connection.sql`
      INSERT INTO hub.threads (id, channel_id, author_id, title, slug, body, status, is_showcase, published_kids_band, created_at, last_activity_at)
      SELECT gen_random_uuid(), ${channel}::uuid, ${author}::uuid, 'Projeto ' || i, 'projeto-' || i, 'Publicação',
        (CASE i WHEN 31 THEN 'pending' WHEN 32 THEN 'hidden' ELSE 'visible' END)::hub.content_status,
        true, (CASE i % 3 WHEN 1 THEN 'construtor' WHEN 2 THEN 'inventor' ELSE NULL END)::hub.kids_publication_band,
        '2025-07-10T12:00:00.123400Z'::timestamptz + i * interval '1 microsecond', now()
      FROM generate_series(1,32) AS i`
      const institution = randomUUID(),
        institutionChannel = randomUUID()
      await db.insert(spaces).values({
        id: institution,
        slug: `mural-${institution}`,
        name: 'Escola',
        audience: 'kids',
        wallKind: 'instituicao',
        institutionId: institution,
        institutionKind: 'escola',
        institutionName: 'Escola',
        institutionStatus: 'em_uso',
        institutionSyncVersion: 1,
        accessConfig: { visibility: 'role_gated', courses: [], roles: [] },
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(channels).values({
        id: institutionChannel,
        spaceId: institution,
        slug: 'parede',
        name: 'Parede',
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(threads).values([
        {
          id: randomUUID(),
          channelId: institutionChannel,
          authorId: author,
          title: 'Só da escola',
          slug: 'escola',
          body: 'Privado',
          status: 'visible',
          isShowcase: true,
          createdAt: now,
          lastActivityAt: now,
        },
        {
          id: randomUUID(),
          channelId: channel,
          authorId: author,
          title: 'Conversa',
          slug: 'conversa',
          body: 'Fórum',
          status: 'visible',
          isShowcase: false,
          createdAt: now,
          lastActivityAt: now,
        },
      ])
      const repo = new DrizzleThreadRepository(db),
        members = new FakeMembersGateway()
      const service = new ShowcaseService(
        new DrizzleCommunityReadRepository(db),
        repo,
        members,
        () => now,
        randomUUID,
        new AccessResolutionService(members),
      )
      const first = await service.publicPortfolio(author)
      expect(first.items.length).toBe(24)
      expect(first.nextCursor !== null).toBe(true)
      expect(first.items.some((item) => item.ageBand === null)).toBe(true)
      expect(first.items.some((item) => item.ageBand === 'inventor')).toBe(true)
      expect(
        first.items.some((item) => item.title === 'Só da escola' || item.title === 'Conversa'),
      ).toBe(false)
      expect(Object.keys(first.items[0]!).sort()).toEqual([
        'ageBand',
        'coverUrl',
        'playId',
        'publicationKey',
        'publishedAt',
        'title',
      ])
      const second = await service.publicPortfolio(author, first.nextCursor!)
      expect(second.items.length).toBe(6)
      expect(second.nextCursor).toBeNull()
      expect(
        new Set([...first.items, ...second.items].map((item) => item.publicationKey)).size,
      ).toBe(30)
      await expect(service.publicPortfolio(randomUUID(), first.nextCursor!)).rejects.toThrow()
      await connection.sql`update hub.threads set status='hidden' where author_id=${author}::uuid and title='Projeto 1'`
      const refreshed = await service.publicPortfolio(author, first.nextCursor!)
      expect(refreshed.items.length).toBe(5)
      expect(refreshed.items.some((item) => item.title === 'Projeto 1')).toBe(false)
    } finally {
      await close()
    }
  },
  60000,
)

sqlTest(
  'jogo oficial visível cruza os dois Murais sem misturar alunos, retirados ou outros canais',
  async () => {
    const { connection, close } = await openHubDatabase(url!)
    try {
      const db = connection.db,
        author = randomUUID(),
        ids = hubGeneralIdentityFixture(author),
        now = new Date()
      const channelsBySlug = new Map<string, string>()
      for (const [slug, audience] of [
        ['mural-dos-criadores', 'kids'],
        ['mural-dos-criadores-adulto', 'adult'],
        ['clube-dos-criadores', 'kids'],
      ] as const) {
        const spaceId = randomUUID(),
          channelId = randomUUID()
        channelsBySlug.set(slug, channelId)
        await db.insert(spaces).values({
          id: spaceId,
          slug,
          name: slug,
          audience,
          accessConfig: { visibility: 'public', courses: [], roles: [] },
          createdAt: now,
          updatedAt: now,
        })
        await db.insert(channels).values({
          id: channelId,
          spaceId,
          slug: 'parede',
          name: 'Parede',
          createdAt: now,
          updatedAt: now,
        })
        for (const title of ['aluno', 'equipe', 'retirado']) {
          await db.insert(threads).values({
            id: randomUUID(),
            channelId,
            authorId: author,
            title,
            slug: randomUUID(),
            body: 'Jogo',
            isShowcase: true,
            playId: randomUUID(),
            studioMeta: title === 'aluno' ? null : { pro: false, extensions: [], teamGame: true },
            publishedKidsBand: audience === 'kids' ? 'realizador' : null,
            status: title === 'retirado' ? 'hidden' : 'visible',
            createdAt: now,
            lastActivityAt: now,
          })
        }
      }
      const kids = channelsBySlug.get('mural-dos-criadores')!,
        adult = channelsBySlug.get('mural-dos-criadores-adulto')!
      for (const repo of [
        new DrizzleThreadRepository(db),
        new DrizzleGeneralThreadRepository(db),
      ]) {
        for (const band of [...AGE_BANDS, null]) {
          const channel = band ? kids : adult
          const opts = {
            viewerId: author,
            context: band ? ids.child() : ids.adult(),
            includeAllPending: false,
            cursor: null,
            limit: 10,
            countTotal: true,
            ...(band ? { publishedKidsBand: band } : {}),
          }
          const team = await repo.listThreads(channel, { ...opts, creatorGames: 'team' })
          expect(team.items.map((t) => t.title)).toEqual(['equipe', 'equipe'])
          expect(new Set(team.items.map((t) => t.channelId))).toEqual(new Set([kids, adult]))
          const community = await repo.listThreads(channel, { ...opts, creatorGames: 'community' })
          expect(community.items.map((t) => t.title)).toEqual(
            !band || band === 'realizador' ? ['aluno'] : [],
          )
          const all = await repo.listThreads(channel, {
            ...opts,
            creatorGames: 'all',
            limit: 1,
            sort: 'plays',
          })
          expect(all.hasMore).toBe(true)
          expect(all.total).toBe(2 + community.items.length)
        }
      }
      const root = new DrizzleThreadRepository(db)
      for (const row of await db.select().from(threads)) {
        const cross = row.channelId === adult ? 'kids' : 'adult'
        for (const count of [false, true])
          expect((await root.hasVisibleShowcasePlayId(row.playId!, count, cross)).visible).toBe(
            row.title === 'equipe' && [adult, kids].includes(row.channelId),
          )
      }
    } finally {
      await close()
    }
  },
  60000,
)
