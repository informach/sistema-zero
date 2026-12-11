import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { CreateShowcaseThreadInput } from '../../src/domain/ports/thread-repository.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { channels, comments, spaces } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'

// Construtor (11/12/2026): a origem como dado do post (`threads.origem`, migration 0043) e o
// primeiro comentário visível de cada post numa leitura só (DISTINCT ON), no SQL de verdade.
const databaseUrl = process.env.TEST_DATABASE_URL
describe.skipIf(!databaseUrl)('o Mural do Construtor (PostgreSQL)', () => {
  let connection: DbConnection
  const ownedSpaces: string[] = []
  const now = new Date('2026-12-11T12:00:00Z')

  beforeAll(async () => {
    const url = new URL(databaseUrl!)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Use a dedicated loopback test database')
    connection = createDbConnection(databaseUrl!, { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  })
  afterEach(async () => {
    for (const id of ownedSpaces.splice(0))
      await connection.db.delete(spaces).where(eq(spaces.id, id))
  })
  afterAll(async () => {
    await connection?.close()
  })

  async function wall() {
    const spaceId = randomUUID(),
      channelId = randomUUID()
    ownedSpaces.push(spaceId)
    await connection.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Mural QA',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Parede',
      createdAt: now,
      updatedAt: now,
    })
    return { channelId, repo: new DrizzleThreadRepository(connection.db) }
  }
  const post = (
    channelId: string,
    authorId: string,
    extra: Partial<CreateShowcaseThreadInput> = {},
  ) => {
    const id = randomUUID()
    return {
      id,
      channelId,
      authorId,
      authorDisplayName: 'QA',
      authorPublic: false,
      title: 'Jogo',
      slug: id,
      body: 'Jogo',
      playId: randomUUID(),
      coverImageUrl: null,
      idempotencyKey: id,
      showcaseSourceKey: randomUUID().replaceAll('-', ''),
      now,
      ...extra,
    }
  }

  test('a origem é gravada, volta na leitura e a atualização troca a lista inteira', async () => {
    const { channelId, repo } = await wall()
    const author = randomUUID(),
      key = randomUUID().replaceAll('-', '')
    const input = post(channelId, author, {
      showcaseSourceKey: key,
      origem: [
        { tipo: 'pinta', quantidade: 2 },
        { tipo: 'recorded', quantidade: 1 },
      ],
    })
    const { thread } = await repo.createShowcaseThread(input)
    expect(thread.origem).toEqual([
      { tipo: 'pinta', quantidade: 2 },
      { tipo: 'recorded', quantidade: 1 },
    ])
    const antigo = (await repo.createShowcaseThread(post(channelId, author))).thread
    expect(antigo.origem).toBeNull()
    const updated = await repo.updateShowcaseThread({
      expectedChannelId: channelId,
      authorId: author,
      sourceKey: key,
      playId: thread.playId!,
      body: 'Versão 2',
      studioMeta: null,
      origem: [],
      now,
    })
    expect(updated?.thread.origem).toEqual([])
  })

  test('o primeiro comentário visível de cada post, sem pendente, oculto nem trocado', async () => {
    const { channelId, repo } = await wall()
    const author = randomUUID()
    const a = (await repo.createShowcaseThread(post(channelId, author))).thread
    const b = (await repo.createShowcaseThread(post(channelId, author))).thread
    const c = (await repo.createShowcaseThread(post(channelId, author))).thread
    const comentario = (threadId: string, body: string, minuto: number, extra = {}) => ({
      id: randomUUID(),
      threadId,
      authorId: randomUUID(),
      authorDisplayName: 'Ana',
      body,
      createdAt: new Date(now.getTime() + minuto * 60_000),
      ...extra,
    })
    await connection.db
      .insert(comments)
      .values([
        comentario(a.id, 'pendente', 1, { status: 'pending' }),
        comentario(a.id, 'oculto', 2, { status: 'hidden' }),
        comentario(a.id, 'trocado', 3, { movedAt: now }),
        comentario(a.id, 'o primeiro visível', 4),
        comentario(a.id, 'o segundo visível', 5),
        comentario(b.id, 'só pendente', 1, { status: 'pending' }),
      ])
    const primeiros = await repo.firstVisibleComments([a.id, b.id, c.id], {
      viewerId: author,
    })
    expect(primeiros.map((item) => [item.threadId, item.body])).toEqual([
      [a.id, 'o primeiro visível'],
    ])
    expect(await repo.firstVisibleComments([], { viewerId: author })).toEqual([])
  })
})
