import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { channels, spaces, threads } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'
import { openHubDatabase } from '../support/hub-database'

const databaseUrl = process.env.MP_TEST_DATABASE_URL
  ? assertDisposableEnvironment(process.env).databaseUrl
  : process.env.TEST_DATABASE_URL

describe.skipIf(!databaseUrl)('Mural da família no PostgreSQL real', () => {
  let database: Awaited<ReturnType<typeof openHubDatabase>>
  let repository: DrizzleThreadRepository
  const sharedId = randomUUID()
  const stranger = randomUUID()
  const adultPost = '10000000-0000-4000-8000-000000000001'
  const childPost = '10000000-0000-4000-8000-000000000002'
  const laterChildPost = '10000000-0000-4000-8000-000000000003'
  const now = new Date('2026-12-04T12:00:00Z')

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('Banco de teste ausente')
    database = await openHubDatabase(databaseUrl)
    repository = new DrizzleThreadRepository(database.connection.db)
    for (const audience of ['adult', 'kids'] as const) {
      const spaceId = randomUUID()
      const channelId = randomUUID()
      await database.connection.db.insert(spaces).values({
        id: spaceId,
        slug: spaceId,
        name: 'Mural de teste',
        audience,
        accessConfig: { visibility: 'public', courses: [], roles: [] },
        createdAt: now,
        updatedAt: now,
      })
      await database.connection.db.insert(channels).values({
        id: channelId,
        spaceId,
        slug: channelId,
        name: 'Jogos',
        createdAt: now,
        updatedAt: now,
      })
      const post = (id: string, authorId = sharedId) => ({
        id,
        channelId,
        authorId,
        title: id,
        slug: id,
        body: 'Jogo',
        isShowcase: true,
        playId: randomUUID(),
        status: 'visible' as const,
        createdAt: now,
        lastActivityAt: now,
      })
      await database.connection.db
        .insert(threads)
        .values([
          post(audience === 'adult' ? adultPost : childPost),
          post(randomUUID(), stranger),
          { ...post(randomUUID()), status: 'hidden' },
          { ...post(randomUUID()), isShowcase: false },
          { ...post(randomUUID()), playId: null },
          ...(audience === 'kids' ? [post(laterChildPost)] : []),
        ])
    }
  }, 60_000)

  afterAll(async () => {
    await database?.close()
  })

  test('o mesmo UUID só retorna o público autorizado do adulto ou da criança', async () => {
    const adult = await repository.listFamilyShowcase({
      adults: [sharedId],
      children: [],
      limit: 20,
    })
    expect(adult.map((row) => [row.threadId, row.authorKind])).toEqual([[adultPost, 'adult']])
    const child = await repository.listFamilyShowcase({
      adults: [],
      children: [sharedId],
      limit: 20,
    })
    expect(child.map((row) => [row.threadId, row.authorKind])).toEqual([
      [laterChildPost, 'child'],
      [childPost, 'child'],
    ])
  })

  test('a união deduplica os autores, respeita o limite e desempata pela chave', async () => {
    const rows = await repository.listFamilyShowcase({
      adults: [sharedId, sharedId],
      children: [sharedId, sharedId],
      limit: 2,
    })
    expect(rows.map((row) => row.threadId)).toEqual([laterChildPost, childPost])
    expect(await repository.listFamilyShowcase({ adults: [], children: [], limit: 20 })).toEqual([])
    expect(
      await repository.listFamilyShowcase({ adults: [sharedId], children: [], limit: 0 }),
    ).toEqual([])
  })
})
