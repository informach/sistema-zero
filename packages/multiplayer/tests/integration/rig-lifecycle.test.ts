import { expect, test } from 'bun:test'
import postgres from 'postgres'
import { createMultiplayerRig, RigSetupCleanupError } from '../helpers/rig'

// Infrastructure probe only; real application authorization is exercised in rig-hosting.test.ts.
test('rig usa HTTP real, relógio e SQL, e reinicia apenas o nó selecionado', async () => {
  const rig = await createMultiplayerRig({
    services: async (context) => ({
      nodes: new Map(
        ['one', 'two'].map((id) => [
          id,
          async () => {
            const server = Bun.serve({
              hostname: '127.0.0.1',
              port: 0,
              async fetch() {
                const [row] = await context.db.sql<
                  { slots: number }[]
                >`select count(*)::int as slots from multiplayer.author_room_slots where profile_id=${context.authorProfileId}`
                return Response.json({
                  id,
                  slots: row?.slots,
                  at: context.clock.now().toISOString(),
                })
              },
            })
            return {
              url: server.url.origin,
              stop: async () => {
                await server.stop(true)
              },
            }
          },
        ]),
      ),
    }),
  })
  try {
    rig.clock.set('2027-01-01T00:00:00Z')
    await rig.db.insertAuthorSlot({ profileId: rig.authorProfileId, slot: 1 })
    const first = await rig.startNode('one')
    await rig.startNode('two')
    expect(await (await rig.api.request('GET', '/probe', { node: 'one' })).json()).toEqual({
      id: 'one',
      slots: 1,
      at: '2027-01-01T00:00:00.000Z',
    })
    await rig.stopNode('one')
    await expect(
      fetch(`${first.url}/probe`, { signal: AbortSignal.timeout(2000) }),
    ).rejects.toThrow()
    expect((await rig.api.request('GET', '/probe', { node: 'two' })).status).toBe(200)
    const restarted = await rig.startNode('one')
    expect(restarted.generation).toBe(first.generation + 1)
    rig.clock.set('2027-01-02T00:00:00Z')
    expect(await (await rig.api.request('GET', '/probe', { node: 'one' })).json()).toMatchObject({
      at: '2027-01-02T00:00:00.000Z',
      slots: 1,
    })
    await expect(
      rig.api.request('GET', 'https://example.invalid', { node: 'one' }),
    ).rejects.toThrow()
    await expect(rig.api.request('GET', '//example.invalid', { node: 'one' })).rejects.toThrow()
  } finally {
    await rig.dispose()
  }
  await expect(rig.startNode('one')).rejects.toThrow()
}, 60_000)

test('limpeza SQL recusada por conexão externa pode ser repetida sem perder o banco próprio', async () => {
  const parent = await createMultiplayerRig()
  const rig = await createMultiplayerRig({ isolatedDatabase: true })
  const databaseName = new URL(rig.db.databaseUrl).pathname.slice(1)
  const blocker = postgres(rig.db.databaseUrl, { max: 1 })
  try {
    await blocker`select 1`
    await expect(rig.dispose()).rejects.toThrow()
    await blocker.end({ timeout: 5 })
    await rig.dispose()
    const [count] = await parent.db.sql`
      select count(*)::int as count from pg_database where datname=${databaseName}`
    expect(count?.count).toBe(0)
  } finally {
    await blocker.end({ timeout: 5 })
    await rig.dispose()
    await parent.dispose()
  }
}, 30_000)

test('preparo parcial limpa recursos registrados e preserva ambas as causas se a limpeza falha', async () => {
  const original = new Error('injected setup failure')
  const cleanup = new Error('injected cleanup failure')
  let closed = false
  let attempts = 0
  const result = await createMultiplayerRig({
    services: async (context) => {
      context.own(async () => {
        closed = true
      })
      context.own(async () => {
        if (++attempts === 1) throw cleanup
      })
      throw original
    },
  }).then(
    () => null,
    (error: unknown) => error,
  )
  if (!(result instanceof RigSetupCleanupError)) throw new Error('Expected retained cleanup handle')
  try {
    expect(result.errors[0]).toBe(original)
    expect(result.errors[1]).toBeInstanceOf(AggregateError)
    expect(result.errors[1].errors).toContain(cleanup)
    expect(closed).toBe(true)
  } finally {
    await result.retryCleanup()
  }
  expect(attempts).toBe(2)
}, 30_000)

test('sem factories de domínio o rig recusa publicação e direito, sem sucesso implícito', async () => {
  const rig = await createMultiplayerRig<
    Record<string, never>,
    Record<string, never>,
    Record<string, never>,
    unknown,
    unknown
  >()
  try {
    await expect(rig.seedPublication({}, {})).rejects.toThrow('factory real de publicação')
    await expect(rig.grantInterval(rig.authorProfileId, {})).rejects.toThrow(
      'factory real de direitos',
    )
  } finally {
    await rig.dispose()
  }
}, 30_000)

test('descarte aguarda seed SQL em andamento, recusa novos trabalhos e permite repetir limpeza', async () => {
  let release!: () => void
  let entered!: () => void
  const gate = new Promise<void>((done) => {
    release = done
  })
  const entering = new Promise<void>((done) => {
    entered = done
  })
  let attempts = 0
  let slotCount = 0
  const rig = await createMultiplayerRig({
    services: async (context) => {
      context.own(async () => {
        if (++attempts === 1) throw new Error('injected resource cleanup failure')
        slotCount = await context.db.countAuthorSlots(context.authorProfileId)
      })
      return {
        nodes: new Map(),
        fixtures: {
          // Infrastructure fixture: real SQL work, never an authorization response.
          async seedPublication(_binding: Record<string, never>, _manifest: Record<string, never>) {
            entered()
            await gate
            await context.db.insertAuthorSlot({ profileId: context.authorProfileId, slot: 1 })
          },
          async grantInterval(_profileId: string, _interval: Record<string, never>) {
            throw new Error('not configured')
          },
        },
      }
    },
  })
  const seed = rig.seedPublication({}, {})
  await entering
  const stopping = rig.dispose().then(
    () => null,
    (error: unknown) => error,
  )
  try {
    expect(attempts).toBe(0)
    await expect(rig.seedPublication({}, {})).rejects.toThrow('encerrando')
    release()
    await seed
    expect(await stopping).toBeInstanceOf(AggregateError)
    expect(attempts).toBe(1)
    await rig.dispose()
    expect(attempts).toBe(2)
    expect(slotCount).toBe(1)
  } finally {
    release()
    await seed
    await rig.dispose()
  }
}, 30_000)
