/** Private protocol fixtures and a signer double; no real Auth session or R2 call. */
import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  STUDIO_SEALED_STORAGE_PROTOCOL,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { SessionUser } from '../src/lib/types'
import type { r2PresignPutUgc } from '../src/server/r2'
import { studioSealedFixture } from './fixtures/studio-sealed.fixture'

mock.module('server-only', () => ({}))
const { signNativeStudioUpload } = await import('../src/server/native-studio-upload')
async function fixture() {
  const f = await studioSealedFixture({ regional: true }),
    now = Date.now(),
    id = f.ticket.scope.userId,
    sid = randomUUID(),
    identity = { kind: 'adult_account' as const, accountId: id },
    ticket = {
      ...f.ticket,
      scope: { ...f.ticket.scope, accountId: id, audience: 'adult' as const },
    },
    user: SessionUser = {
      id,
      email: 'qa@example.test',
      firstName: 'QA',
      lastName: 'Pessoa',
      role: 'customer',
      status: 'active',
      regularSessionId: sid,
      sessionExpiresAt: new Date(now + 60_000).toISOString(),
    },
    expected = {
      protocol: ticket.protocol,
      itemId: ticket.scope.itemId,
      baseGeneration: ticket.baseGeneration,
      baseRevision: ticket.baseRevision,
      name: ticket.name,
      kind: ticket.kind,
      bytes: ticket.bytes,
      requirements: ticket.requirements,
      itemUpdatedAt: ticket.itemUpdatedAt,
      thumb: null,
      parts: ticket.parts.map((part) => ({
        hash: part.hash,
        bytes: part.bytes,
        upload: true as const,
      })),
    },
    raw = {
      result: {
        studioSealTicket: ticket,
        revision: ticket.revision,
        formatVersion: ticket.requirements.projectFormat,
        bytes: ticket.bytes,
        storageKey: canonicalCreationObjectKey(
          identity,
          studioSealedBlobKey(ticket.scope, ticket.nonce, 'upload'),
        ),
      },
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
            operation: 'reserve',
            catalogAudience: 'adult',
          },
        },
        identity,
        generationCreatedAt: '2020-01-01T00:00:00.123456Z',
        observationHash: 'a'.repeat(64),
        checkedAt: new Date(now).toISOString(),
        validUntil: new Date(now + 1500).toISOString(),
      },
    }
  return { now, raw, expected, user, catalogAudience: 'adult' as const, identity }
}
const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
test('PUTs condicionais somente para manifesto e partes novas da intenção exata', async () => {
  const f = await fixture(),
    calls: Parameters<typeof r2PresignPutUgc>[0][] = []
  const result = await signNativeStudioUpload({
    ...f,
    started: f.now,
    clock: () => f.now,
    presignPut: async (input) => {
      calls.push(input)
      return `https://storage.example.test/${calls.length}`
    },
  })
  const ticket = f.raw.result.studioSealTicket
  expect(calls.map((call) => call.key)).toEqual([
    f.raw.result.storageKey,
    ...ticket.parts
      .filter((part) => part.source === 'upload')
      .map((part) =>
        canonicalCreationObjectKey(
          f.identity,
          studioSealedBlobKey(ticket.scope, ticket.nonce, 'upload', part.hash),
        ),
      ),
  ])
  expect(
    calls.every((call) => call.criarUmaVez === true && call.contentType === 'application/gzip'),
  ).toBe(true)
  expect(result.headers['if-none-match']).toBe('*')
  expect(JSON.stringify(result)).not.toContain('readReceipt')
})
test('troca de item, origem, bytes ou metadados não ganha nem o primeiro PUT', async () => {
  const changes = [
    (f: Awaited<ReturnType<typeof fixture>>) => {
      f.expected.itemId = 'outro'
    },
    (f: Awaited<ReturnType<typeof fixture>>) => {
      f.raw.result.studioSealTicket.scope.accountId = randomUUID()
    },
    (f: Awaited<ReturnType<typeof fixture>>) => {
      f.raw.result.bytes++
    },
    (f: Awaited<ReturnType<typeof fixture>>) => {
      f.expected.name = 'Outro título'
    },
    (f: Awaited<ReturnType<typeof fixture>>) => {
      f.raw.result.storageKey = 'outro/arquivo'
    },
  ]
  for (const change of changes) {
    const f = await fixture()
    change(f)
    let calls = 0
    expect(
      await failure(
        signNativeStudioUpload({
          ...f,
          started: f.now,
          clock: () => f.now,
          presignPut: async () => {
            calls++
            return 'https://storage.example.test/file'
          },
        }),
      ),
    ).toBeInstanceOf(Error)
    expect(calls).toBe(0)
  }
})
test('vencimento durante assinatura não amplia a leitura privada nem retorna autorização parcial', async () => {
  const f = await fixture()
  let time = f.now,
    calls = 0
  expect(
    await failure(
      signNativeStudioUpload({
        ...f,
        started: f.now,
        clock: () => time,
        presignPut: async () => {
          calls++
          time += 1500
          return 'https://storage.example.test/file'
        },
      }),
    ),
  ).toBeInstanceOf(Error)
  expect(calls).toBe(1)
})

test('parte já selada permanece referência; não recebe outra URL de escrita', async () => {
  const f = await fixture(),
    first = f.raw.result.studioSealTicket.parts[0]
  if (!first) throw new Error('Parte da fixture ausente.')
  f.raw.result.studioSealTicket.parts = [
    {
      source: 'sealed',
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      hash: first.hash,
      bytes: first.bytes,
      nonce: randomUUID(),
      gzipSha256: 'b'.repeat(64),
    },
  ]
  const expected = { ...f.expected, parts: [{ hash: first.hash }] },
    keys: string[] = []
  const result = await signNativeStudioUpload({
    ...f,
    expected,
    started: f.now,
    clock: () => f.now,
    presignPut: async (input) => {
      keys.push(input.key)
      return 'https://storage.example.test/file'
    },
  })
  expect(keys).toEqual([f.raw.result.storageKey])
  expect(result.parts).toHaveLength(0)
})
