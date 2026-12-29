import { afterEach, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { canonicalRulesBytes } from '@sistemazero/core/multiplayer'
import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { DurableRoomArtifacts } from '../../src/infrastructure/origin/durable-room-artifacts'
import { SavedProjectArtifacts } from '../../src/infrastructure/origin/saved-project-artifacts'
import { StudioRuntimeRoomLeases } from '../../src/infrastructure/origin/studio-runtime-room-leases'
import { FileCheckpointStore } from '../../src/infrastructure/storage/file-checkpoint-store'
import { JournalCipher, parseJournalKeys } from '../../src/infrastructure/storage/journal-cipher'
import { journalRing } from '../helpers/journal-keys'

const stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops.splice(0)) stop()
})

const capability = `${'t'.repeat(24)}.${'Q'.repeat(43)}`

/** O studio-runtime de verdade (loopback): responde o lease como o teste mandar. */
function runtime(answer: (request: Request) => Response | Promise<Response>) {
  const calls: { method: string; path: string; cookie: string | null }[] = []
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch(request) {
      const path = new URL(request.url).pathname
      calls.push({ method: request.method, path, cookie: request.headers.get('cookie') })
      if (path === '/v1/elsewhere') return new Response(null, { status: 204 })
      return answer(request)
    },
  })
  stops.push(() => server.stop(true))
  const base = `http://127.0.0.1:${server.port}`
  const failures: string[] = []
  const leases = new StudioRuntimeRoomLeases({
    runtimeBase: new URL(base),
    allowLoopbackHttp: true,
    onUnavailable: (name) => failures.push(name),
  })
  return { base, url: `${base}/v1/room-leases/${capability}`, calls, leases, failures }
}

describe('o lease do pin no studio-runtime (MP-27)', () => {
  test('soltar: 204, 200 e 404 contam como solto; o resto fica para a varredura', async () => {
    for (const [status, expected] of [
      [204, true],
      [200, true],
      [404, true],
      [500, false],
      [403, false],
      [302, false],
    ] as const) {
      const r = runtime(() =>
        status === 302
          ? new Response(null, { status, headers: { location: '/v1/elsewhere' } })
          : new Response(status === 204 ? null : '{}', { status }),
      )
      expect(await r.leases.release(r.url)).toBe(expected)
      // Um pedido só, sem seguir redirecionamento e sem cookie.
      expect(r.calls).toEqual([
        { method: 'DELETE', path: `/v1/room-leases/${capability}`, cookie: null },
      ])
    }
  })

  test('rede fora não solta nem lança', async () => {
    const r = runtime(() => new Response(null, { status: 204 }))
    const leases = new StudioRuntimeRoomLeases({
      runtimeBase: new URL('http://127.0.0.1:9'),
      allowLoopbackHttp: true,
    })
    expect(await leases.release('http://127.0.0.1:9/v1/room-leases/x')).toBe(false)
    expect(await leases.renew('http://127.0.0.1:9/v1/room-leases/x')).toBeNull()
    expect(r.calls).toEqual([])
  })

  test('capacidade gravada fora da origem do runtime não sai daqui', async () => {
    const r = runtime(() => new Response(null, { status: 204 }))
    const other = runtime(() => new Response(null, { status: 204 }))
    expect(await r.leases.release(other.url)).toBe(false)
    expect(await r.leases.renew(other.url)).toBeNull()
    expect(other.calls).toEqual([])
    expect(r.failures).toContain('lease-outside-runtime')
  })

  test('renovar: 200 com o prazo novo; resposta estranha ou status diferente não renova', async () => {
    const until = Date.UTC(2026, 11, 25, 12)
    const ok = runtime(() => Response.json({ leaseUntil: until }))
    expect(await ok.leases.renew(ok.url)).toEqual(new Date(until))
    expect(ok.calls).toEqual([
      { method: 'POST', path: `/v1/room-leases/${capability}`, cookie: null },
    ])
    for (const answer of [
      () => Response.json({ leaseUntil: 'amanhã' }),
      () => Response.json({ leaseUntil: until, extra: 1 }),
      () => Response.json({ leaseUntil: until }, { status: 404 }),
      () => new Response('não é json'),
    ]) {
      const r = runtime(answer)
      expect(await r.leases.renew(r.url)).toBeNull()
    }
  })
})

describe('a retomada da sala da publicação não lê o studio-runtime (MP-27)', () => {
  test('a cópia durável guarda o projeto publicado e o devolve à memória de outro processo', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mp-pub-artifact-'))
    stops.push(() => rmSync(dir, { recursive: true, force: true }))
    const blobs = new FileCheckpointStore(dir)
    const cipher = new JournalCipher(parseJournalKeys(journalRing('k1')))
    const rulesHash = createHash('sha256')
      .update(canonicalRulesBytes(race2d as never))
      .digest('hex')
    const origin: RoomOrigin = {
      kind: 'publication',
      binding: {
        publicationId: randomUUID(),
        revision: 'c'.repeat(64),
        accountId: randomUUID(),
        profileId: randomUUID(),
        audience: 'kids',
        ownershipVersion: 1,
        space: { kind: 'public', id: null },
      },
    }
    const project = { id: 'projeto-publicado', name: 'Corrida' }
    const first = new SavedProjectArtifacts()
    first
      .reserve(origin, { project, rules: race2d as never, declarationRules: null, rulesHash }, 100)
      ?.commit(new Date())
    const roomId = randomUUID()
    await new DurableRoomArtifacts({ blobs, cipher, saved: first }).persist({
      roomId,
      origin,
      rulesHash,
      rules: race2d,
    })
    // Outro processo, sem nada na memória: volta pela cópia, com o projeto.
    const second = new SavedProjectArtifacts()
    const rules = await new DurableRoomArtifacts({ blobs, cipher, saved: second }).load({
      roomId,
      origin,
      rulesHash,
      now: new Date(),
    })
    expect(rules).toEqual(race2d)
    expect(second.artifact(origin)?.project).toEqual(project)
  })
})
