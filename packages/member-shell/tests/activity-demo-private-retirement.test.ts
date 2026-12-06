import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  DEMO_PRIVATE_PURPOSE,
  DemoPrivateJobSchema,
  demoPrivateObjectKey,
  demoPrivateTombstone,
} from '@sistemazero/core/activity-demo-private'

mock.module('server-only', () => ({}))
const { fenceDemoPrivateObject, drainDemoPrivateRetirements } = await import(
  '../src/server/activity-demo-private-retirement'
)

function job() {
  const permit = {
    permitId: randomUUID(),
    accountId: randomUUID(),
    demoId: randomUUID(),
    stepId: randomUUID(),
    sha256: 'a'.repeat(64),
  }
  return DemoPrivateJobSchema.parse({
    purpose: DEMO_PRIVATE_PURPOSE,
    operationId: randomUUID(),
    intentHash: 'b'.repeat(64),
    manifestHash: 'c'.repeat(64),
    permit: { ...permit, storageKey: demoPrivateObjectKey(permit) },
    lease: {
      attempt: 1,
      token: randomUUID(),
      claimedAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    },
  })
}

/** Explicit storage double. SQL/HTTP qualification is in the Members GUID test. */
function memoryStorage(initial?: Uint8Array) {
  let bytes = initial,
    version = 1
  return {
    async head(_key: string) {
      return bytes ? { etag: String(version), contentLength: bytes.length } : null
    },
    async read(_key: string) {
      if (!bytes) throw new Error('missing')
      return bytes
    },
    async create(_key: string, body: Uint8Array) {
      if (bytes) return false
      bytes = body.slice()
      version++
      return true
    },
    async replace(_key: string, body: Uint8Array, etag: string) {
      if (!bytes || etag !== String(version)) return false
      bytes = body.slice()
      version++
      return true
    },
  }
}

describe('private demo same-key retirement', () => {
  test('tombstone wins before the delayed conditional upload; source bytes cannot reappear', async () => {
    const intent = job(),
      storage = memoryStorage()
    const proof = await fenceDemoPrivateObject(intent, storage)
    expect(proof.job.permit.storageKey).toBe(intent.permit.storageKey)
    expect(
      await storage.create(
        intent.permit.storageKey,
        new TextEncoder().encode('{"private":"project"}'),
      ),
    ).toBe(false)
    expect(new TextDecoder().decode(await storage.read(intent.permit.storageKey))).toBe(
      demoPrivateTombstone(intent),
    )
  })

  test('upload wins first; CAS replaces its current version and verifies exact marker', async () => {
    const intent = job(),
      storage = memoryStorage(new TextEncoder().encode('{"private":"project"}'))
    const original = await storage.head(intent.permit.storageKey)
    await fenceDemoPrivateObject(intent, storage)
    expect((await storage.head(intent.permit.storageKey))?.etag === original?.etag).toBe(false)
    expect(new TextDecoder().decode(await storage.read(intent.permit.storageKey))).toBe(
      demoPrivateTombstone(intent),
    )
  })

  test('a writer racing absent→create is replaced with CAS; CAS misses retry boundedly', async () => {
    const intent = job(),
      storage = memoryStorage()
    let raced = false
    const proof = await fenceDemoPrivateObject(intent, {
      ...storage,
      async create(key, bytes) {
        if (!raced) {
          raced = true
          await storage.create(key, new Uint8Array([1, 2, 3]))
          return false
        }
        return storage.create(key, bytes)
      },
    })
    expect(raced).toBe(true)
    expect(proof.etag.length > 0).toBe(true)
    expect(new TextDecoder().decode(await storage.read(intent.permit.storageKey))).toBe(
      demoPrivateTombstone(intent),
    )
  })

  test('read mismatch or expired lease cannot produce an ACK', async () => {
    const intent = job(),
      storage = memoryStorage()
    const failed = await fenceDemoPrivateObject(intent, {
      ...storage,
      async read() {
        return new Uint8Array([0])
      },
    }).then(
      () => false,
      () => true,
    )
    expect(failed).toBe(true)
    const expired = await fenceDemoPrivateObject(
      intent,
      storage,
      () => new Date(intent.lease.expiresAt),
    ).then(
      () => false,
      () => true,
    )
    expect(expired).toBe(true)
  })

  test('worker uses only private claim/ACK, no legacy finalize, UGC deletion or project read', async () => {
    const intent = job(),
      paths: string[] = []
    const result = await drainDemoPrivateRetirements({
      storage: memoryStorage(),
      gateway: {
        async gatewayFetchHmac(path, options) {
          paths.push(path)
          if (path.endsWith('/claim'))
            return paths.length === 1
              ? { status: 200, body: { job: intent } }
              : { status: 204, body: null }
          if (
            path.endsWith('/confirm') &&
            options.body &&
            typeof options.body === 'object' &&
            'tombstoneSha256' in options.body
          )
            return {
              status: 200,
              body: {
                purpose: DEMO_PRIVATE_PURPOSE,
                state: 'confirmed',
                operationId: intent.operationId,
                permitId: intent.permit.permitId,
                intentHash: intent.intentHash,
                manifestHash: intent.manifestHash,
                tombstoneSha256: options.body.tombstoneSha256,
                completedAt: new Date().toISOString(),
              },
            }
          throw new Error('unexpected path')
        },
      },
    })
    expect(result).toEqual({ completed: 1, failed: 0, unavailable: false })
    expect(paths).toEqual([
      '/members/internal/activity-demo-private/claim',
      '/members/internal/activity-demo-private/confirm',
      '/members/internal/activity-demo-private/claim',
    ])
  })
})
