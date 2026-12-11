import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AcceptGuardianReviewSchema,
  DecideGuardianReviewSchema,
  GuardianReviewLookupQuerySchema,
  GuardianReviewPreviewQuerySchema,
  GuardianReviewReceiptSchema,
  OpenGuardianDisputeSchema,
  OpenGuardianRecoverySchema,
  OwnGuardianReviewViewSchema,
  PrepareGuardianReviewSchema,
} from '../src/family-identity/guardian-review'

const pending = () => ({
  caseId: randomUUID(),
  profileId: randomUUID(),
  profileLabel: 'Perfil sintético de revisão',
  targetUserId: randomUUID(),
  reason: 'recovery',
  operation: 'recognize_guardianship',
  state: 'pending_review',
  permissions: ['read_progress'],
  version: 1,
  createdAt: '2026-12-11T12:00:00.000Z',
  expiresAt: '2026-12-18T12:00:00.000Z',
  reviewedAt: null,
  completedAt: null,
  resultGuardianVersion: null,
})

test('seleção nominal exige busca limitada e não aceita papel ou fatos declarados na prévia', () => {
  const query = { kind: 'profile', q: 'Pessoa', limit: 25 }
  expect(GuardianReviewLookupQuerySchema.safeParse(query).success).toBe(true)
  for (const change of [
    { q: 'ab' },
    { limit: 26 },
    { kind: 'guardian' },
    { role: 'admin' },
    { after: 'inválido' },
  ])
    expect(GuardianReviewLookupQuerySchema.safeParse({ ...query, ...change }).success).toBe(false)
  const preview = { profileId: randomUUID(), targetUserId: randomUUID() }
  expect(GuardianReviewPreviewQuerySchema.safeParse(preview).success).toBe(true)
  expect(
    GuardianReviewPreviewQuerySchema.safeParse({ ...preview, expectedGuardianVersion: 1 }).success,
  ).toBe(false)
})

test('entrada própria não aceita destinatário, operador ou autorização declarados pelo navegador', () => {
  const recovery = { profileId: randomUUID(), expectedGuardianVersion: 1, requestId: randomUUID() }
  expect(OpenGuardianRecoverySchema.safeParse(recovery).success).toBe(true)
  for (const extra of [
    { targetUserId: randomUUID() },
    { approved: true },
    { staff: true },
    { sessionId: randomUUID() },
  ])
    expect(OpenGuardianRecoverySchema.safeParse({ ...recovery, ...extra }).success).toBe(false)
  const dispute = { ...recovery, targetUserId: randomUUID(), operation: 'invalidate_authority' }
  expect(OpenGuardianDisputeSchema.safeParse(dispute).success).toBe(true)
  expect(
    OpenGuardianDisputeSchema.safeParse({ ...dispute, operation: 'recognize_guardianship' })
      .success,
  ).toBe(false)
  const decision = {
    caseId: randomUUID(),
    expectedVersion: 1,
    inspectionHash: 'a'.repeat(64),
    decision: 'approve',
    reviewConfirmed: true,
    requestId: randomUUID(),
  }
  expect(DecideGuardianReviewSchema.safeParse(decision).success).toBe(true)
  for (const changed of [
    { reviewConfirmed: false },
    { reviewConfirmed: undefined },
    { inspectionHash: 'case-conferido' },
    { reviewedBy: randomUUID() },
  ])
    expect(DecideGuardianReviewSchema.safeParse({ ...decision, ...changed }).success).toBe(false)
  const accept = { caseId: randomUUID(), expectedVersion: 2, requestId: randomUUID() }
  expect(AcceptGuardianReviewSchema.safeParse(accept).success).toBe(true)
  expect(
    AcceptGuardianReviewSchema.safeParse({ ...accept, acceptedByUserId: randomUUID() }).success,
  ).toBe(false)
})

test('preparação seleciona permissões somente para reconhecimento e versão para encerrar ou invalidar', () => {
  const command = {
    profileId: randomUUID(),
    targetUserId: randomUUID(),
    reason: 'dispute',
    operation: 'end_guardianship',
    expectedGuardianVersion: 1,
    permissions: [],
    requestId: randomUUID(),
  }
  expect(PrepareGuardianReviewSchema.safeParse(command).success).toBe(true)
  expect(
    PrepareGuardianReviewSchema.safeParse({ ...command, expectedGuardianVersion: null }).success,
  ).toBe(false)
  expect(
    PrepareGuardianReviewSchema.safeParse({ ...command, permissions: ['manage_consents'] }).success,
  ).toBe(false)
  const recognize = {
    ...command,
    operation: 'recognize_guardianship',
    expectedGuardianVersion: null,
    permissions: ['read_progress'],
  }
  expect(PrepareGuardianReviewSchema.safeParse(recognize).success).toBe(true)
  for (const permissions of [[], ['read_progress', 'read_progress'], ['financial_administration']])
    expect(PrepareGuardianReviewSchema.safeParse({ ...recognize, permissions }).success).toBe(false)
})

test('reconhecimento aguarda aceite e recibos de aprovação exigem revisão, conclusão e resultado', () => {
  const base = pending()
  expect(GuardianReviewReceiptSchema.safeParse(base).success).toBe(true)
  const reviewed = {
    ...base,
    state: 'awaiting_acceptance',
    version: 2,
    reviewedAt: '2026-12-11T12:02:00.000Z',
  }
  expect(GuardianReviewReceiptSchema.safeParse(reviewed).success).toBe(true)
  expect(
    OwnGuardianReviewViewSchema.safeParse({ receipt: reviewed, canAccept: true }).success,
  ).toBe(true)
  expect(OwnGuardianReviewViewSchema.safeParse({ receipt: base, canAccept: true }).success).toBe(
    false,
  )
  const approved = {
    ...reviewed,
    state: 'approved',
    version: 3,
    completedAt: '2026-12-11T12:03:00.000Z',
    resultGuardianVersion: 1,
  }
  expect(GuardianReviewReceiptSchema.safeParse(approved).success).toBe(true)
  for (const changes of [
    { reviewedAt: null },
    { completedAt: null },
    { resultGuardianVersion: null },
    { completedAt: base.expiresAt },
    { completedAt: base.createdAt },
    { state: 'declined' },
    { permissions: [] },
    { reviewedByUserId: randomUUID() },
  ])
    expect(GuardianReviewReceiptSchema.safeParse({ ...approved, ...changes }).success).toBe(false)
  expect(GuardianReviewReceiptSchema.safeParse({ ...reviewed, state: 'expired' }).success).toBe(
    true,
  )
  expect(
    GuardianReviewReceiptSchema.safeParse({
      ...reviewed,
      operation: 'end_guardianship',
      permissions: [],
    }).success,
  ).toBe(false)
  const ended = {
    ...approved,
    operation: 'end_guardianship',
    permissions: [],
    resultGuardianVersion: 2,
  }
  expect(GuardianReviewReceiptSchema.safeParse(ended).success).toBe(true)
})
