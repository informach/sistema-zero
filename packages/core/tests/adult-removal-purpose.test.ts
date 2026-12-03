import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdultRemovalPurposeRequestSchema,
  AdultRemovalPurposeSchema,
  canonicalAdultRemovalPurpose,
} from '../src/account-removal/purpose'
import { sha256Hex } from '../src/security'

function fixture() {
  const request = AdultRemovalPurposeRequestSchema.parse({
      purpose: 'adult_removal_purpose_v2',
      operationId: randomUUID(),
      target: { kind: 'adult_account', accountId: randomUUID() },
    }),
    confirmation = {
      operationId: request.operationId,
      caseId: randomUUID(),
      target: request.target,
      state: 'confirmed' as const,
      purposeHash: '1'.repeat(64),
      confirmedAt: '2026-12-01T00:00:00.000000Z',
      counts: {
        profiles: 1,
        guardianships: 1,
        financialFamilies: 1,
        memberships: 1,
        adultInstitutionLinks: 0,
      },
      captureHash: '2'.repeat(64),
      scopeHash: '3'.repeat(64),
      fencedAccountVersion: 1,
    }
  return {
    source: 'auth-adult-removal-purpose-v2' as const,
    request,
    confirmation,
    checkedAt: '2026-12-01T00:00:00.000Z',
    validUntil: '2026-12-01T00:00:02.000Z',
    snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
  }
}
test('pedido de propósito adulto não aceita alvo infantil, ator, prova ou lista de perfis', () => {
  const f = fixture()
  for (const change of [
    { target: { kind: 'learner_profile', profileId: randomUUID() } },
    { purpose: 'study' },
    { actor: { userId: randomUUID(), sessionId: randomUUID() } },
    { profileIds: [randomUUID()] },
    { allowDeleted: true },
    { accepted: true },
  ])
    expect(AdultRemovalPurposeRequestSchema.safeParse({ ...f.request, ...change }).success).toBe(
      false,
    )
})
test('fonte correlaciona operação/alvo, janela e metadados mínimos sem dados pessoais', () => {
  const f = fixture()
  expect(AdultRemovalPurposeSchema.parse(f).confirmation?.purposeHash).toBe(
    f.confirmation.purposeHash,
  )
  for (const frame of [
    { ...f, confirmation: { ...f.confirmation, operationId: randomUUID() } },
    {
      ...f,
      confirmation: {
        ...f.confirmation,
        target: { kind: 'adult_account', accountId: randomUUID() },
      },
    },
    { ...f, confirmation: { ...f.confirmation, sessionSnapshotId: randomUUID() } },
    {
      ...f,
      confirmation: { ...f.confirmation, reason: 'Não deve atravessar o limite entre serviços.' },
    },
    { ...f, confirmation: { ...f.confirmation, confirmedAt: '2026-12-01T00:00:00.001Z' } },
    { ...f, validUntil: '2026-12-01T00:00:02.001Z' },
    { ...f, validUntil: f.checkedAt },
  ])
    expect(AdultRemovalPurposeSchema.safeParse(frame).success).toBe(false)
})
test('ausência é factual e hash vincula pedido e propósito sem renovar aceitação histórica', () => {
  const f = fixture(),
    missing = { ...f, confirmation: null },
    hash = canonicalAdultRemovalPurpose(f)
  expect(AdultRemovalPurposeSchema.parse(missing).confirmation).toBeNull()
  expect(canonicalAdultRemovalPurpose(missing)).not.toBe(hash)
  expect(
    canonicalAdultRemovalPurpose({ ...f, request: { ...f.request, operationId: randomUUID() } }),
  ).not.toBe(hash)
  expect(
    canonicalAdultRemovalPurpose({
      ...f,
      confirmation: { ...f.confirmation, purposeHash: '4'.repeat(64) },
    }),
  ).not.toBe(hash)
})
