import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { FamilyProfileAllocationsService } from '../../src/application/profile-admission/family-profile-allocations.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { FamilyAuthority } from '../../src/domain/ports/family-authority.port'
import type { FamilyProfileAllocationsRepository } from '../../src/domain/ports/family-profile-allocations.port'
import type { GuardianAuthorizationAuthority } from '../../src/domain/ports/guardian-authorization.port'

function setup(afterCommit?: 'confirmed' | 'different' | 'denied') {
  const base = Date.parse('2026-12-05T12:00:00Z'),
    familyId = randomUUID(),
    profileId = randomUUID()
  let now = base,
    managed = true,
    guarded = true,
    calls = 0,
    expiredDuringWrite = false,
    wrongFamily = false
  const actor: ParentProfileActor = { userId: randomUUID(), sessionId: randomUUID() }
  const command = {
    operationId: randomUUID(),
    profileId,
    source: { kind: 'purchase' as const, id: randomUUID(), version: 1 },
  }
  const permissions: string[] = []
  const family: FamilyAuthority = {
    authorize: async (request) => ({
      ...request,
      familyId: wrongFamily ? randomUUID() : request.familyId,
      allowed: managed,
      familyVersion: managed ? 1 : null,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    }),
  }
  const guardian: GuardianAuthorizationAuthority = {
    authorize: async (request) => {
      permissions.push(request.permission)
      return {
        ...request,
        allowed: guarded,
        authorizationVersion: guarded ? 1 : null,
        validUntil: new Date((afterCommit ? now : base) + 1000).toISOString(),
      }
    },
  }
  const repository: FamilyProfileAllocationsRepository = {
    allocate: async (input, window) => {
      calls++
      window.assertCurrent()
      if (expiredDuringWrite) now = base + 1000
      if (afterCommit === 'denied') guarded = false
      return {
        operationId: input.operationId,
        allocationId: input.operationId,
        version: 1,
        state: 'active',
      }
    },
    release: async (input, window) => {
      calls++
      window.assertCurrent()
      return {
        operationId: input.operationId,
        allocationId: input.allocationId,
        version: input.expectedVersion + 1,
        state: 'ended',
      }
    },
    list: async (input, window) => {
      calls++
      window.assertCurrent()
      return {
        familyId,
        profileId: input.profileId,
        allocations: afterCommit
          ? [
              {
                id: command.operationId,
                version: 1,
                source: {
                  ...command.source,
                  id: afterCommit === 'different' ? randomUUID() : command.source.id,
                },
              },
            ]
          : [],
        page: { limit: input.limit, nextCursor: null },
      }
    },
  }
  return {
    actor,
    familyId,
    profileId,
    command,
    permissions,
    calls: () => calls,
    service: new FamilyProfileAllocationsService({
      family,
      guardian,
      repository,
      clock: () => new Date(now),
    }),
    denyFamily: () => {
      managed = false
    },
    denyGuardian: () => {
      guarded = false
    },
    expireDuringWrite: () => {
      expiredDuringWrite = true
    },
    mismatch: () => {
      wrongFamily = true
    },
  }
}

test('atribuir vaga exige gestão da família e organização atual da criança', async () => {
  const h = setup()
  const result = await h.service.allocate(h.actor, h.familyId, h.command)
  expect(result.allocationId).toBe(h.command.operationId)
  expect(h.permissions).toEqual(['organize_activities'])
  expect(h.calls()).toBe(1)
})
test('pagador sem gestão familiar ou sem guarda não alcança a escrita', async () => {
  const first = setup()
  first.denyFamily()
  await expect(
    first.service.allocate(first.actor, first.familyId, first.command),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  expect(first.calls()).toBe(0)
  const second = setup()
  second.denyGuardian()
  await expect(
    second.service.allocate(second.actor, second.familyId, second.command),
  ).rejects.toBeInstanceOf(ContentNotFoundError)
  expect(second.calls()).toBe(0)
})
test('resposta de outra família não autoriza e a janela menor da guarda não é renovada', async () => {
  const first = setup()
  first.mismatch()
  await expect(
    first.service.allocate(first.actor, first.familyId, first.command),
  ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
  expect(first.calls()).toBe(0)
  const second = setup()
  second.expireDuringWrite()
  await expect(
    second.service.allocate(second.actor, second.familyId, second.command),
  ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
})
test('listar vagas exige organizar; o gestor pode parar de financiar sem alterar custódia', async () => {
  const h = setup()
  await h.service.list(h.actor, h.familyId, { profileId: h.profileId })
  expect(h.permissions).toEqual(['organize_activities'])
  h.denyGuardian()
  const result = await h.service.release(h.actor, h.familyId, {
    operationId: randomUUID(),
    allocationId: randomUUID(),
    expectedVersion: 1,
  })
  expect(result.state).toBe('ended')
  expect(h.permissions).toEqual(['organize_activities'])
})

test('confere uma vaga já gravada quando a confirmação demora, sem gravar outra vez', async () => {
  const h = setup('confirmed')
  h.expireDuringWrite()
  expect((await h.service.allocate(h.actor, h.familyId, h.command)).allocationId).toBe(
    h.command.operationId,
  )
  expect(h.permissions).toEqual(['organize_activities', 'organize_activities'])
  expect(h.calls()).toBe(2)
})
test('uma vaga de outra compra ou a perda da guarda não confirmam o pedido', async () => {
  for (const status of ['different', 'denied'] as const) {
    const h = setup(status)
    h.expireDuringWrite()
    await expect(h.service.allocate(h.actor, h.familyId, h.command)).rejects.toBeInstanceOf(
      status === 'denied' ? ContentNotFoundError : ParentAuthorityUnavailableError,
    )
    expect(h.calls()).toBe(status === 'denied' ? 1 : 2)
  }
})
