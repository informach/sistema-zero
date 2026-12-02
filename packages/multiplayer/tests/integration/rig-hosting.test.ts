import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createHostingRig } from '../helpers/hosting-rig'
import type { RigHttpOptions } from '../helpers/service-nodes'

test('rig compõe autoria, publicação e política reais, sem fabricar autorização', async () => {
  const rig = await createHostingRig()
  try {
    rig.clock.set('2027-01-15T00:00:00Z')
    const unsupportedManifest = { code: 'console.log("fixture")', mode: 'multiplayer' }
    await expect(rig.seedPublication({ audience: 'kids' }, unsupportedManifest)).rejects.toThrow()
    const seeded = await rig.seedPublication(
      { audience: 'kids' },
      { code: 'console.log("MP09: real publication")' },
    )
    const binding = structuredClone(seeded.binding)
    // A caller changing a returned fixture must never become the authority of a later seed.
    seeded.binding.accountId = randomUUID()
    seeded.binding.profileId = randomUUID()
    expect(binding.audience).toBe('kids')
    const body = {
      publicationId: binding.publicationId,
      revision: binding.revision,
      mode: 'individual',
    }
    const request = (node = 'members-one', actor: RigHttpOptions['actor'] = rig.actor) =>
      rig.api.request('POST', '/members/internal/authorize-execution', { node, actor, body })
    const first = await rig.startNode('members-one')
    await rig.startNode('members-two')
    expect((await request('members-one', { headers: {} })).status).toBe(401)
    expect(await (await request()).json()).toMatchObject({ allowed: false })
    await expect(rig.grantInterval(randomUUID(), {})).rejects.toThrow('autoria provada')
    await expect(rig.grantInterval(binding.profileId, { startsAt: 'invalid' })).rejects.toThrow()
    await rig.grantInterval(binding.profileId, {
      capability: 'single-player',
      startsAt: '2027-01-01T00:00:00Z',
      endsAt: '2027-02-01T00:00:00Z',
    })
    for (const node of ['members-one', 'members-two']) {
      const response = await request(node)
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect(await response.json()).toMatchObject({
        allowed: true,
        effectiveEnd: '2028-02-01T00:00:00.000Z',
        binding: { profileId: binding.profileId, revision: binding.revision },
      })
    }
    const wrongMode = await rig.api.request('POST', '/members/internal/authorize-execution', {
      node: 'members-one',
      actor: rig.actor,
      body: { ...body, mode: 'multiplayer' },
    })
    expect(await wrongMode.json()).toMatchObject({ allowed: false, reason: 'PROTOCOL_MISMATCH' })
    await rig.stopNode('members-one')
    await expect(fetch(first.url, { signal: AbortSignal.timeout(2000) })).rejects.toThrow()
    expect((await request('members-two')).status).toBe(200)
    const restarted = await rig.startNode('members-one')
    expect(restarted.generation).toBe(2)
    rig.clock.set('2028-02-01T00:00:00Z')
    for (const node of ['members-one', 'members-two'])
      expect(await (await request(node)).json()).toMatchObject({
        allowed: false,
        reason: 'ACCESS_ENDED',
      })
    await rig.grantInterval(binding.profileId, {
      capability: 'single-player',
      startsAt: '2028-02-01T00:00:00Z',
      endsAt: '2028-08-01T00:00:00Z',
    })
    expect(await (await request()).json()).toMatchObject({ allowed: true, binding })
    await rig.db.sql`update auth.profiles set status='archived' where id=${binding.profileId}`
    const archived = await request()
    expect(archived.status).toBe(503)
    expect(await archived.json()).toMatchObject({ error: { code: 'OWNERSHIP_UNRESOLVED' } })
    await expect(rig.grantInterval(binding.profileId, {})).rejects.toMatchObject({
      code: 'OWNERSHIP_UNRESOLVED',
    })
    const [count] = await rig.db.sql`
      select count(*)::int as count from members.entitlements where user_id in
      (${binding.profileId},${binding.accountId})`
    expect(count?.count).toBe(0)
  } finally {
    await rig.dispose()
  }
}, 120_000)
