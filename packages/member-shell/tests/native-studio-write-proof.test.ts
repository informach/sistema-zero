/** Private protocol fixtures, real gzip/codec and explicit storage double. No Auth/R2 claim. */
import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { SessionUser } from '../src/lib/types'
import { studioSealedFixture } from './fixtures/studio-sealed.fixture'

mock.module('server-only', () => ({}))
const { proveNativeStudioWrite } = await import('../src/server/native-studio-write-proof')
async function fixture() {
  const f = await studioSealedFixture({ regional: true }),
    now = Date.now(),
    id = f.ticket.scope.userId,
    sid = randomUUID(),
    identity = { kind: 'adult_account' as const, accountId: id }
  f.ticket.scope.accountId = id
  // Parse through the real ticket schema in the verifier; no fake actor or storage bypass.
  const ticket = { ...f.ticket, scope: { ...f.ticket.scope, audience: 'adult' as const } }
  for (const [key, bytes] of [...f.objects]) {
    f.objects.delete(key)
    f.objects.set(
      canonicalCreationObjectKey(
        identity,
        key.replace(`creations/${id}/`, `creations/adult/${id}/`),
      ),
      bytes,
    )
  }
  const user: SessionUser = {
      id,
      email: 'qa@example.test',
      firstName: 'Pessoa',
      lastName: 'QA',
      role: 'customer',
      status: 'active',
      regularSessionId: sid,
      sessionExpiresAt: new Date(now + 60_000).toISOString(),
    },
    raw = {
      result: { committed: false, ticket },
      readReceipt: {
        purpose: 'free_tool_access_read_v1',
        request: {
          purpose: 'free_tool_access_v1',
          actor: {
            kind: 'adult_account',
            accountId: id,
            sessionId: sid,
            sessionExpiresAt: user.sessionExpiresAt,
          },
          selection: {
            resource: { kind: 'free_tool', tool: 'studio' },
            operation: 'read_own',
            catalogAudience: 'adult',
          },
        },
        identity,
        generationCreatedAt: '2020-01-01T00:00:00.123456Z',
        observationHash: 'a'.repeat(64),
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 1500).toISOString(),
      },
    },
    expected = {
      itemId: ticket.scope.itemId,
      nonce: ticket.nonce,
      revision: ticket.revision,
      catalogAudience: 'adult' as const,
    }
  return { f, now, raw, user, expected }
}
test('intenção aceita confere bytes depois da janela de lookup; resultado é prova, sem promoção ou licença', async () => {
  const { f, now, ...input } = await fixture()
  let time = now,
    reads = 0
  const proof = await proveNativeStudioWrite({
    ...input,
    started: now,
    clock: () => time,
    storage: {
      ...f.storage,
      open: async (...args: Parameters<typeof f.storage.open>) => {
        reads++
        time = now + 2500
        return f.storage.open(...args)
      },
    },
    signal: new AbortController().signal,
  })
  expect(time).toBeGreaterThan(Date.parse(input.raw.readReceipt.validUntil))
  expect(reads).toBeGreaterThan(0)
  expect(proof.ticket).toEqual(input.raw.result.ticket)
  expect(proof.parts).toHaveLength(1)
  expect(f.created).toHaveLength(2)
  expect(f.created.every((key) => key.startsWith('subject-creations/v1/adult_account/'))).toBe(true)
})
test('lookup expirado, nonce divergente ou SID trocado não alcançam o armazenamento', async () => {
  for (const change of ['expired', 'nonce', 'session']) {
    const { f, now, ...input } = await fixture()
    let reads = 0
    if (change === 'nonce') input.expected.nonce = randomUUID()
    if (change === 'session') input.user.regularSessionId = randomUUID()
    const error = await proveNativeStudioWrite({
      ...input,
      started: now,
      clock: () => (change === 'expired' ? now + 1500 : now),
      storage: {
        ...f.storage,
        open: async (...args: Parameters<typeof f.storage.open>) => {
          reads++
          return f.storage.open(...args)
        },
      },
      signal: new AbortController().signal,
    }).then(
      () => null,
      (error: unknown) => error,
    )
    expect(error).toBeInstanceOf(Error)
    expect(reads).toBe(0)
    expect(f.created).toHaveLength(0)
  }
})
