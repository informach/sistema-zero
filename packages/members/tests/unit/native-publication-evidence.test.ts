import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'
import {
  publicationBindingEvidenceV2Material,
  studioPublicationOwnerMaterial,
} from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security'
import { NativePublicationEvidenceService } from '../../src/application/studio/native-publication-evidence.service'

import {
  accountId,
  at,
  createdAt,
  lifecycle,
  operationId,
  profileId,
  publicationId,
  revision,
  source,
} from '../fakes/native-publication-fixture'

function rig(adult = false) {
  let now = at
  const original = source(adult)
  const calls: unknown[] = []
  const deps = {
    source: { read: async () => original },
    revisions: {
      read: async (input: { publicationId: string; revision: string; ownerHash: string }) => {
        calls.push(input)
        return { publicationId, revision, sourceHash: 'c'.repeat(64), artifactHash: 'd'.repeat(64) }
      },
    },
    lifecycle: {
      read: async (request: LearningEventDeliveryLifecycleRequest) => lifecycle(request, adult),
    },
    clock: () => new Date(now),
    newId: () => operationId,
  }
  return {
    original,
    deps,
    calls,
    setTime: (value: number) => {
      now = value
    },
    make: () => new NativePublicationEvidenceService(deps),
  }
}

test('confere o sujeito infantil sem consultar propriedade pela conta criadora ou responsável', async () => {
  const f = rig()
  const verified = await f.make().verify(publicationId, revision)
  expect(verified.binding.author).toEqual({ kind: 'learner_profile', profileId })
  expect(verified.identity).toEqual(f.original.origin.identity)
  expect(verified.generationCreatedAt).toBe(createdAt)
  expect(verified.receiptHash).toBe(
    sha256Hex(publicationBindingEvidenceV2Material(verified.evidence)),
  )
  expect(f.calls).toEqual([
    {
      publicationId,
      revision,
      ownerHash: createHash('sha256')
        .update(studioPublicationOwnerMaterial(profileId, accountId))
        .digest('hex'),
    },
  ])
  f.setTime(at + 999)
  expect(verified.assertCurrent()).toBe(at + 999)
  f.setTime(at + 1_000)
  expect(() => verified.assertCurrent()).toThrow()
})

test('adulto conserva conta própria e não recebe perfil artificial', async () => {
  const f = rig(true)
  const verified = await f.make().verify(publicationId, revision)
  expect(verified.binding.author).toEqual({ kind: 'adult_account', accountId })
  expect(verified.evidence.subjectGenerationCreatedAt).toBe(createdAt)
  expect(verified.binding).not.toHaveProperty('profileId')
})

test('origem ausente ou adulterada não vira vínculo nativo', async () => {
  const f = rig()
  const missing = new NativePublicationEvidenceService({
    ...f.deps,
    source: { read: async () => null },
  })
  await expect(missing.verify(publicationId, revision)).rejects.toMatchObject({
    reason: 'source-unresolved',
  })
  for (const altered of [
    {
      ...f.original,
      origin: {
        ...f.original.origin,
        identity: { kind: 'adult_account', accountId: profileId },
        learnerProfileCreatedAt: null,
      },
    },
    { ...f.original, publication: { ...f.original.publication, publicationId: operationId } },
  ]) {
    const service = new NativePublicationEvidenceService({
      ...f.deps,
      source: { read: async () => altered },
    })
    await expect(service.verify(publicationId, revision)).rejects.toMatchObject({
      reason: 'source-unresolved',
    })
  }
})

test('a revisão e o owner precisam ser os exatos, sem procurar no responsável atual', async () => {
  const f = rig()
  for (const published of [
    null,
    {
      publicationId: operationId,
      revision,
      sourceHash: 'c'.repeat(64),
      artifactHash: 'd'.repeat(64),
    },
    {
      publicationId,
      revision: 'e'.repeat(64),
      sourceHash: 'c'.repeat(64),
      artifactHash: 'd'.repeat(64),
    },
    { publicationId, revision, sourceHash: 'invalido', artifactHash: 'd'.repeat(64) },
  ]) {
    const service = new NativePublicationEvidenceService({
      ...f.deps,
      revisions: { read: async () => published },
    })
    await expect(service.verify(publicationId, revision)).rejects.toMatchObject({
      reason: 'revision-unverified',
    })
  }
  await expect(f.make().verify(publicationId, 'revisao-livre')).rejects.toMatchObject({
    reason: 'revision-unverified',
  })
})

test('lifecycle desconhecido, adulterado ou expirado não é fonte positiva', async () => {
  const f = rig()
  for (const variant of [
    'hash',
    'request',
    'expired',
    'absent',
    'archived',
    'generation',
    'origin',
  ] as const) {
    const service = new NativePublicationEvidenceService({
      ...f.deps,
      lifecycle: {
        read: async (request) => {
          const facts = lifecycle(request)
          const record = facts.records[0]
          if (record?.kind !== 'learner_profile' || !record.profile)
            throw new Error('Fixture infantil obrigatória.')
          const profile = { ...record.profile }
          if (variant === 'archived') profile.status = 'archived'
          if (variant === 'generation') profile.createdAt = '2026-01-01T00:00:00.123457Z'
          if (variant === 'origin') profile.creatorAccountSnapshotId = operationId
          const records = [{ ...record, profile: variant === 'absent' ? null : profile }]
          return {
            ...facts,
            records,
            request: variant === 'request' ? { ...request, operationId: accountId } : request,
            validUntil: variant === 'expired' ? new Date(at).toISOString() : facts.validUntil,
            snapshotHash:
              variant === 'hash'
                ? '0'.repeat(64)
                : sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
          }
        },
      },
    })
    await expect(service.verify(publicationId, revision)).rejects.toMatchObject({
      reason: ['archived', 'generation', 'origin', 'absent'].includes(variant)
        ? 'subject-unverified'
        : 'source-unavailable',
    })
  }
})

test('a janela original não é renovada depois do await nem de um salto para trás do relógio', async () => {
  for (const jump of [at + 2_000, at - 1]) {
    const f = rig()
    const service = new NativePublicationEvidenceService({
      ...f.deps,
      lifecycle: {
        read: async (request) => {
          f.setTime(jump)
          return lifecycle(request)
        },
      },
    })
    await expect(service.verify(publicationId, revision)).rejects.toMatchObject({
      reason: 'source-unavailable',
    })
  }
})

test('falha das fontes e aceite futuro nunca deixam produzir um recibo positivo', async () => {
  const f = rig()
  for (const deps of [
    {
      ...f.deps,
      source: {
        read: async () => {
          throw new Error('Hub indisponível')
        },
      },
    },
    {
      ...f.deps,
      revisions: {
        read: async () => {
          throw new Error('Runtime indisponível')
        },
      },
    },
    {
      ...f.deps,
      lifecycle: {
        read: async () => {
          throw new Error('Auth indisponível')
        },
      },
    },
  ])
    await expect(
      new NativePublicationEvidenceService(deps).verify(publicationId, revision),
    ).rejects.toMatchObject({ reason: 'source-unavailable' })
  const future = {
    ...f.original,
    origin: { ...f.original.origin, acceptedAt: '2026-12-05T00:00:00.000000Z' },
  }
  await expect(
    new NativePublicationEvidenceService({
      ...f.deps,
      source: { read: async () => future },
    }).verify(publicationId, revision),
  ).rejects.toMatchObject({ reason: 'source-unresolved' })
})

test('conta recriada após a publicação não herda a autoria histórica', async () => {
  const f = rig(true)
  const service = new NativePublicationEvidenceService({
    ...f.deps,
    lifecycle: {
      read: async (request) => {
        const facts = lifecycle(request, true)
        const records = [
          {
            kind: 'adult_account' as const,
            accountId,
            account: { active: true, createdAt: '2026-12-02T00:00:00.000000Z' },
          },
        ]
        return {
          ...facts,
          records,
          snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
        }
      },
    },
  })
  await expect(service.verify(publicationId, revision)).rejects.toMatchObject({
    reason: 'subject-unverified',
  })
})
