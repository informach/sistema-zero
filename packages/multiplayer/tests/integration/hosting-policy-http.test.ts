import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { createStudioHostingPolicy } from '../../../members/src/studio-hosting-composition'
import { createStudioHostingNode } from '../../../members/tests/helpers/studio-hosting'
import { createHostingFactsFixture } from '../helpers/hosting-facts'
import { createPublicationBindingRig, publicationOwnerHash } from '../helpers/publication-binding'

test('rota HTTP real usa autoria atual, prazo do autor e modo correspondente à publicação', async () => {
  const rig = await createPublicationBindingRig(),
    environment = assertDisposableEnvironment(process.env),
    connection = createDbConnection(environment.databaseUrl, { max: 3 }),
    token = randomUUID() + randomUUID()
  let node: Awaited<ReturnType<typeof createStudioHostingNode>> | undefined
  try {
    let now = '2027-02-01T00:00:00Z'
    const service = createStudioHostingPolicy({
      db: connection.db,
      env: rig.hostingConfig,
      clock: () => new Date(now),
    })
    if (!service) throw new Error('A configuração completa não produziu a política de hospedagem.')
    const { publication, state } = await rig.publishOwnedFixture()
    const facts = createHostingFactsFixture(connection)
    const factsBinding = {
      publicationId: publication.publicationId,
      revision: state.activeRevision,
      accountId: publication.input.accountId,
      profileId: publication.input.authorId,
      audience: 'kids' as const,
      ownershipVersion: 1,
      space: { kind: 'public' as const, id: null },
    }
    await facts(factsBinding, {
      capability: 'single-player',
      startsAt: '2027-01-01T00:00:00Z',
      endsAt: '2027-02-01T00:00:00Z',
    })
    node = await createStudioHostingNode({ hostingPolicy: service, internalToken: token })
    const endpoint = `${node.url}/members/internal/authorize-execution`
    const request = (mode: 'individual' | 'multiplayer', credential = token) =>
      fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': credential },
        body: JSON.stringify({
          publicationId: publication.publicationId,
          revision: state.activeRevision,
          mode,
        }),
        signal: AbortSignal.timeout(10000),
      })
    expect((await request('individual', 'missing')).status).toBe(401)
    const allowed = await request('individual')
    expect(allowed.status).toBe(200)
    expect(allowed.headers.get('cache-control')).toBe('private, no-store')
    expect(await allowed.json()).toMatchObject({
      allowed: true,
      mode: 'individual',
      effectiveEnd: '2028-02-01T00:00:00.000Z',
      binding: { profileId: publication.input.authorId },
    })
    expect(await (await request('multiplayer')).json()).toMatchObject({
      allowed: false,
      reason: 'PROTOCOL_MISMATCH',
    })
    now = '2028-02-01T00:00:00Z'
    expect(await (await request('individual')).json()).toMatchObject({
      allowed: false,
      reason: 'ACCESS_ENDED',
    })
    await facts(factsBinding, {
      capability: 'single-player',
      startsAt: '2028-02-01T00:00:00Z',
      endsAt: '2028-08-01T00:00:00Z',
    })
    expect(await (await request('individual')).json()).toMatchObject({
      allowed: true,
      binding: { publicationId: publication.publicationId, revision: state.activeRevision },
    })
    // Same identifier and revision after renewal; the artifact is not republished.
    const retained = await rig.runtime.command({
      operation: 'get',
      playId: publication.publicationId,
      owner: publicationOwnerHash(publication.input.authorId, publication.input.accountId),
    })
    expect(retained.body).toMatchObject({ activeRevision: state.activeRevision })
    await rig.auth
      .sql`update auth.profiles set status='archived' where id=${publication.input.authorId}`
    const unavailable = await request('individual')
    expect(unavailable.status).toBe(503)
    expect(await unavailable.json()).toMatchObject({ error: { code: 'OWNERSHIP_UNRESOLVED' } })
    const [count] =
      await rig.sql`select count(*)::int as count from members.entitlements where user_id in (${publication.input.accountId},${publication.input.authorId})`
    expect(count?.count).toBe(0)
  } finally {
    try {
      await node?.dispose()
    } finally {
      try {
        await connection.close()
      } finally {
        await rig.dispose()
      }
    }
  }
}, 120000)

test('rota de hospedagem sem dependências e credencial configuradas falha fechada mesmo em teste', async () => {
  const node = await createStudioHostingNode({})
  try {
    const response = await fetch(`${node.url}/members/internal/authorize-execution`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        publicationId: randomUUID(),
        revision: 'a'.repeat(64),
        mode: 'individual',
      }),
    })
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } })
  } finally {
    await node.dispose()
  }
})

test('calendário bissexto encerra a graça no instante exato e renovação conserva endereço e artefato', async () => {
  const rig = await createPublicationBindingRig()
  const connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
    max: 3,
  })
  const token = randomUUID() + randomUUID()
  let node: Awaited<ReturnType<typeof createStudioHostingNode>> | undefined
  try {
    let now = '2028-02-19T23:59:59.999Z'
    const service = createStudioHostingPolicy({
      db: connection.db,
      env: rig.hostingConfig,
      clock: () => new Date(now),
    })
    if (!service) throw new Error('A configuração completa não produziu a política de hospedagem.')
    const { publication, state, ownerHash } = await rig.publishOwnedFixture()
    const binding = {
      publicationId: publication.publicationId,
      revision: state.activeRevision,
      accountId: publication.input.accountId,
      profileId: publication.input.authorId,
      audience: 'kids' as const,
      ownershipVersion: 1,
      space: { kind: 'public' as const, id: null },
    }
    // These are explicit normalized manual facts, not a simulated payment or institution grant.
    const facts = createHostingFactsFixture(connection)
    await facts(binding, {
      capability: 'single-player',
      startsAt: '2028-02-20T10:15:30.123Z',
      endsAt: '2028-02-29T10:15:30.123Z',
    })
    node = await createStudioHostingNode({ hostingPolicy: service, internalToken: token })
    const endpoint = `${node.url}/members/internal/authorize-execution`
    const request = () =>
      fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': token },
        body: JSON.stringify({
          publicationId: binding.publicationId,
          revision: binding.revision,
          mode: 'individual',
        }),
        signal: AbortSignal.timeout(10000),
      })
    for (const [instant, allowed] of [
      ['2028-02-20T10:15:30.122Z', false],
      ['2028-02-20T10:15:30.123Z', true],
      ['2028-02-29T10:15:30.123Z', true],
      ['2029-02-28T10:15:30.122Z', true],
      ['2029-02-28T10:15:30.123Z', false],
    ] as const) {
      now = instant
      const response = await request()
      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        allowed,
        binding: { publicationId: binding.publicationId, revision: binding.revision },
        ...(allowed ? { effectiveEnd: '2029-02-28T10:15:30.123Z' } : {}),
      })
    }
    await facts(binding, {
      capability: 'single-player',
      startsAt: '2031-01-01T00:00:00Z',
      endsAt: '2031-02-01T00:00:00Z',
    })
    expect(await (await request()).json()).toMatchObject({
      allowed: false,
      reason: 'ACCESS_ENDED',
    })
    await facts(binding, {
      capability: 'single-player',
      startsAt: now,
      endsAt: '2029-08-28T10:15:30.123Z',
    })
    expect(await (await request()).json()).toMatchObject({
      allowed: true,
      effectiveEnd: '2030-08-28T10:15:30.123Z',
      binding: { publicationId: binding.publicationId, revision: binding.revision },
    })
    const retained = await rig.runtime.command({
      operation: 'get',
      playId: publication.publicationId,
      owner: ownerHash,
    })
    expect(retained.status).toBe(200)
    expect(retained.body).toEqual(state)
  } finally {
    try {
      await node?.dispose()
    } finally {
      try {
        await connection.close()
      } finally {
        await rig.dispose()
      }
    }
  }
}, 120000)

test('pendência retorna indisponibilidade sem declarar prazo encerrado e outra fonte confirmada continua válida', async () => {
  const rig = await createPublicationBindingRig(),
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
      max: 3,
    }),
    token = randomUUID() + randomUUID()
  let node: Awaited<ReturnType<typeof createStudioHostingNode>> | undefined
  try {
    const service = createStudioHostingPolicy({
      db: connection.db,
      env: rig.hostingConfig,
      clock: () => new Date('2027-01-15T00:00:00Z'),
    })
    if (!service) throw new Error('Controlled hosting configuration unavailable')
    const { publication, state } = await rig.publishOwnedFixture()
    const facts = createHostingFactsFixture(connection)
    const target = {
      publicationId: publication.publicationId,
      revision: state.activeRevision,
      accountId: publication.input.accountId,
      profileId: publication.input.authorId,
      audience: 'kids' as const,
      ownershipVersion: 1,
      space: { kind: 'public' as const, id: null },
    }
    const first = await facts(target, { capability: 'single-player' })
    await facts(target, { id: first.sourceId, review: true, capability: 'single-player' })
    node = await createStudioHostingNode({ hostingPolicy: service, internalToken: token })
    const endpoint = `${node.url}/members/internal/authorize-execution`
    const request = () =>
      fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': token },
        body: JSON.stringify({
          publicationId: publication.publicationId,
          revision: state.activeRevision,
          mode: 'individual',
        }),
        signal: AbortSignal.timeout(10000),
      })
    const pending = await request()
    expect(pending.status).toBe(503)
    expect(await pending.json()).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } })
    await facts(target, { kind: 'manual', capability: 'single-player' })
    const independent = await request()
    expect(independent.status).toBe(200)
    expect(await independent.json()).toMatchObject({ allowed: true, mode: 'individual' })
  } finally {
    try {
      await node?.dispose()
    } finally {
      try {
        await connection.close()
      } finally {
        await rig.dispose()
      }
    }
  }
}, 120000)
