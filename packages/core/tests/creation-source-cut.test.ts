import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationHistoryKeyText } from '../src/creations/creation-history-key'
import {
  CreationCutCommandSchema,
  CreationCutItemSnapshotSchema,
  CreationCutViewSchema,
  creationCutInitialHash,
  creationCutRequestHash,
  creationCutValueHash,
  PreparedCreationCutStatusSchema,
} from '../src/creations/creation-source-cut'
import { sha256Hex } from '../src/security'
import {
  canonicalSubjectDomainOrigin,
  SubjectDomainOriginSchema,
} from '../src/subject-domain-origin'

const sha = 'a'.repeat(64)
const birth = '2026-11-01T12:34:56.000123Z'
const key = {
  userId: randomUUID(),
  physicalAudience: 'kids' as const,
  tool: 'lesson-pinta' as const,
  scope: 'item' as const,
  scopeRef: 'Opaque-😀',
}
const base = {
  revision: 0,
  previousItemHash: null,
  key,
  keyHash: sha256Hex(creationHistoryKeyText(key)),
  sourceHash: sha,
  summaryHash: sha,
}
const classification = {
  state: 'anchored' as const,
  decisionId: randomUUID(),
  decisionHash: sha,
  identityHash: sha,
  bindingHash: sha,
  target: {
    identity: {
      kind: 'learner_profile' as const,
      profileId: key.userId,
      creatorAccountSnapshotId: randomUUID(),
    },
    generationCreatedAt: birth,
    generationHash: sha,
  },
}
function view() {
  const id = randomUUID(),
    freeze = { operationId: randomUUID(), version: 1 as const }
  return {
    id,
    freeze,
    revision: 0,
    state: 'capturing' as const,
    chainHash: creationCutInitialHash(id, freeze),
    manifestHash: null,
    lastCursor: null,
    endReached: false,
    pageCount: 0,
    itemCount: 0,
    unresolvedCount: 0,
    createdAt: birth,
    updatedAt: birth,
  }
}

test('cut snapshot preserves physical tool/Unicode and explicit profile namespace even with adult UUID equal', () => {
  const snapshot = CreationCutItemSnapshotSchema.parse({ ...base, classification })
  expect(snapshot.key).toEqual(key)
  expect(snapshot.classification).toEqual(classification)
  expect(
    CreationCutItemSnapshotSchema.safeParse({
      ...base,
      classification: {
        ...classification,
        target: {
          ...classification.target,
          identity: { ...classification.target.identity, profileId: randomUUID() },
        },
      },
    }).success,
  ).toBe(false)
})
test('classification alone is not an anchored generation or valid key hash', () => {
  expect(
    CreationCutItemSnapshotSchema.safeParse({ ...base, keyHash: 'b'.repeat(64), classification })
      .success,
  ).toBe(false)
  expect(
    CreationCutItemSnapshotSchema.safeParse({
      ...base,
      classification: { ...classification, target: { identity: classification.target.identity } },
    }).success,
  ).toBe(false)
  const pending = CreationCutItemSnapshotSchema.parse({
    ...base,
    classification: {
      state: 'needs_resolution',
      decisionId: classification.decisionId,
      reason: 'generation_unclassified',
    },
  })
  expect(pending.classification.state).toBe('needs_resolution')
})
test('reconciliation requires a linked next revision and retains the original snapshot', () => {
  const initial = CreationCutItemSnapshotSchema.parse({ ...base, classification })
  const next = CreationCutItemSnapshotSchema.parse({
    ...initial,
    revision: 1,
    previousItemHash: creationCutValueHash('item', initial),
  })
  expect(initial.revision).toBe(0)
  expect(next.previousItemHash).toBe(creationCutValueHash('item', initial))
  expect(CreationCutItemSnapshotSchema.safeParse({ ...initial, revision: 1 }).success).toBe(false)
  expect(
    CreationCutItemSnapshotSchema.safeParse({ ...initial, previousItemHash: sha }).success,
  ).toBe(false)
})
test('manifest sealed is not activation or proof of bytes, drain or retirement', () => {
  const manifest = {
    ...view(),
    revision: 2,
    state: 'manifest_sealed',
    endReached: true,
    pageCount: 1,
    manifestHash: sha,
  }
  const status = PreparedCreationCutStatusSchema.parse({
    manifest,
    closure: { bytes: 'not_verified', drain: 'not_verified', retirement: 'not_verified' },
    activationAllowed: false,
  })
  expect(status.activationAllowed).toBe(false)
  expect(
    PreparedCreationCutStatusSchema.safeParse({ ...status, activationAllowed: true }).success,
  ).toBe(false)
  expect(
    CreationCutViewSchema.safeParse({ ...manifest, unresolvedCount: 1, itemCount: 1 }).success,
  ).toBe(false)
  expect(CreationCutViewSchema.safeParse({ ...manifest, endReached: false }).success).toBe(false)
})
test('empty complete capture is legitimate but uncaptured manifest cannot be sealed', () => {
  expect(
    CreationCutViewSchema.safeParse({
      ...view(),
      state: 'captured',
      pageCount: 1,
      endReached: true,
    }).success,
  ).toBe(true)
  expect(
    CreationCutViewSchema.safeParse({ ...view(), state: 'manifest_sealed', manifestHash: sha })
      .success,
  ).toBe(false)
})
test('nonce fingerprint includes actor and complete command; unknown actions and synthetic upload tickets are rejected', () => {
  const command = {
    purpose: 'creation_source_cut_v1',
    action: 'begin',
    id: randomUUID(),
    freeze: { operationId: randomUUID(), version: 1 },
  }
  const actor = randomUUID(),
    hash = creationCutRequestHash(actor, command)
  expect(creationCutRequestHash(actor, structuredClone(command))).toBe(hash)
  expect(creationCutRequestHash(randomUUID(), command)).not.toBe(hash)
  expect(
    creationCutRequestHash(actor, {
      ...command,
      freeze: { ...command.freeze, operationId: randomUUID() },
    }),
  ).not.toBe(hash)
  expect(CreationCutCommandSchema.safeParse({ ...command, action: 'force_activate' }).success).toBe(
    false,
  )
  expect(
    CreationCutCommandSchema.safeParse({ ...command, actorSessionId: randomUUID() }).success,
  ).toBe(false)
})
test('history admission is its own immutable provenance, not a renewable 600-second browser ticket', () => {
  const origin = SubjectDomainOriginSchema.parse({
    source: 'members-subject-domain-origin-v1',
    key: {
      identity: classification.target.identity,
      authCreatedAtUTC6: birth,
      domain: 'creations',
    },
    receiptRef: randomUUID(),
    proof: {
      kind: 'historical_review',
      source: 'subject_generation_review_v1',
      sourceFrameSha256: sha,
      domainSnapshotHash: sha,
      reviewReceiptRef: randomUUID(),
      reviewReceiptHash: sha,
      disposition: 'confirmed_for_generation',
    },
    acceptedAtUTC6: '2026-12-01T00:00:00.000000Z',
    originHash: '0'.repeat(64),
  })
  const command = {
    purpose: 'creation_source_cut_v1',
    action: 'import_admission',
    id: randomUUID(),
    cutId: randomUUID(),
    expectedRevision: 4,
    keyHash: base.keyHash,
    itemHash: sha,
    sourceHash: sha,
    decisionId: classification.decisionId,
    decisionHash: sha,
    target: classification.target,
    domainOrigin: { ...origin, originHash: sha256Hex(canonicalSubjectDomainOrigin(origin)) },
    conversionPlanHash: sha,
    objectPlanHash: sha,
  }
  expect(CreationCutCommandSchema.safeParse(command).success).toBe(true)
  const { domainOrigin, ...anchorOnly } = command
  expect(CreationCutCommandSchema.safeParse(anchorOnly).success).toBe(false)
  expect(
    CreationCutCommandSchema.safeParse({
      ...command,
      domainOrigin: { ...domainOrigin, key: { ...domainOrigin.key, domain: 'pensa' } },
    }).success,
  ).toBe(false)
  expect(
    CreationCutCommandSchema.safeParse({
      ...command,
      domainOrigin: { ...domainOrigin, originHash: 'f'.repeat(64) },
    }).success,
  ).toBe(false)
  expect(
    CreationCutCommandSchema.safeParse({ ...command, expiresAt: '2099-01-01T00:00:00Z' }).success,
  ).toBe(false)
  expect(
    CreationCutCommandSchema.safeParse({
      ...command,
      target: { ...classification.target, generationCreatedAt: '2026-11-01T12:34:56Z' },
    }).success,
  ).toBe(false)
})
test('virada V7a: a sealed manifest keeps pending keys only for skipped subjects', () => {
  const sealed = {
    ...view(),
    revision: 3,
    state: 'manifest_sealed',
    endReached: true,
    pageCount: 1,
    itemCount: 3,
    unresolvedCount: 2,
    manifestHash: sha,
  }
  expect(CreationCutViewSchema.safeParse(sealed).success).toBe(false)
  const skipped = { items: 2, unresolved: 2, root: sha }
  expect(CreationCutViewSchema.safeParse({ ...sealed, skipped }).success).toBe(true)
  expect(CreationCutViewSchema.safeParse({ ...sealed, state: 'activated', skipped }).success).toBe(
    true,
  )
  expect(
    CreationCutViewSchema.safeParse({ ...sealed, skipped: { ...skipped, unresolved: 1 } }).success,
  ).toBe(false)
  expect(
    CreationCutViewSchema.safeParse({ ...sealed, skipped: { ...skipped, items: 4 } }).success,
  ).toBe(false)
  expect(
    CreationCutViewSchema.safeParse({ ...sealed, skipped: { items: 1, unresolved: 2, root: sha } })
      .success,
  ).toBe(false)
  // Só o selo registra os pulados: uma captura em andamento não os tem.
  expect(
    CreationCutViewSchema.safeParse({
      ...view(),
      state: 'captured',
      pageCount: 1,
      endReached: true,
      skipped: { items: 0, unresolved: 0, root: sha },
    }).success,
  ).toBe(false)
})
test('virada V7a: deactivate is its own command and the seal may carry the previewed skips', () => {
  const deactivate = {
    purpose: 'creation_source_cut_v1',
    action: 'deactivate',
    id: randomUUID(),
    cutId: randomUUID(),
    expectedRevision: 5,
    activationOperationId: randomUUID(),
    expectedChainHash: sha,
  }
  expect(CreationCutCommandSchema.safeParse(deactivate).success).toBe(true)
  expect(
    CreationCutCommandSchema.safeParse({ ...deactivate, activationOperationId: 'x' }).success,
  ).toBe(false)
  const seal = {
    purpose: 'creation_source_cut_v1',
    action: 'seal_manifest',
    id: randomUUID(),
    cutId: randomUUID(),
    expectedRevision: 2,
    expectedChainHash: sha,
  }
  expect(CreationCutCommandSchema.safeParse(seal).success).toBe(true)
  expect(
    CreationCutCommandSchema.safeParse({
      ...seal,
      expectedSkips: { items: 1, unresolved: 1, root: sha },
    }).success,
  ).toBe(true)
  expect(
    CreationCutCommandSchema.safeParse({
      ...seal,
      expectedSkips: { items: 1, unresolved: 2, root: sha },
    }).success,
  ).toBe(false)
})
