import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ADULT_REMOVAL_DRAFT_RETENTION_MS,
  AdultRemovalCaseCancellationRecordSchema,
  AdultRemovalCaseCaptureRecordSchema,
  AdultRemovalScopeSchema,
  CaptureAdultRemovalCaseRequestSchema,
  canonicalAdultRemovalCaseCaptureRecord,
  canonicalAdultRemovalScope,
  canonicalCaptureAdultRemovalCase,
} from '../src/account-removal/case'
import { sha256Hex } from '../src/security'

function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    accountId = randomUUID(),
    request = CaptureAdultRemovalCaseRequestSchema.parse({
      actor,
      command: {
        id: randomUUID(),
        target: { kind: 'adult_account', accountId },
        expectedAccountVersion: 0,
        expectedAccountCreatedAt: '2026-11-29T00:00:00.123456Z',
        reason: 'Análise administrativa solicitada para esta identidade.',
      },
    }),
    scope = AdultRemovalScopeSchema.parse({
      target: request.command.target,
      facts: {
        account: {
          accountId,
          role: 'customer',
          status: 'active',
          version: 0,
          createdAt: request.command.expectedAccountCreatedAt,
        },
        legacyDeletion: { prepared: false, completed: false },
        profiles: [],
        guardianships: [],
        financialFamilies: [],
        memberships: [],
        adultInstitutionLinks: [],
      },
    }),
    capture = {
      command: request.command,
      targetRoleSnapshot: 'customer',
      acceptance: {
        purpose: 'adult_removal_case_capture_v1',
        actorId: actor.userId,
        sessionSnapshotId: actor.sessionId,
        role: 'superadmin',
        userVersion: 0,
        checkedAt: '2026-12-01T00:00:00.000Z',
        validUntil: '2026-12-01T00:00:02.000Z',
      },
      capturedAt: '2026-12-01T00:00:00.000000Z',
      expiresAt: '2026-12-31T00:00:00.000000Z',
      retentionPolicy: 'adult-removal-draft-30d-v1',
      counts: {
        profiles: 0,
        guardianships: 0,
        financialFamilies: 0,
        memberships: 0,
        adultInstitutionLinks: 0,
      },
      requestHash: sha256Hex(
        canonicalCaptureAdultRemovalCase({ actorId: actor.userId, command: request.command }),
      ),
      scopeHash: sha256Hex(canonicalAdultRemovalScope(scope)),
    }
  return { actor, request, scope, capture }
}
test('caso recebe comando e ator, nunca snapshot/prova ou privilégio do navegador', () => {
  const f = fixture()
  expect(CaptureAdultRemovalCaseRequestSchema.safeParse(f.request).success).toBe(true)
  for (const extra of [
    { scope: f.scope },
    { acceptance: f.capture.acceptance },
    { allowDeleted: true },
  ])
    expect(CaptureAdultRemovalCaseRequestSchema.safeParse({ ...f.request, ...extra }).success).toBe(
      false,
    )
  expect(
    CaptureAdultRemovalCaseRequestSchema.safeParse({
      ...f.request,
      actor: { ...f.actor, role: 'superadmin' },
    }).success,
  ).toBe(false)
  expect(
    CaptureAdultRemovalCaseRequestSchema.safeParse({
      ...f.request,
      command: { ...f.request.command, expectedAccountCreatedAt: '2026-11-29T00:00:00.123Z' },
    }).success,
  ).toBe(false)
})
test('snapshot integral não herda teto de página e mantém sujeito/ordem sem vínculo com operador', () => {
  const f = fixture(),
    ids = Array.from({ length: 201 }, () => randomUUID()).sort(),
    scope = {
      ...f.scope,
      facts: {
        ...f.scope.facts,
        profiles: ids.map((profileId) => ({
          profileId,
          creatorAccountSnapshotId: f.request.command.target.accountId,
          status: 'active',
          admissionState: 'ready',
          detailsVersion: 1,
          createdAt: '2026-11-29T00:00:00.123456Z',
          custody: null,
          relations: { historicalCreator: true, guardianshipHistory: false },
        })),
      },
    }
  expect(AdultRemovalScopeSchema.safeParse(scope).success).toBe(true)
  expect(
    AdultRemovalScopeSchema.safeParse({
      ...scope,
      facts: { ...scope.facts, profiles: [...scope.facts.profiles].reverse() },
    }).success,
  ).toBe(false)
  expect(
    AdultRemovalScopeSchema.safeParse({
      ...scope,
      target: { kind: 'adult_account', accountId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(canonicalAdultRemovalScope(scope)).not.toContain(f.actor.sessionId)
})
test('recibo mantém aceitação histórica real e TTL absoluto de720horas sem aprovar exclusão', () => {
  const f = fixture()
  expect(ADULT_REMOVAL_DRAFT_RETENTION_MS).toBe(720 * 60 * 60 * 1000)
  expect(AdultRemovalCaseCaptureRecordSchema.safeParse(f.capture).success).toBe(true)
  for (const changes of [
    { expiresAt: '2027-01-01T00:00:00.000000Z' },
    { capturedAt: '2026-12-01T00:00:02.000000Z' },
    { targetRoleSnapshot: 'admin' },
    { acceptance: { ...f.capture.acceptance, purpose: 'adult_removal_execute_v2' } },
  ])
    expect(
      AdultRemovalCaseCaptureRecordSchema.safeParse({ ...f.capture, ...changes }).success,
    ).toBe(false)
  expect(
    AdultRemovalCaseCaptureRecordSchema.safeParse({
      ...f.capture,
      command: {
        ...f.request.command,
        target: { kind: 'adult_account', accountId: f.actor.userId },
      },
    }).success,
  ).toBe(false)
})
test('nonce e recibo vinculam ator, comando e metadados; cancelamento não aceita finalidade de execução', () => {
  const f = fixture(),
    digest = sha256Hex(canonicalAdultRemovalCaseCaptureRecord(f.capture))
  expect(
    sha256Hex(
      canonicalCaptureAdultRemovalCase({ actorId: randomUUID(), command: f.request.command }),
    ),
  ).not.toBe(f.capture.requestHash)
  expect(
    sha256Hex(
      canonicalCaptureAdultRemovalCase({
        actorId: f.actor.userId,
        command: {
          ...f.request.command,
          reason: 'Outra razão administrativa para a mesma identidade.',
        },
      }),
    ),
  ).not.toBe(f.capture.requestHash)
  expect(
    sha256Hex(
      canonicalAdultRemovalCaseCaptureRecord({
        ...f.capture,
        counts: { ...f.capture.counts, profiles: 1 },
      }),
    ),
  ).not.toBe(digest)
  const cancellation = {
    captureHash: digest,
    command: {
      caseId: f.request.command.id,
      expectedScopeHash: f.capture.scopeHash,
      reason: 'Rascunho cancelado após revisar os dados da identidade.',
    },
    acceptance: { ...f.capture.acceptance, purpose: 'adult_removal_case_cancel_v1' },
    cancelledAt: f.capture.capturedAt,
  }
  expect(AdultRemovalCaseCancellationRecordSchema.safeParse(cancellation).success).toBe(true)
  expect(
    AdultRemovalCaseCancellationRecordSchema.safeParse({
      ...cancellation,
      acceptance: f.capture.acceptance,
    }).success,
  ).toBe(false)
})
