import { expect, test } from 'bun:test'
import { projectFixture } from '../../pensa/src/components/pensa.fixture'
import { PensaActorSchema, PensaProjectRevisionSchema } from '../src/pensa'
import {
  PensaAcceptedEffectSchema,
  PensaObjectManifestSchema,
  PensaQualifiedRevisionSchema,
  PensaSubjectSnapshotSchema,
  pensaSubjectKey,
  samePensaSubject,
} from '../src/pensa-execution'

const id = '11111111-1111-4111-8111-111111111111',
  creator = '22222222-2222-4222-8222-222222222222'
const generation = '2020-01-01T00:00:00.123456Z',
  now = '2026-12-03T12:00:00.000Z',
  hash = 'a'.repeat(64)
const child = PensaSubjectSnapshotSchema.parse({
  identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: creator },
  generationCreatedAt: generation,
})
const adult = PensaSubjectSnapshotSchema.parse({
  identity: { kind: 'adult_account', accountId: id },
  generationCreatedAt: generation,
})

test('sujeito exige kind/origem/geração e UUID igual não colapsa adulto e criança', () => {
  expect(pensaSubjectKey(child)).not.toBe(pensaSubjectKey(adult))
  expect(samePensaSubject(child, adult)).toBe(false)
  expect(
    samePensaSubject(child, { ...child, generationCreatedAt: '2020-01-01T00:00:00.123457Z' }),
  ).toBe(false)
  expect(
    samePensaSubject(child, {
      ...child,
      identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: id },
    }),
  ).toBe(false)
  expect(
    PensaSubjectSnapshotSchema.safeParse({
      identity: { kind: 'learner_profile', profileId: id },
      generationCreatedAt: generation,
    }).success,
  ).toBe(false)
  expect(PensaSubjectSnapshotSchema.safeParse({ ...child, sessionId: id }).success).toBe(false)
})

test('projeção qualificada reaproveita plano completo sem aceitar referências pessoais V1', () => {
  const old = projectFixture().revision
  if (!old) throw new Error('Fixture sem revisão')
  const { acceptedByProfileId: _acceptedBy, definition, ...revision } = old
  const qualified = PensaQualifiedRevisionSchema.parse({
    ...revision,
    acceptedBy: child,
    definition: {
      ...definition,
      assetSlots: definition.assetSlots.map((slot) => ({
        ...slot,
        existing: slot.existing
          ? {
              tool: slot.existing.tool,
              owner: child,
              creationId: slot.existing.creationId,
              saveRevision: slot.existing.saveRevision,
              contentFingerprint: slot.existing.contentFingerprint,
            }
          : null,
      })),
      adaptations: definition.adaptations.map(({ acceptedByProfileId, ...adaptation }) => ({
        ...adaptation,
        acceptedBy: acceptedByProfileId ? child : null,
      })),
    },
  })
  expect(qualified.plan).toEqual(old.plan)
  expect(qualified.technical).toEqual(old.technical)
  expect(qualified.acceptedBy).toEqual(child)
  expect(PensaQualifiedRevisionSchema.safeParse(old).success).toBe(false)
  expect(PensaProjectRevisionSchema.parse(old)).toEqual(old)
})

function effect() {
  return {
    version: 'pensa_effect_v1',
    id,
    projectId: id,
    author: child,
    recipient: child,
    authorizerAccountId: creator,
    command: { requestId: id, hashVersion: 'subject_v1', sha256: hash },
    payloadSha256: hash,
    base: { revisionId: null, draftRevision: null, teamRevision: 0, executionRevision: 0 },
    policyVersion: 'pensa_execution_v1',
    resourceObservationSha256: hash,
    acceptedAt: now,
  }
}
test('efeito aceito tem destinatário explícito e custo fixado; parsing não aceita SID/flags', () => {
  const planning = {
    ...effect(),
    kind: 'planning',
    operationId: id,
    funding: { accountId: creator, familyId: null },
    budgetSha256: hash,
  }
  expect(PensaAcceptedEffectSchema.safeParse(planning).success).toBe(true)
  expect(
    PensaAcceptedEffectSchema.safeParse({
      ...planning,
      funding: { accountId: null, familyId: null },
    }).success,
  ).toBe(false)
  expect(PensaAcceptedEffectSchema.safeParse({ ...planning, sessionId: id }).success).toBe(false)
  expect(PensaAcceptedEffectSchema.safeParse({ ...planning, privileged: true }).success).toBe(false)
  expect(
    PensaAcceptedEffectSchema.safeParse({
      ...effect(),
      kind: 'reward',
      eventId: id,
      reason: 'pensa_stage_complete',
      xp: 2,
      coins: 1,
    }).success,
  ).toBe(true)
  expect(
    PensaAcceptedEffectSchema.safeParse({
      ...effect(),
      kind: 'cleanup',
      manifestSha256: hash,
      notBefore: '2026-12-02T12:00:00Z',
    }).success,
  ).toBe(false)
})

test('manifesto de objetos inclui owner/hash/bytes e recusa repetição/projeto estrangeiro', () => {
  const object = {
    id,
    projectId: id,
    owner: child,
    storageKey: 'private/pensa/root',
    sha256: hash,
    bytes: 12,
    kind: 'studio_root',
  }
  const manifest = {
    version: 'pensa_objects_v1',
    id,
    projectId: id,
    effectId: id,
    objects: [object],
    createdAt: now,
  }
  expect(PensaObjectManifestSchema.safeParse(manifest).success).toBe(true)
  expect(
    PensaObjectManifestSchema.safeParse({ ...manifest, objects: [object, object] }).success,
  ).toBe(false)
  expect(
    PensaObjectManifestSchema.safeParse({
      ...manifest,
      objects: [{ ...object, projectId: creator }],
    }).success,
  ).toBe(false)
  expect(PensaObjectManifestSchema.safeParse({ ...manifest, verified: true }).success).toBe(false)
})

test('o ator V1 permanece literal; namespace novo não é aceito no contrato histórico', () => {
  const actor = { profileId: id, accountId: creator, privileged: false }
  expect(PensaActorSchema.parse(actor)).toEqual(actor)
  expect(PensaActorSchema.safeParse({ ...actor, subjectKind: 'learner_profile' }).success).toBe(
    false,
  )
})
