import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CurrentLearningActorRequirements } from '@sistemazero/core/learning-identity/current-actor'
import { FreeToolAccessService } from '../../src/application/creations/free-tool-access.service'
import { FreeToolAccessUnavailableError } from '../../src/domain/creations/authorized-free-tool-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import type { FreeToolAccessFacts } from '../../src/domain/ports/free-tool-access-reader.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

const base = Date.parse('2027-04-01T12:00:00.000Z'),
  clock = () => new Date(base)
const facts: FreeToolAccessFacts = {
  mode: 'editor',
  licenseOwned: true,
  journeyAllowed: true,
  dailyLimitReached: false,
  nextChangeAt: null,
  observationHash: 'a'.repeat(64),
}
function setup(
  options: {
    kind?: 'adult_account' | 'learner_profile'
    role?: 'admin' | 'customer'
    license?: boolean
    journey?: boolean
    time?: () => Date
  } = {},
) {
  const time = options.time ?? clock,
    source = freeToolActorFixture({ clock: time, kind: options.kind, role: options.role })
  let reads = 0,
    subjects = 0,
    shadow = 0
  const requirements: (CurrentLearningActorRequirements | undefined)[] = []
  const service = new FreeToolAccessService({
    actors: {
      resolve: async (_actor, _signal, required) => {
        requirements.push(required)
        return source
      },
    },
    clock: time,
    reader: {
      read: async () => {
        reads++
        return {
          ...facts,
          licenseOwned: options.license ?? true,
          journeyAllowed: options.journey ?? true,
        }
      },
    },
    subjects: {
      assertSubject: async () => {
        subjects++
      },
    },
    shadow: {
      observeTools: () => {
        shadow++
      },
    },
  })
  const request = (
    operation = 'reserve',
    audience = source.kind === 'adult_account' ? 'adult' : 'kids',
  ) => ({
    purpose: 'free_tool_access_v1',
    actor: source.actor,
    selection: {
      resource: { kind: 'free_tool', tool: 'pinta' },
      operation,
      catalogAudience: audience,
    },
  })
  return { service, source, request, requirements, calls: () => ({ reads, subjects, shadow }) }
}

test('quatro ferramentas usam uma única autoridade atual, sem transformar a consulta em capacidade', async () => {
  const f = setup({ kind: 'adult_account', license: false })
  const views = await f.service.inspectTools(f.source.actor, 'adult')
  expect(views.map((view) => view.tool)).toEqual(['studio', 'pinta', 'molda', 'pensa'])
  expect(views.every((view) => view.mode === 'editor' && view.blockedBy === 'license')).toBe(true)
  expect(f.requirements).toEqual([{ includeFamilyMembership: true }])
  expect(f.calls()).toEqual({ reads: 4, subjects: 0, shadow: 0 })
  expect(views.some((view) => 'readReceipt' in view || 'identity' in view)).toBe(false)
})

test('um leitor lento não renova a janela da consulta das quatro ferramentas', async () => {
  let now = base,
    authorityReads = 0
  const source = freeToolActorFixture({ clock: () => new Date(now), kind: 'adult_account' })
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const service = new FreeToolAccessService({
    actors: {
      resolve: async () => {
        authorityReads++
        return source
      },
    },
    clock: () => new Date(now),
    reader: {
      read: async (_source, selection) => {
        if (selection.resource.tool === 'pensa') {
          entered.resolve()
          await release.promise
        }
        return facts
      },
    },
    subjects: {
      assertSubject: async () => {
        throw new Error('Não é leitura de biblioteca.')
      },
    },
    shadow: { observeTools: () => {} },
  })
  const result = service.inspectTools(source.actor, 'adult')
  await entered.promise
  now += 2000
  release.resolve()
  expect(await failure(result)).toMatchObject({ code: 'CURRENT_LEARNING_ACTOR_UNAVAILABLE' })
  expect(authorityReads).toBe(1)
})

test('licença que venceu durante outro leitor invalida o lote inteiro', async () => {
  let now = base
  const source = freeToolActorFixture({ clock: () => new Date(now), kind: 'adult_account' })
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const service = new FreeToolAccessService({
    actors: { resolve: async () => source },
    clock: () => new Date(now),
    reader: {
      read: async (_source, selection) => {
        if (selection.resource.tool === 'pensa') {
          entered.resolve()
          await release.promise
        }
        return {
          ...facts,
          nextChangeAt:
            selection.resource.tool === 'studio' ? new Date(base + 100).toISOString() : null,
        }
      },
    },
    subjects: { assertSubject: async () => {} },
    shadow: { observeTools: () => {} },
  })
  const result = service.inspectTools(source.actor, 'adult')
  await entered.promise
  now += 100
  release.resolve()
  expect(await failure(result)).toBeInstanceOf(FreeToolAccessUnavailableError)
})

async function failure(work: Promise<unknown>) {
  try {
    await work
  } catch (error) {
    return error
  }
  return null
}

test('contexto preserva P/A/B/C e não pode ser reconstruído pelo View', async () => {
  const f = setup(),
    result = await f.service.authorize(f.request())
  expect(result.identity).toEqual(f.source.identity)
  expect(f.requirements).toEqual([undefined])
  expect(result.creationContext('reserve').financialOrigin).toEqual(f.source.financialOrigin)
  expect(JSON.stringify(result)).toBe('{}')
  expect(f.calls()).toEqual({ reads: 1, subjects: 0, shadow: 1 })
})
test('reserva adulta pede o vínculo financeiro na própria captura; recuperação dispensa esse fato', async () => {
  const f = setup({ kind: 'adult_account' })
  await f.service.authorize(f.request())
  await f.service.authorize(f.request('export_own'))
  expect(f.requirements).toEqual([{ includeFamilyMembership: true }, undefined])
})

test('recuperação própria não depende do reader comercial e não vira reserva', async () => {
  const f = setup({ license: false }),
    result = await f.service.authorize(f.request('export_own'))
  expect(result.view).toMatchObject({ mode: 'own_library', canReserve: null, blockedBy: null })
  expect(f.calls()).toEqual({ reads: 0, subjects: 1, shadow: 0 })
  expect(f.requirements).toEqual([undefined])
  expect(() => result.creationContext('reserve')).toThrow(AccessDeniedError)
  expect(result.creationContext('export_own').identity).toEqual(f.source.identity)
})

test('confirm_accepted qualifica identidade atual sem compra/Jornada e não vira reserva', async () => {
  const f = setup({ license: false }),
    result = await f.service.authorize(f.request('confirm_accepted'))
  expect(result.view).toMatchObject({ mode: 'own_library', canReserve: null })
  expect(f.calls()).toEqual({ reads: 0, subjects: 1, shadow: 0 })
  expect(f.requirements).toEqual([undefined])
  expect(result.creationContext('confirm_accepted').identity).toEqual(f.source.identity)
  expect(() => result.creationContext('reserve')).toThrow(AccessDeniedError)
  expect(() => result.creationContext('remove_own')).toThrow(AccessDeniedError)
})
test('ausência conhecida aparece no inspect e impede reserva; sombra não muda licença', async () => {
  const f = setup({ license: false })
  expect((await f.service.inspect(f.request('inspect'))).view).toMatchObject({
    canReserve: false,
    blockedBy: 'license',
  })
  expect(await failure(f.service.authorize(f.request()))).toBeInstanceOf(AccessDeniedError)
})
test('equipe conserva namespace e passa pela mesma leitura de política do editor', async () => {
  const admin = setup({ kind: 'adult_account', role: 'admin', license: true }),
    result = await admin.service.authorize(admin.request('reserve', 'kids'))
  expect(result.identity.kind).toBe('adult_account')
  expect(result.view.canReserve).toBe(true)
  expect(admin.calls()).toEqual({ reads: 1, subjects: 0, shadow: 0 })
  const blocked = setup({ kind: 'adult_account', role: 'admin', license: true, journey: false })
  expect(await failure(blocked.service.authorize(blocked.request()))).toBeInstanceOf(
    AccessDeniedError,
  )
  const customer = setup({ kind: 'adult_account', role: 'customer', license: false })
  expect(await failure(customer.service.authorize(customer.request()))).toBeInstanceOf(
    AccessDeniedError,
  )
  expect(
    await failure(customer.service.authorize(customer.request('reserve', 'kids'))),
  ).toBeInstanceOf(AccessDeniedError)
})
test('fonte de outro ator falha e validação do pedido antecede fontes', async () => {
  const f = setup(),
    request = f.request()
  expect(
    await failure(
      f.service.authorize({
        ...request,
        actor: {
          kind: 'adult_account',
          accountId: randomUUID(),
          sessionId: randomUUID(),
          sessionExpiresAt: new Date(base + 60000).toISOString(),
        },
      }),
    ),
  ).toBeInstanceOf(FreeToolAccessUnavailableError)
  expect(await failure(f.service.authorize({ ...request, privileged: true }))).toBeInstanceOf(Error)
  expect(f.calls().reads).toBe(0)
})
test('prazo comprado reduz a janela original e latch não revive após recuo', async () => {
  let now = base
  const time = () => new Date(now),
    source = freeToolActorFixture({ clock: time }),
    service = new FreeToolAccessService({
      actors: { resolve: async () => source },
      clock: time,
      reader: {
        read: async () => ({ ...facts, nextChangeAt: new Date(base + 100).toISOString() }),
      },
      subjects: { assertSubject: async () => {} },
      shadow: { observeTools: () => {} },
    }),
    result = await service.authorize({
      purpose: 'free_tool_access_v1',
      actor: source.actor,
      selection: {
        resource: { kind: 'free_tool', tool: 'pinta' },
        operation: 'reserve',
        catalogAudience: 'kids',
      },
    })
  expect(result.privateReadReceipt().validUntil).toBe(new Date(base + 100).toISOString())
  now = base + 100
  expect(() => result.assertCurrent()).toThrow(FreeToolAccessUnavailableError)
  now = base + 10
  expect(() => result.assertCurrent()).toThrow(FreeToolAccessUnavailableError)
})
