import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { FamilyProfileAllocationsService } from '../../src/application/profile-admission/family-profile-allocations.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { FamilyAuthority } from '../../src/domain/ports/family-authority.port'
import type { FamilyCommerceAuthorityReader } from '../../src/domain/ports/family-commerce-authority.port'
import type { FamilyProfileAllocationsRepository } from '../../src/domain/ports/family-profile-allocations.port'

function setup(options: { commerce?: boolean; authorityDelayMs?: number } = {}) {
  const base = Date.parse('2026-12-05T12:00:00Z'),
    familyId = randomUUID(),
    profileId = randomUUID()
  let now = base,
    managed = true,
    selected = true,
    delayedSelection = false,
    calls = 0,
    expiredDuringWrite = false,
    wrongFamily = false
  let wrongSelection: 'family' | 'account' | 'profile' | null = null
  const actor: ParentProfileActor = { userId: randomUUID(), sessionId: randomUUID() }
  const command = {
    operationId: randomUUID(),
    profileId,
    source: { kind: 'purchase' as const, id: randomUUID(), version: 1 },
  }
  const family: FamilyAuthority = {
    authorize: async (request) => {
      if (options.authorityDelayMs)
        await new Promise((resolve) => setTimeout(resolve, options.authorityDelayMs))
      return {
        ...request,
        familyId: wrongFamily ? randomUUID() : request.familyId,
        allowed: managed,
        familyVersion: managed ? 1 : null,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 2000).toISOString(),
      }
    },
  }
  const selections: string[][] = []
  const commerce: Pick<FamilyCommerceAuthorityReader, 'selectionScope'> = {
    selectionScope: async (accountId, requestedFamily, profileIds) => {
      selections.push([...profileIds])
      if (delayedSelection) now = base + 2000
      return {
        op: 'selection_scope',
        accountId: wrongSelection === 'account' ? randomUUID() : accountId,
        familyId: wrongSelection === 'family' ? randomUUID() : requestedFamily,
        profileIds: wrongSelection === 'profile' ? [randomUUID()] : profileIds,
        allowed: selected,
        checkedAt: new Date(delayedSelection ? base + 1000 : base).toISOString(),
        validUntil: new Date(delayedSelection ? base + 3000 : base + 1000).toISOString(),
      }
    },
  }
  const repository: FamilyProfileAllocationsRepository = {
    allocate: async (input, window) => {
      calls++
      window.assertCurrent()
      if (expiredDuringWrite) now = base + 1000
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
        allocations: [],
        page: { limit: input.limit, nextCursor: null },
      }
    },
  }
  return {
    actor,
    familyId,
    profileId,
    command,
    selections,
    calls: () => calls,
    service: new FamilyProfileAllocationsService({
      family,
      commerce: options.commerce === false ? undefined : commerce,
      repository,
      clock: () => new Date(now),
    }),
    denyFamily: () => {
      managed = false
    },
    denySelection: () => {
      selected = false
    },
    expireDuringWrite: () => {
      expiredDuringWrite = true
    },
    mismatchSelection: (part: 'family' | 'account' | 'profile' = 'family') => {
      wrongSelection = part
    },
    delaySelection: () => {
      delayedSelection = true
    },
    mismatch: () => {
      wrongFamily = true
    },
  }
}

test('relógio civil parado não permite financiar depois de dois segundos físicos', async () => {
  const h = setup({ authorityDelayMs: 2100 })
  await expect(h.service.allocate(h.actor, h.familyId, h.command)).rejects.toBeInstanceOf(
    ParentAuthorityUnavailableError,
  )
  expect(h.calls()).toBe(0)
  expect(h.selections).toEqual([])
})

test('atribuir vaga exige sessão com gestão e seleção comercial atual da mesma família', async () => {
  const h = setup()
  const result = await h.service.allocate(h.actor, h.familyId, h.command)
  expect(result.allocationId).toBe(h.command.operationId)
  expect(h.selections).toEqual([[h.profileId]])
  expect(h.calls()).toBe(1)
})

test('financiar e consultar a vaga não exige delegação de acompanhamento do titular', async () => {
  const h = setup()
  expect((await h.service.allocate(h.actor, h.familyId, h.command)).state).toBe('active')
  expect(await h.service.list(h.actor, h.familyId, { profileId: h.profileId })).toMatchObject({
    familyId: h.familyId,
    profileId: h.profileId,
  })
  expect(h.selections).toEqual([[h.profileId], [h.profileId]])
})
test('pagador sem gestão familiar ou perfil sem seleção comercial não alcança a escrita', async () => {
  const first = setup()
  first.denyFamily()
  await expect(
    first.service.allocate(first.actor, first.familyId, first.command),
  ).rejects.toBeInstanceOf(AccessDeniedError)
  expect(first.calls()).toBe(0)
  const second = setup()
  second.denySelection()
  await expect(
    second.service.allocate(second.actor, second.familyId, second.command),
  ).rejects.toBeInstanceOf(ContentNotFoundError)
  expect(second.calls()).toBe(0)
})
test('resposta de outra família não autoriza e a janela menor da seleção não é renovada', async () => {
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
test('listar vagas exige seleção financeira; encerrar financiamento conserva a custódia', async () => {
  const h = setup()
  await h.service.list(h.actor, h.familyId, { profileId: h.profileId })
  expect(h.selections).toEqual([[h.profileId]])
  h.denySelection()
  const result = await h.service.release(h.actor, h.familyId, {
    operationId: randomUUID(),
    allocationId: randomUUID(),
    expectedVersion: 1,
  })
  expect(result.state).toBe('ended')
  expect(h.selections).toEqual([[h.profileId]])
})

test('a seleção de outra família e a resposta que ultrapassa a janela original não autorizam', async () => {
  for (const change of ['mismatchSelection', 'delaySelection'] as const) {
    const h = setup()
    h[change]()
    await expect(h.service.allocate(h.actor, h.familyId, h.command)).rejects.toBeInstanceOf(
      ParentAuthorityUnavailableError,
    )
    expect(h.calls()).toBe(0)
  }
})

test('a seleção não pode substituir a conta ou o perfil, e ausência do Auth comercial recusa', async () => {
  for (const part of ['account', 'profile'] as const) {
    const h = setup()
    h.mismatchSelection(part)
    await expect(h.service.allocate(h.actor, h.familyId, h.command)).rejects.toBeInstanceOf(
      ParentAuthorityUnavailableError,
    )
    expect(h.calls()).toBe(0)
  }
  const h = setup({ commerce: false })
  await expect(
    h.service.list(h.actor, h.familyId, { profileId: h.profileId }),
  ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
  expect(h.calls()).toBe(0)
})
