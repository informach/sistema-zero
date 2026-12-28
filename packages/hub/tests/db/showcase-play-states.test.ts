import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { HubActorIdentityDeniedError } from '../../src/domain/identity/hub-actor-identity'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { channels, spaces, threads } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleShowcasePlayStates } from '../../src/infrastructure/persistence/drizzle/showcase-play-states.repository'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

const baseUrl = process.env.HUB_GENERAL_TEST_DATABASE_URL

/**
 * MP-48 (28/12/2026): o estado de revisão dos posts de vitrine pelo `playId`, no Postgres real. A
 * fila das publicações do Admin lê por aqui: só a equipe, só o Mural da plataforma (o mural da
 * instituição é da escola) e só os `playId` pedidos.
 */
describe.skipIf(!baseUrl)('MP-48: o estado das publicações do Mural pelo playId', () => {
  let connection: DbConnection
  let admin: ReturnType<typeof postgres>
  const databaseName = `mp48_hub_showcase_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!baseUrl) throw new Error('Informe base loopback descartável')
    const url = new URL(baseUrl)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Loopback required')
    admin = postgres(url.toString(), { max: 1 })
    await admin.unsafe(`create database "${databaseName}"`)
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin) {
      await admin.unsafe(`drop database if exists "${databaseName}"`)
      await admin.end({ timeout: 5 })
    }
  })

  async function mural(institution: boolean) {
    const spaceId = randomUUID(),
      channelId = randomUUID(),
      now = new Date()
    await connection.db.insert(spaces).values({
      id: spaceId,
      slug: spaceId,
      name: 'Mural',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      ...(institution
        ? {
            wallKind: 'instituicao',
            institutionId: randomUUID(),
            institutionKind: 'escola',
            institutionName: 'Escola privada',
            institutionStatus: 'em_uso',
            institutionSyncVersion: 1,
          }
        : {}),
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(channels).values({
      id: channelId,
      spaceId,
      slug: channelId,
      name: 'Jogos',
      createdAt: now,
      updatedAt: now,
    })
    return channelId
  }

  async function post(
    channelId: string,
    playId: string,
    status: 'pending' | 'visible' | 'hidden',
    createdAt: Date,
  ) {
    const id = randomUUID()
    await connection.db.insert(threads).values({
      id,
      channelId,
      authorId: randomUUID(),
      title: 'Coleta na floresta',
      slug: id,
      body: 'Meu jogo',
      isShowcase: true,
      playId,
      status,
      createdAt,
      lastActivityAt: createdAt,
    })
    return id
  }

  test('a equipe lê o estado de cada post dos playIds pedidos, do mais novo para o mais velho', async () => {
    const platform = await mural(false),
      school = await mural(true),
      playA = randomUUID(),
      playB = randomUUID(),
      other = randomUUID(),
      t0 = new Date('2026-12-20T12:00:00.000Z'),
      t1 = new Date('2026-12-21T12:00:00.000Z')
    const hiddenA = await post(platform, playA, 'hidden', t0)
    const visibleA = await post(platform, playA, 'visible', t1)
    const pendingB = await post(platform, playB, 'pending', t0)
    // O mural da escola e outro jogo não entram.
    await post(school, playB, 'visible', t1)
    await post(platform, other, 'visible', t1)
    const reader = new DrizzleShowcasePlayStates(connection.db)
    const staff = hubGeneralIdentityFixture().adult('staff')
    const rows = await reader.read([playA.toUpperCase(), playB], staff)
    const of = (playId: string) =>
      rows
        .filter((row) => row.playId === playId)
        .map((row) => [row.threadId, row.status, row.audience])
    expect(of(playA)).toEqual([
      [visibleA, 'visible', 'kids'],
      [hiddenA, 'hidden', 'kids'],
    ])
    expect(of(playB)).toEqual([[pendingB, 'pending', 'kids']])
    expect(rows.length).toBe(3)
    expect(await reader.read([], staff)).toEqual([])
  })

  test('quem não é da equipe não lê', async () => {
    const reader = new DrizzleShowcasePlayStates(connection.db)
    const customer = hubGeneralIdentityFixture().adult('customer')
    expect(
      await reader.read([randomUUID()], customer).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(HubActorIdentityDeniedError)
  })
})
