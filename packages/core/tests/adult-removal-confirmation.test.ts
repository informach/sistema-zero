import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdultRemovalCaseCaptureRecordSchema,
  canonicalAdultRemovalCaseCaptureRecord,
  canonicalCaptureAdultRemovalCase,
} from '../src/account-removal/case'
import {
  AdultRemovalConfirmationRecordSchema,
  ConfirmAdultRemovalRequestSchema,
  canonicalAdultRemovalConfirmation,
  canonicalConfirmAdultRemoval,
} from '../src/account-removal/confirmation'
import { sha256Hex } from '../src/security'

function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    captureCommand = {
      id: randomUUID(),
      target: { kind: 'adult_account' as const, accountId: randomUUID() },
      expectedAccountVersion: 0,
      expectedAccountCreatedAt: '2026-11-29T00:00:00.123456Z',
      reason: 'Análise administrativa solicitada para esta conta adulta.',
    },
    acceptance = {
      purpose: 'adult_removal_case_capture_v1' as const,
      actorId: actor.userId,
      sessionSnapshotId: actor.sessionId,
      role: 'superadmin' as const,
      userVersion: 0,
      checkedAt: '2026-11-29T12:00:00.000Z',
      validUntil: '2026-11-29T12:00:02.000Z',
    },
    capture = AdultRemovalCaseCaptureRecordSchema.parse({
      command: captureCommand,
      targetRoleSnapshot: 'customer',
      acceptance,
      capturedAt: '2026-11-29T12:00:00.000000Z',
      expiresAt: '2026-12-29T12:00:00.000000Z',
      retentionPolicy: 'adult-removal-draft-30d-v1',
      counts: {
        profiles: 1,
        guardianships: 1,
        financialFamilies: 1,
        memberships: 1,
        adultInstitutionLinks: 0,
      },
      scopeHash: '1'.repeat(64),
      requestHash: sha256Hex(
        canonicalCaptureAdultRemovalCase({ actorId: actor.userId, command: captureCommand }),
      ),
    }),
    captureHash = sha256Hex(canonicalAdultRemovalCaseCaptureRecord(capture)),
    request = ConfirmAdultRemovalRequestSchema.parse({
      actor,
      command: {
        operationId: randomUUID(),
        caseId: captureCommand.id,
        target: captureCommand.target,
        expectedCaptureHash: captureHash,
        expectedScopeHash: capture.scopeHash,
        reason: 'Confirmo exclusivamente a remoção da identidade adulta.',
      },
    }),
    record = AdultRemovalConfirmationRecordSchema.parse({
      command: request.command,
      capture: { hash: captureHash, record: capture },
      acceptance: { ...acceptance, purpose: 'adult_removal_confirm_v2' },
      requestHash: sha256Hex(
        canonicalConfirmAdultRemoval({ actorId: actor.userId, command: request.command }),
      ),
      confirmedAt: capture.capturedAt,
      fencedAccountVersion: 1,
    })
  return { actor, request, record }
}
test('confirmação não aceita prova, flag de corte ou papel alegado pelo navegador', () => {
  const f = fixture()
  for (const flag of [
    { allowDeleted: true },
    { nativeReady: true },
    { acceptance: f.record.acceptance },
  ])
    expect(ConfirmAdultRemovalRequestSchema.safeParse({ ...f.request, ...flag }).success).toBe(
      false,
    )
  expect(
    ConfirmAdultRemovalRequestSchema.safeParse({
      ...f.request,
      actor: { ...f.actor, role: 'superadmin' },
    }).success,
  ).toBe(false)
  expect(
    ConfirmAdultRemovalRequestSchema.safeParse({
      ...f.request,
      command: { ...f.request.command, expectedCaptureHash: 'x' },
    }).success,
  ).toBe(false)
})
test('propósito correlaciona autor, caso, alvo, hashes e versão adulta cercada', () => {
  const { record } = fixture()
  for (const value of [
    { ...record, acceptance: { ...record.acceptance, actorId: randomUUID() } },
    { ...record, acceptance: { ...record.acceptance, purpose: 'adult_removal_case_capture_v1' } },
    { ...record, command: { ...record.command, caseId: randomUUID() } },
    {
      ...record,
      command: { ...record.command, target: { kind: 'adult_account', accountId: randomUUID() } },
    },
    { ...record, command: { ...record.command, expectedCaptureHash: '0'.repeat(64) } },
    { ...record, command: { ...record.command, expectedScopeHash: '0'.repeat(64) } },
    { ...record, fencedAccountVersion: 2 },
  ])
    expect(AdultRemovalConfirmationRecordSchema.safeParse(value).success).toBe(false)
})
test('confirmação precisa ocorrer durante a janela própria e antes do TTL do caso', () => {
  const { record } = fixture()
  expect(
    AdultRemovalConfirmationRecordSchema.safeParse({
      ...record,
      confirmedAt: record.acceptance.validUntil,
    }).success,
  ).toBe(false)
  expect(
    AdultRemovalConfirmationRecordSchema.safeParse({
      ...record,
      confirmedAt: record.capture.record.expiresAt,
      acceptance: {
        ...record.acceptance,
        checkedAt: record.capture.record.expiresAt,
        validUntil: '2026-12-29T12:00:02.000Z',
      },
    }).success,
  ).toBe(false)
  expect(
    AdultRemovalConfirmationRecordSchema.safeParse({
      ...record,
      acceptance: { ...record.acceptance, validUntil: '2026-11-29T12:00:02.001Z' },
    }).success,
  ).toBe(false)
})
test('nonce cobre comando completo e autor; propósito conserva a sessão real de confirmação', () => {
  const f = fixture(),
    canonical = canonicalConfirmAdultRemoval({
      actorId: f.actor.userId,
      command: f.request.command,
    }),
    purpose = canonicalAdultRemovalConfirmation(f.record)
  expect(
    canonicalConfirmAdultRemoval({
      actorId: f.actor.userId,
      command: {
        ...f.request.command,
        reason: 'Outra justificativa administrativa para confirmar esta conta.',
      },
    }),
  ).not.toBe(canonical)
  expect(
    canonicalConfirmAdultRemoval({ actorId: randomUUID(), command: f.request.command }),
  ).not.toBe(canonical)
  expect(
    canonicalAdultRemovalConfirmation({
      ...f.record,
      acceptance: { ...f.record.acceptance, sessionSnapshotId: randomUUID() },
    }),
  ).not.toBe(purpose)
})
