import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { GuardianGovernanceService } from '../../src/application/guardians/guardian-governance.service'
import type { GuardianGovernanceRepository } from '../../src/domain/ports/guardian-governance-repository.port'
import { ParentReauthenticationRequiredError } from '../../src/domain/study-access/errors'

function fixture() {
  const actor: VerifiedActor = {
    actorId: randomUUID(),
    sessionId: randomUUID(),
    kind: 'adult',
    familyId: null,
    effectiveProfileId: null,
    supportCaseId: null,
    authorizationVersion: 1,
  }
  const calls: unknown[] = []
  const request: GuardianGovernanceRepository['request'] = async (identity, command) => {
    calls.push({ identity, command })
    return {
      changeId: command.requestId,
      profileId: command.profileId,
      requestedByUserId: identity.userId,
      targetUserId: command.targetUserId,
      kind: 'removal',
      state: 'pending',
      version: 1,
      guardianAuthorizationVersion: command.expectedGuardianVersion,
      createdAt: '2026-12-10T12:00:00.000Z',
      expiresAt: '2026-12-17T12:00:00.000Z',
      completedAt: null,
    }
  }
  const unused = async (): Promise<never> => {
    throw new Error('Porta não usada neste cenário.')
  }
  const repository: GuardianGovernanceRepository = {
    requestPermissions: unused,
    request,
    view: unused,
    respond: unused,
    withdraw: unused,
    leave: unused,
  }
  return {
    actor,
    calls,
    service: new GuardianGovernanceService(repository),
    command: {
      profileId: randomUUID(),
      targetUserId: randomUUID(),
      expectedGuardianVersion: 1,
      requestId: randomUUID(),
    },
  }
}

test('a pessoa que pede a retirada vem da sessão, sem concordância do outro inventada', async () => {
  const f = fixture()
  const receipt = await f.service.request(f.actor, f.command, true)
  expect(receipt.state).toBe('pending')
  expect(f.calls).toEqual([
    { identity: { userId: f.actor.actorId, sessionId: f.actor.sessionId }, command: f.command },
  ])
})

test('suporte, aprendiz e autenticação antiga não chegam ao repositório', () => {
  const f = fixture()
  for (const actor of [
    { ...f.actor, kind: 'learner' as const, effectiveProfileId: f.command.profileId },
    { ...f.actor, supportCaseId: randomUUID() },
  ])
    expect(() => f.service.request(actor, f.command, true)).toThrow(ForbiddenError)
  expect(() => f.service.request(f.actor, f.command, false)).toThrow(
    ParentReauthenticationRequiredError,
  )
  expect(f.calls).toEqual([])
})

test('a saída própria e a resposta do destinatário não podem trocar de ator pelo corpo', () => {
  const f = fixture()
  expect(() =>
    f.service.request(f.actor, { ...f.command, targetUserId: f.actor.actorId }, true),
  ).toThrow(ForbiddenError)
  expect(() =>
    f.service.respond(
      f.actor,
      {
        changeId: randomUUID(),
        expectedVersion: 1,
        decision: 'approve',
        requestId: randomUUID(),
        actorId: f.command.targetUserId,
      },
      true,
    ),
  ).toThrow()
  expect(f.calls).toEqual([])
})
