import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import {
  ATTEMPT_OBJECT_PURPOSE,
  AttemptObjectJobSchema,
  attemptObjectKey,
  attemptObjectTombstone,
} from '@sistemazero/core/activity-attempts'

mock.module('server-only', () => ({}))
const { drainAttemptObjectRetirements } = await import(
  '../src/server/activity-attempt-object-retirement'
)

/** P1-11 F2: o trabalhador sobrescreve o arquivo abandonado com a lápide e confirma ao Members. */
function job() {
  const ids = {
    permitId: randomUUID(),
    ownerId: randomUUID(),
    stepId: randomUUID(),
    sha256: 'a'.repeat(64),
  }
  return AttemptObjectJobSchema.parse({
    purpose: ATTEMPT_OBJECT_PURPOSE,
    reason: 'abandoned',
    intentHash: 'b'.repeat(64),
    permit: {
      ...ids,
      ownerKind: 'attempt',
      writerProfileId: randomUUID(),
      storageKey: attemptObjectKey(ids),
    },
    lease: {
      attempt: 1,
      token: randomUUID(),
      claimedAt: new Date(Date.now() - 1000).toISOString(),
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    },
  })
}
function memoryStorage(initial?: Uint8Array) {
  let bytes = initial,
    version = 1
  return {
    read: async () => {
      if (!bytes) throw new Error('missing')
      return bytes
    },
    head: async () => (bytes ? { etag: String(version), contentLength: bytes.length } : null),
    create: async (_key: string, body: Uint8Array) => {
      if (bytes) return false
      bytes = body.slice()
      version++
      return true
    },
    replace: async (_key: string, body: Uint8Array, etag: string) => {
      if (!bytes || etag !== String(version)) return false
      bytes = body.slice()
      version++
      return true
    },
    current: () => (bytes ? new TextDecoder().decode(bytes) : null),
  }
}

describe('F2: fila dos arquivos das tentativas', () => {
  test('o arquivo vira lápide, o Members confirma e a fila vazia encerra', async () => {
    const intent = job(),
      storage = memoryStorage(new TextEncoder().encode('{"projeto":"da criança"}'))
    const paths: string[] = []
    let served = false
    const result = await drainAttemptObjectRetirements({
      storage,
      gateway: {
        async gatewayFetchHmac(path: string, options?: { body?: unknown }) {
          paths.push(path)
          if (path.endsWith('/claim')) {
            if (served) return { status: 204, body: null }
            served = true
            return { status: 200, body: { job: intent } }
          }
          const proof = options?.body as { tombstoneSha256: string }
          return {
            status: 200,
            body: {
              purpose: ATTEMPT_OBJECT_PURPOSE,
              state: 'confirmed',
              permitId: intent.permit.permitId,
              intentHash: intent.intentHash,
              tombstoneSha256: proof.tombstoneSha256,
              completedAt: new Date().toISOString(),
            },
          }
        },
      } as never,
    })
    expect(result).toEqual({ completed: 1, failed: 0, unavailable: false })
    expect(storage.current()).toBe(attemptObjectTombstone(intent))
    expect(
      createHash('sha256')
        .update(storage.current() ?? '')
        .digest('hex'),
    ).toHaveLength(64)
    expect(paths).toEqual([
      '/members/internal/activity-attempt-objects/claim',
      '/members/internal/activity-attempt-objects/confirm',
      '/members/internal/activity-attempt-objects/claim',
    ])
  })

  test('ACK que não confere devolve o job à fila', async () => {
    const intent = job(),
      storage = memoryStorage()
    const paths: string[] = []
    let served = false
    const result = await drainAttemptObjectRetirements({
      storage,
      gateway: {
        async gatewayFetchHmac(path: string) {
          paths.push(path)
          if (path.endsWith('/claim')) {
            if (served) return { status: 204, body: null }
            served = true
            return { status: 200, body: { job: intent } }
          }
          if (path.endsWith('/confirm')) return { status: 200, body: { purpose: 'outro' } }
          return { status: 200, body: { released: true } }
        },
      } as never,
    })
    expect(result).toEqual({ completed: 0, failed: 1, unavailable: false })
    expect(paths).toContain('/members/internal/activity-attempt-objects/fail')
  })
})
