import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationCutValueHash } from '@sistemazero/core/creations/creation-source-cut'
import { canonicalHistoryIdentityRecords } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  CreationHistoryDecisionRecordSchema,
  CreationHistorySummarySchema,
} from '../../src/domain/creations/creation-history'
import {
  type CreationCutProvenanceRow,
  creationCutSnapshot,
} from '../../src/infrastructure/persistence/drizzle/creation-source-cut-snapshots'

/** Synthetic historical facts for the pure projection; no Auth, SQL or byte proof is claimed. */
function fixture(kind: 'adult_account' | 'learner_profile') {
  const id = randomUUID(),
    creator = kind === 'adult_account' ? id : randomUUID(),
    decisionId = randomUUID(),
    planId = randomUUID(),
    actorId = randomUUID()
  const birth = '2026-11-02T12:00:00.123456Z',
    at = '2026-12-03T14:00:00.000000Z',
    sourceHash = 'a'.repeat(64)
  const summary = CreationHistorySummarySchema.parse({
    key: {
      userId: id,
      physicalAudience: 'kids',
      scope: 'item',
      tool: 'lesson-molda',
      scopeRef: 'Same-opaque-😀',
    },
    counts: {
      creations: 1,
      inventoryFloors: 0,
      studioHeads: 0,
      studioObjects: 0,
      pintaUnits: 0,
      pintaObjects: 0,
    },
    originCount: 1,
    origins: [creator],
    sourceHash,
  })
  const facts = {
    id,
    account:
      kind === 'adult_account'
        ? { id, createdAt: birth, status: 'active' as const, version: 1, removalMarked: false }
        : null,
    profile: {
      id,
      recordCreatorAccountId: creator,
      createdAt: birth,
      status: 'active' as const,
      detailsVersion: 1,
    },
    creation: null,
  }
  const identityHash = sha256Hex(canonicalHistoryIdentityRecords([facts])),
    identity =
      kind === 'adult_account'
        ? { kind, accountId: id }
        : { kind, profileId: id, creatorAccountSnapshotId: creator }
  const record = CreationHistoryDecisionRecordSchema.parse({
    version: 'creation-history-decision-v1',
    command: {
      id: decisionId,
      planId,
      key: summary.key,
      expectedSourceHash: sourceHash,
      expectedIdentityHash: identityHash,
      expectedHeadId: null,
      decision: {
        kind: 'assign',
        subject: identity,
        review: {
          kind: 'operator_attestation',
          reference: 'fixture/explicit-choice',
          sha256: 'b'.repeat(64),
        },
      },
    },
    view: {
      id: decisionId,
      planId,
      key: summary.key,
      sourceHash,
      identityHash,
      state: 'assigned',
      subject: identity,
      recoveryState: 'not_verified',
      createdAt: at,
    },
    audit: {
      actorId,
      actorSessionId: randomUUID(),
      userVersion: 1,
      role: 'admin',
      checkedAt: at,
      validUntil: '2026-12-03T14:00:02.000000Z',
    },
    identityFacts: facts,
    previousHeadId: null,
  })
  const row: CreationCutProvenanceRow = {
    ordinal: 0,
    decisionId,
    boundKind: kind,
    boundOrigin: creator,
    boundDecision: decisionId,
    boundSourceHash: sourceHash,
    bindingHash: 'c'.repeat(64),
    bindingValid: true,
    reviewed: true,
    generationBirth: birth,
    generationOrigin: creator,
    generationHash: 'd'.repeat(64),
    generationValid: true,
  }
  return { summary, record, row, birth, creator }
}

test('explicit adult classification on historical kids storage keeps adult namespace despite equal profile UUID', () => {
  const f = fixture('adult_account'),
    result = creationCutSnapshot(f.summary, f.row, f.record)
  expect(result.classification.state).toBe('anchored')
  if (result.classification.state !== 'anchored') throw Error('expected anchored fixture')
  expect(result.classification.target.identity).toEqual({
    kind: 'adult_account',
    accountId: f.summary.key.userId,
  })
  expect(result.key.physicalAudience).toBe('kids')
})
test('child generation is preserved without an account record for removed creator A', () => {
  const f = fixture('learner_profile'),
    result = creationCutSnapshot(f.summary, f.row, f.record)
  expect(f.record.identityFacts.account).toBeNull()
  expect(result.classification.state).toBe('anchored')
  if (result.classification.state !== 'anchored') throw Error('expected anchored fixture')
  expect(result.classification.target.generationCreatedAt).toBe(f.birth)
  expect(result.classification.target.identity.kind).toBe('learner_profile')
})
test('a creation decision cannot create/adopt a missing generation or ignore one microsecond of drift', () => {
  const f = fixture('learner_profile')
  const missing = creationCutSnapshot(
    f.summary,
    {
      ...f.row,
      generationBirth: null,
      generationOrigin: null,
      generationHash: null,
      generationValid: null,
    },
    f.record,
  )
  expect(missing.classification).toEqual({
    state: 'needs_resolution',
    decisionId: f.row.decisionId,
    reason: 'generation_unclassified',
  })
  expect(
    creationCutSnapshot(
      f.summary,
      { ...f.row, generationBirth: '2026-11-02T12:00:00.123457Z' },
      f.record,
    ).classification.state,
  ).toBe('needs_resolution')
  expect(
    creationCutSnapshot(f.summary, { ...f.row, generationOrigin: randomUUID() }, f.record)
      .classification.state,
  ).toBe('needs_resolution')
})
test('binding namespace, full source hash and explicit reviewed origin are required before generation is considered', () => {
  const f = fixture('learner_profile')
  for (const row of [
    { ...f.row, boundKind: 'adult_account' },
    { ...f.row, boundDecision: randomUUID() },
    { ...f.row, bindingValid: false },
    { ...f.row, reviewed: false },
  ])
    expect(creationCutSnapshot(f.summary, row, f.record).classification).toEqual({
      state: 'needs_resolution',
      decisionId: f.row.decisionId,
      reason: 'binding_unproven',
    })
  expect(
    creationCutSnapshot({ ...f.summary, sourceHash: 'e'.repeat(64) }, f.row, f.record)
      .classification,
  ).toEqual({ state: 'needs_resolution', decisionId: f.row.decisionId, reason: 'origin_unproven' })
  expect(
    creationCutSnapshot({ ...f.summary, origins: [randomUUID()] }, f.row, f.record).classification
      .state,
  ).toBe('needs_resolution')
})
test('unclassified rows remain explicit and reconciliation appends without mutating the historical snapshot', () => {
  const f = fixture('learner_profile'),
    pending = creationCutSnapshot(f.summary, { ...f.row, decisionId: null }, null),
    hash = creationCutValueHash('item', pending)
  expect(pending.classification).toEqual({
    state: 'needs_resolution',
    decisionId: null,
    reason: 'unclassified',
  })
  const next = creationCutSnapshot(f.summary, f.row, f.record, { snapshot: pending, hash })
  expect(next.revision).toBe(1)
  expect(next.previousItemHash).toBe(hash)
  expect(next.classification.state).toBe('anchored')
  expect(pending.classification.state).toBe('needs_resolution')
})
