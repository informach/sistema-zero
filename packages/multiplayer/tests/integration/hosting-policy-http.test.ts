import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { createStudioHostingPolicy } from '../../../members/src/studio-hosting-composition'
import { createStudioHostingNode } from '../../../members/tests/helpers/studio-hosting'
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
    await rig.sql`insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,capability,starts_at,ends_at,status,evidence_hash,created_at)
      values (${randomUUID()},${publication.input.accountId},${publication.input.authorId},'purchase',${randomUUID()},1,'single-player','2027-01-01T00:00:00Z','2027-02-01T00:00:00Z','confirmed',${'b'.repeat(64)},now())`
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
    await rig.sql`insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,capability,starts_at,ends_at,status,evidence_hash,created_at)
      values (${randomUUID()},${publication.input.accountId},${publication.input.authorId},'purchase',${randomUUID()},1,'single-player','2028-02-01T00:00:00Z','2028-08-01T00:00:00Z','confirmed',${'c'.repeat(64)},now())`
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
