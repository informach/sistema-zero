import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdultAuthDetachmentRecordSchema,
  canonicalAdultAuthDetachment,
  canonicalDetachAdultAuth,
  DetachAdultAuthRequestSchema,
} from '../src/account-removal/auth-detachment'
import { sha256Hex } from '../src/security'

function fixture() {
  const command = DetachAdultAuthRequestSchema.parse({
    purpose: 'adult_removal_auth_detachment_v2',
    operationId: randomUUID(),
    target: { kind: 'adult_account', accountId: randomUUID() },
    expectedPurposeHash: '1'.repeat(64),
  })
  return AdultAuthDetachmentRecordSchema.parse({
    command,
    requestHash: sha256Hex(canonicalDetachAdultAuth(command)),
    confirmation: {
      operationId: command.operationId,
      caseId: randomUUID(),
      target: command.target,
      state: 'confirmed',
      purposeHash: command.expectedPurposeHash,
      confirmedAt: '2026-12-01T00:00:00.000000Z',
      captureHash: '2'.repeat(64),
      scopeHash: '3'.repeat(64),
      fencedAccountVersion: 1,
      counts: {
        profiles: 1,
        guardianships: 1,
        financialFamilies: 1,
        memberships: 1,
        adultInstitutionLinks: 0,
      },
    },
    startedAt: '2027-01-01T00:00:00.000000Z',
    detachedAt: '2027-01-01T00:00:00.001000Z',
    counts: {
      financialFamiliesReleased: 1,
      membershipsEnded: 1,
      guardianshipsEnded: 1,
      pendingInvitationsWithdrawn: 0,
      adultInstitutionLinksEnded: 0,
      refreshFamiliesRevoked: 1,
      desktopDevicesRevoked: 0,
      studyGrantsRevoked: 0,
      studyCodesRevoked: 0,
      passwordResetTokensDeleted: 0,
      otpCodesDeleted: 0,
      impersonationTokensDeleted: 0,
      desktopPairingsDeleted: 0,
    },
  })
}

test('desvinculação aceita só propósito adulto, sem ator, prova, perfil ou flags do caller', () => {
  const { command } = fixture()
  for (const extra of [
    { actor: { userId: randomUUID(), sessionId: randomUUID() } },
    { allowDeleted: true },
    { approved: true },
    { profileIds: [randomUUID()] },
    { target: { kind: 'learner_profile', profileId: randomUUID() } },
  ])
    expect(DetachAdultAuthRequestSchema.safeParse({ ...command, ...extra }).success).toBe(false)
})

test('recibo correlaciona propósito e mantém janela própria mesmo após TTL da aprovação', () => {
  const f = fixture()
  expect(AdultAuthDetachmentRecordSchema.safeParse(f).success).toBe(true)
  for (const change of [
    { command: { ...f.command, operationId: randomUUID() } },
    { command: { ...f.command, target: { kind: 'adult_account', accountId: randomUUID() } } },
    { command: { ...f.command, expectedPurposeHash: '4'.repeat(64) } },
    { startedAt: '2026-11-30T00:00:00.000000Z' },
    { detachedAt: '2027-01-01T00:00:02.000000Z' },
    { detachedAt: '2026-12-31T23:59:59.999000Z' },
    { counts: { ...f.counts, membershipsEnded: -1 } },
  ])
    expect(AdultAuthDetachmentRecordSchema.safeParse({ ...f, ...change }).success).toBe(false)
})

test('canonização independe da ordem JSONB e distingue contagens e comando completos', () => {
  const f = fixture()
  // Reorder the record object while retaining every nested field.
  const reversed = Object.fromEntries(Object.entries(f).reverse())
  expect(canonicalAdultAuthDetachment(reversed)).toBe(canonicalAdultAuthDetachment(f))
  expect(
    canonicalAdultAuthDetachment({ ...f, counts: { ...f.counts, otpCodesDeleted: 1 } }),
  ).not.toBe(canonicalAdultAuthDetachment(f))
  expect(canonicalDetachAdultAuth({ ...f.command, expectedPurposeHash: '0'.repeat(64) })).not.toBe(
    canonicalDetachAdultAuth(f.command),
  )
})
