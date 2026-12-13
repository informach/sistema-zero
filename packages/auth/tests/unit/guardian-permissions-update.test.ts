import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { GuardianGovernanceService } from '../../src/application/guardians/guardian-governance.service'
import type { GuardianGovernanceRepository } from '../../src/domain/ports/guardian-governance-repository.port'
import { ParentReauthenticationRequiredError } from '../../src/domain/study-access/errors'

/** Porta de persistência explícita; não simula concordância nem gravação SQL. */
function fixture() {
  const actor: VerifiedActor = {
    actorId: randomUUID(),
    sessionId: randomUUID(),
    familyId: null,
    kind: 'adult',
    effectiveProfileId: null,
    supportCaseId: null,
    authorizationVersion: 1,
  }
  const command = {
    profileId: randomUUID(),
    guardianUserId: randomUUID(),
    permissions: ['read_progress'],
    expectedVersion: 3,
    requestId: randomUUID(),
  }
  const calls: unknown[] = []
  const unused = async (): Promise<never> => {
    throw new Error('Operação inesperada.')
  }
  const repository: GuardianGovernanceRepository = {
    request: unused,
    respond: unused,
    withdraw: unused,
    leave: unused,
    view: unused,
    requestPermissions: async (identity, input) => {
      calls.push({ identity, input })
      return {
        changeId: input.requestId,
        profileId: input.profileId,
        kind: 'permissions',
        permissions: input.permissions,
        requestedByUserId: identity.userId,
        targetUserId: input.guardianUserId,
        state: 'pending',
        version: 1,
        guardianAuthorizationVersion: input.expectedVersion,
        createdAt: '2026-12-13T00:00:00.000Z',
        expiresAt: '2026-12-20T00:00:00.000Z',
        completedAt: null,
      }
    },
  }
  return { actor, command, calls, service: new GuardianGovernanceService(repository) }
}

test('mudar permissões produz pedido pendente na identidade da sessão e conserva a versão atual', async () => {
  const f = fixture()
  expect(await f.service.requestPermissions(f.actor, f.command, true)).toMatchObject({
    kind: 'permissions',
    permissions: ['read_progress'],
    state: 'pending',
    guardianAuthorizationVersion: 3,
    completedAt: null,
  })
  expect(f.calls).toEqual([
    {
      identity: { userId: f.actor.actorId, sessionId: f.actor.sessionId },
      input: f.command,
    },
  ])
})

test('a proposta não aceita sessão antiga, suporte, perfil selecionado ou identidade no corpo', () => {
  const f = fixture()
  expect(() => f.service.requestPermissions(f.actor, f.command, false)).toThrow(
    ParentReauthenticationRequiredError,
  )
  for (const actor of [
    { ...f.actor, supportCaseId: randomUUID() },
    { ...f.actor, effectiveProfileId: f.command.profileId },
  ])
    expect(() => f.service.requestPermissions(actor, f.command, true)).toThrow(ForbiddenError)
  expect(() =>
    f.service.requestPermissions(
      f.actor,
      { ...f.command, approvedBy: f.command.guardianUserId },
      true,
    ),
  ).toThrow()
  expect(f.calls).toEqual([])
})

test('ninguém concorda pelas duas pessoas nem propõe permissões duplicadas', () => {
  const f = fixture()
  expect(() =>
    f.service.requestPermissions(f.actor, { ...f.command, guardianUserId: f.actor.actorId }, true),
  ).toThrow(ForbiddenError)
  expect(() =>
    f.service.requestPermissions(
      f.actor,
      { ...f.command, permissions: ['read_progress', 'read_progress'] },
      true,
    ),
  ).toThrow()
  expect(f.calls).toEqual([])
})
