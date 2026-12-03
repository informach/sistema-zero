/** Private HTTP protocol fixtures and a signer double; no Auth/R2 integration is claimed. */
import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  STUDIO_SEALED_STORAGE_PROTOCOL,
  STUDIO_SEALED_STORAGE_READER,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { signNativeCreationDownload } = await import('../src/server/native-creation-download')
const base = Date.parse('2027-05-01T12:00:00.000Z')
function fixture() {
  const id = randomUUID(),
    sid = randomUUID(),
    identity = { kind: 'adult_account' as const, accountId: id },
    user: SessionUser = {
      id,
      email: 'qa@example.test',
      firstName: 'QA',
      lastName: 'Pessoa',
      role: 'customer',
      status: 'active',
      regularSessionId: sid,
      sessionExpiresAt: new Date(base + 60_000).toISOString(),
    },
    expected = { tool: 'molda' as const, itemId: 'modelo', catalogAudience: 'adult' as const },
    project = (key: string) => canonicalCreationObjectKey(identity, key),
    partHash = 'a'.repeat(64),
    result = {
      storageKey: project(creationStorageKey(id, 'molda', 'modelo', 3, 'adult')),
      revision: 3,
      bytes: 20,
      summary: {
        tool: 'molda' as const,
        itemId: 'modelo',
        name: 'Modelo QA',
        kind: 'model',
        itemUpdatedAt: new Date(base).toISOString(),
        revision: 3,
        formatVersion: 1,
        bytes: 20,
        thumb: null,
        syncedAt: new Date(base).toISOString(),
      },
      parts: [
        {
          hash: partHash,
          bytes: 8,
          rev: 1,
          storageKey: project(creationPartStorageKey(id, 'molda', 'modelo', partHash, 1, 'adult')),
        },
      ],
    },
    raw = {
      result,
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
            resource: { kind: 'free_tool', tool: 'molda' },
            operation: 'export_own',
            catalogAudience: 'adult',
          },
        },
        identity,
        generationCreatedAt: '2020-01-01T00:00:00.123456Z',
        observationHash: 'b'.repeat(64),
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 1500).toISOString(),
      },
    }
  return { id, identity, user, expected, project, raw }
}
const failed = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
test('assina somente referências exatas e não entrega recibo, namespace privado ou chaves', async () => {
  const f = fixture(),
    keys: string[] = []
  const result = await signNativeCreationDownload({
    ...f,
    started: base,
    clock: () => base,
    presignGet: async (key) => {
      keys.push(key)
      return `https://storage.example.test/${keys.length}`
    },
  })
  const firstPart = f.raw.result.parts[0]
  if (!firstPart) throw new Error('Parte da fixture ausente.')
  expect(keys).toEqual([f.raw.result.storageKey, firstPart.storageKey])
  expect(result.revision).toBe(3)
  expect(result.parts).toHaveLength(1)
  expect(JSON.stringify(result)).not.toContain('readReceipt')
  expect(JSON.stringify(result)).not.toContain('subject-creations/')
})
test('item/revisão/parte/tipo de sujeito trocados são recusados antes de qualquer assinatura', async () => {
  const changes = [
    (f: ReturnType<typeof fixture>) => {
      f.raw.result.summary.itemId = 'outro'
    },
    (f: ReturnType<typeof fixture>) => {
      f.raw.result.revision = 4
    },
    (f: ReturnType<typeof fixture>) => {
      f.raw.result.storageKey = f.project(creationStorageKey(f.id, 'molda', 'outro', 3, 'adult'))
    },
    (f: ReturnType<typeof fixture>) => {
      const p = f.raw.result.parts[0]
      if (p)
        p.storageKey = f.project(creationPartStorageKey(f.id, 'molda', 'outro', p.hash, 1, 'adult'))
    },
    (f: ReturnType<typeof fixture>) => {
      f.raw.result.storageKey = `subject-creations/v1/learner_profile/creations/${f.id}/molda/modelo/3.json.gz`
    },
    (f: ReturnType<typeof fixture>) => {
      const p = f.raw.result.parts[0]
      if (p) p.rev = 4
    },
  ]
  for (const change of changes) {
    const f = fixture()
    change(f)
    let calls = 0
    expect(
      await failed(
        signNativeCreationDownload({
          ...f,
          started: base,
          clock: () => base,
          presignGet: async () => {
            calls++
            return 'https://storage.example.test/file'
          },
        }),
      ),
    ).toBeInstanceOf(Error)
    expect(calls).toBe(0)
  }
})
test('mudança no envelope durante o await não troca referência da segunda assinatura', async () => {
  const f = fixture(),
    original = f.raw.result.parts[0]?.storageKey,
    keys: string[] = []
  await signNativeCreationDownload({
    ...f,
    started: base,
    clock: () => base,
    presignGet: async (key) => {
      keys.push(key)
      const p = f.raw.result.parts[0]
      if (p) p.storageKey = 'outro/arquivo'
      return 'https://storage.example.test/file'
    },
  })
  expect(keys[1]).toBe(original)
})
test('vencimento durante assinatura não renova a janela nem devolve links parciais', async () => {
  const f = fixture()
  let now = base,
    calls = 0
  expect(
    await failed(
      signNativeCreationDownload({
        ...f,
        started: base,
        clock: () => now,
        presignGet: async () => {
          calls++
          now += 1500
          return 'https://storage.example.test/file'
        },
      }),
    ),
  ).toBeInstanceOf(Error)
  expect(calls).toBe(1)
})
test('Estúdio selado canônico reutiliza conferência de leitor, formato e nonce sem fallback legado', async () => {
  const f = fixture(),
    nonce = randomUUID(),
    raw = structuredClone(f.raw),
    receipt = {
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      nonce,
      requirements: {
        envelopeVersion: 2 as const,
        projectFormat: 3 as const,
        materials: 'legacy' as const,
      },
      gzipSha256: 'c'.repeat(64),
      jsonSha256: 'd'.repeat(64),
      manifestBytes: 20,
    }
  const studio = {
    readReceipt: {
      ...raw.readReceipt,
      request: {
        ...raw.readReceipt.request,
        selection: {
          ...raw.readReceipt.request.selection,
          resource: { kind: 'free_tool', tool: 'studio' },
        },
      },
    },
    result: {
      ...raw.result,
      summary: { ...raw.result.summary, tool: 'studio', formatVersion: 3 },
      parts: [],
      studioSealReceipt: receipt,
      storageKey: f.project(
        studioSealedBlobKey({ userId: f.id, audience: 'adult', itemId: 'modelo' }, nonce, 'sealed'),
      ),
    },
  }
  let calls = 0
  const run = (reader: string) =>
    signNativeCreationDownload({
      raw: studio,
      user: f.user,
      expected: {
        tool: 'studio',
        itemId: 'modelo',
        catalogAudience: 'adult',
        studioReader: reader,
      },
      started: base,
      clock: () => base,
      presignGet: async () => {
        calls++
        return 'https://storage.example.test/file'
      },
    })
  expect(await failed(run('incompatível'))).toBeInstanceOf(Error)
  expect(calls).toBe(0)
  expect((await run(STUDIO_SEALED_STORAGE_READER)).revision).toBe(3)
  expect(calls).toBe(1)
})
