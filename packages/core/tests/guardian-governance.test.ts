import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GuardianGovernanceReceiptSchema,
  LeaveGuardianshipSchema,
  RequestGuardianRemovalSchema,
  RespondGuardianRemovalSchema,
} from '../src/family-identity/guardian-governance'

test('as concordâncias e a sessão não podem ser declaradas no comando do navegador', () => {
  const request = {
    profileId: randomUUID(),
    targetUserId: randomUUID(),
    expectedGuardianVersion: 1,
    requestId: randomUUID(),
  }
  expect(RequestGuardianRemovalSchema.safeParse(request).success).toBe(true)
  for (const extra of [
    { approved: true },
    { confirmedBy: request.targetUserId },
    { actorSessionId: randomUUID() },
  ])
    expect(RequestGuardianRemovalSchema.safeParse({ ...request, ...extra }).success).toBe(false)
  const response = {
    changeId: randomUUID(),
    expectedVersion: 1,
    decision: 'approve',
    requestId: randomUUID(),
  }
  expect(RespondGuardianRemovalSchema.safeParse(response).success).toBe(true)
  expect(
    RespondGuardianRemovalSchema.safeParse({ ...response, targetUserId: randomUUID() }).success,
  ).toBe(false)
})

test('a saída própria não seleciona outra pessoa nem permite fabricar uma concordância bilateral', () => {
  const command = { profileId: randomUUID(), expectedGuardianVersion: 1, requestId: randomUUID() }
  expect(LeaveGuardianshipSchema.safeParse(command).success).toBe(true)
  expect(
    LeaveGuardianshipSchema.safeParse({ ...command, targetUserId: randomUUID() }).success,
  ).toBe(false)
})

test('a mudança de permissões exige lista explícita e não se confunde com retirada', () => {
  const receipt = {
    changeId: randomUUID(),
    profileId: randomUUID(),
    kind: 'permissions',
    requestedByUserId: randomUUID(),
    targetUserId: randomUUID(),
    state: 'pending',
    version: 1,
    guardianAuthorizationVersion: 1,
    createdAt: '2026-12-13T00:00:00.000Z',
    expiresAt: '2026-12-20T00:00:00.000Z',
    completedAt: null,
  }
  expect(GuardianGovernanceReceiptSchema.safeParse(receipt).success).toBe(false)
  expect(
    GuardianGovernanceReceiptSchema.safeParse({ ...receipt, permissions: ['read_progress'] })
      .success,
  ).toBe(true)
  for (const permissions of [[], ['read_progress', 'read_progress'], ['manage_billing']])
    expect(GuardianGovernanceReceiptSchema.safeParse({ ...receipt, permissions }).success).toBe(
      false,
    )
  expect(
    GuardianGovernanceReceiptSchema.safeParse({
      ...receipt,
      kind: 'removal',
      permissions: ['read_progress'],
    }).success,
  ).toBe(false)
})

test('recibo distingue pedido bilateral de saída própria e exige a conclusão da alteração', () => {
  const actorId = randomUUID()
  const receipt = {
    changeId: randomUUID(),
    profileId: randomUUID(),
    kind: 'removal',
    requestedByUserId: actorId,
    targetUserId: randomUUID(),
    state: 'pending',
    version: 1,
    guardianAuthorizationVersion: 1,
    createdAt: '2026-12-10T12:00:00.000Z',
    expiresAt: '2026-12-17T12:00:00.000Z',
    completedAt: null,
  }
  expect(GuardianGovernanceReceiptSchema.safeParse(receipt).success).toBe(true)
  expect(GuardianGovernanceReceiptSchema.safeParse({ ...receipt, state: 'approved' }).success).toBe(
    false,
  )
  expect(
    GuardianGovernanceReceiptSchema.safeParse({ ...receipt, targetUserId: actorId }).success,
  ).toBe(false)
  const leave = {
    ...receipt,
    kind: 'self_leave',
    targetUserId: actorId,
    state: 'approved',
    expiresAt: null,
    completedAt: receipt.createdAt,
  }
  expect(GuardianGovernanceReceiptSchema.safeParse(leave).success).toBe(true)
  expect(
    GuardianGovernanceReceiptSchema.safeParse({ ...leave, targetUserId: randomUUID() }).success,
  ).toBe(false)
})
