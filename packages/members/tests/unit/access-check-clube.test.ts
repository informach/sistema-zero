import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HubAccessCheckRequestSchema } from '@sistemazero/core/hub-access'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { HubAccessCheckService } from '../../src/application/access-check/hub-access-check.service'
import { ParentControlsService } from '../../src/application/parent-controls/parent-controls.service'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import type { EntitlementRepository } from '../../src/domain/ports/entitlement-repository.port'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { InMemoryEntitlementRepository } from '../fakes/in-memory'
import { InMemoryParentControlsRepository } from '../fakes/parent-controls-in-memory'
import { grantAllKidsCourses, grantCommunity } from '../helpers'

// Lote 17 (regra adotada 71): a chave dos pais do Clube no access-check, direto no serviço. A rota
// (com o DTO) está em `tests/integration/access-check.test.ts`. Revisão do C4: a chave só é lida
// quando a ref do Clube é pedida (Kids ou adulto) ou quando quem chama pede a chave de propósito (a
// consulta do hub por espaço); a posse simples de um perfil (o Estúdio livre, as ferramentas) não
// depende dela.

const clock = () => new Date('2026-11-29T12:00:00Z')
const CLUBE = 'clube-dos-criadores'
const CLUBE_ADULTO = 'adult-clube-dos-criadores'

/** Conta sem matrícula: o que importa aqui é só a chave dos pais. */
const noEntitlements = {
  listActiveByUser: async () => [],
} as unknown as EntitlementRepository

function build() {
  const repo = new InMemoryParentControlsRepository()
  const service = new AccessCheckService(
    noEntitlements,
    clock,
    new ParentControlsService(repo, clock),
  )
  return { repo, service }
}

/** As chaves dos pais que contam as leituras e podem cair. */
function countingControls() {
  const state = { reads: 0, fail: false }
  return {
    state,
    controls: {
      async forChild() {
        state.reads += 1
        if (state.fail) throw new Error('chaves fora do ar')
        return DEFAULT_PARENT_CONTROLS
      },
    },
  }
}

describe('AccessCheckService.execute com profileId (lote 17)', () => {
  test('sem linha guardada, a chave vale ligada', async () => {
    const { service } = build()
    const result = await service.execute(randomUUID(), [CLUBE], randomUUID())
    expect(result.clube).toBe(true)
  })

  test('a chave desligada do perfil volta false; a de outro perfil não interfere', async () => {
    const { repo, service } = build()
    const accountId = randomUUID()
    const off = randomUUID()
    const sibling = randomUUID()
    await repo.save(off, { clube: false }, accountId, clock())
    expect((await service.execute(accountId, [CLUBE], off)).clube).toBe(false)
    expect((await service.execute(accountId, [CLUBE], sibling)).clube).toBe(true)
    // A ref do Clube adulto também pede a chave.
    expect((await service.execute(accountId, [CLUBE_ADULTO], off)).clube).toBe(false)
  })

  test('sem profileId, a resposta não tem o campo', async () => {
    const { service } = build()
    const result = await service.execute(randomUUID(), [CLUBE])
    expect('clube' in result).toBe(false)
    expect(Object.keys(result).sort()).toEqual(
      ['communities', 'familyTier', 'fullPlan', 'grants', 'hasMaster', 'hasMasterKids'].sort(),
    )
  })

  test('falha ao ler as chaves sobe, nunca vira ligada', async () => {
    const { repo, service } = build()
    repo.failReads = true
    await expect(service.execute(randomUUID(), [CLUBE], randomUUID())).rejects.toThrow()
  })

  test('sem leitor das chaves, o pedido do Clube com profileId falha (nunca responde ligada)', async () => {
    const service = new AccessCheckService(noEntitlements, clock)
    await expect(service.execute(randomUUID(), [CLUBE], randomUUID())).rejects.toThrow()
    expect('clube' in (await service.execute(randomUUID(), [CLUBE]))).toBe(false)
  })
})

describe('revisão do C4: a chave dos pais só quando o Clube é pedido', () => {
  test('sem a ref do Clube, as chaves dos pais não são lidas e a resposta não tem o campo', async () => {
    const { state, controls } = countingControls()
    const service = new AccessCheckService(noEntitlements, clock, controls)
    const result = await service.execute(randomUUID(), ['estudio-completo'], randomUUID())
    expect(state.reads).toBe(0)
    expect('clube' in result).toBe(false)
    // Com a ref do Clube pedida, a mesma conta lê a chave do perfil.
    expect((await service.execute(randomUUID(), [CLUBE], randomUUID())).clube).toBe(true)
    expect(state.reads).toBe(1)
  })

  test('a falha das chaves dos pais não muda a posse simples do perfil', async () => {
    const entitlements = new InMemoryEntitlementRepository()
    const accountId = randomUUID()
    grantCommunity(entitlements, { userId: accountId, communityKey: 'estudio-completo' })
    const { state, controls } = countingControls()
    state.fail = true
    const service = new AccessCheckService(entitlements, clock, controls)
    const plain = await service.execute(accountId, ['estudio-completo'], randomUUID())
    expect(plain.communities).toEqual(['estudio-completo'])
    expect(state.reads).toBe(0)
    // Quem pede o Clube recebe a falha (fecha), como antes.
    let failed = false
    try {
      await service.execute(accountId, ['estudio-completo', CLUBE], randomUUID())
    } catch {
      failed = true
    }
    expect(failed).toBe(true)
  })

  test('quem pede só a posse (`clube: false`, as missões) não lê a chave nem com a ref do Clube', async () => {
    const entitlements = new InMemoryEntitlementRepository()
    const accountId = randomUUID()
    grantCommunity(entitlements, { userId: accountId, communityKey: CLUBE })
    const { state, controls } = countingControls()
    state.fail = true
    const service = new AccessCheckService(entitlements, clock, controls)
    const owned = await service.execute(accountId, [CLUBE, 'estudio-completo'], randomUUID(), {
      clube: false,
    })
    expect(owned.communities).toEqual([CLUBE])
    expect('clube' in owned).toBe(false)
    expect(state.reads).toBe(0)
    // Sem o leitor das chaves (uso no processo), a posse também responde.
    const inProcess = new AccessCheckService(entitlements, clock)
    expect(
      (await inProcess.execute(accountId, [CLUBE], randomUUID(), { clube: false })).communities,
    ).toEqual([CLUBE])
  })

  test('a consulta do hub por espaço pede a chave de propósito para todo perfil', async () => {
    const { state, controls } = countingControls()
    const at = clock()
    const source = freeToolActorFixture({ clock: () => at })
    const access = new AccessCheckService(noEntitlements, () => at, controls)
    const hub = new HubAccessCheckService({
      actors: { resolve: async () => source },
      reader: { read: async (_window, work) => work({ access, controls }) },
    })
    const request = HubAccessCheckRequestSchema.parse({
      purpose: 'hub_access_check_v1',
      actor: source.actor,
      courseRefs: [],
      communityRefs: [CLUBE],
    })
    const answer = await hub.execute(request)
    expect(answer.state === 'resolved' ? answer.access.clube : null).toBe(true)
    expect(state.reads).toBe(1)
  })
})

test('plano manual da conta abre a comunidade só para o aluno, sem transformar avulsos, bolsas ou escola em plano', async () => {
  const base = grantAllKidsCourses(new InMemoryEntitlementRepository(), {
    userId: randomUUID(),
  }).toSnapshot()
  const { controls } = countingControls()
  const source = freeToolActorFixture({ clock })
  for (const [patch, expected] of [
    [{ offerId: null }, true],
    [{ offerId: null, sourceId: `institution:${randomUUID()}` }, false],
    [{ offerId: null, sourceId: `scholarship:${randomUUID()}` }, false],
    [{ offerId: null, accessType: 'course', courseRef: 'curso-pais' }, false],
    [{ offerId: null, accessType: 'all_courses' }, false],
    [{ offerId: null, expiresAt: clock() }, false],
    [
      {
        snapshot: {
          ...base.snapshot,
          offerSlug: 'comunidade-dos-criadores-mensal',
          offerId: base.offerId as string,
          productId: base.productId,
        },
      },
      true,
    ],
    [
      {
        snapshot: {
          ...base.snapshot,
          sku: 'comunidade-dos-criadores',
          offerSlug: 'comunidade-dos-criadores-mensal',
        },
      },
      false,
    ],
    [{}, false],
  ] as const) {
    const repo = new InMemoryEntitlementRepository()
    repo.seed(
      EntitlementAggregate.restore({
        ...base,
        ...patch,
        userId: source.financialOrigin.accountId as string,
      }),
    )
    const access = new AccessCheckService(repo, clock, controls)
    const hub = new HubAccessCheckService({
      actors: { resolve: async () => source },
      reader: { read: async (_w, work) => work({ access, controls }) },
    })
    const answer = await hub.execute({
      purpose: 'hub_access_check_v1',
      actor: source.actor,
      courseRefs: [],
      communityRefs: [CLUBE],
      communityTargets: [{ spaceId: randomUUID(), readRefs: [CLUBE], publishRefs: [CLUBE] }],
    })
    expect(answer.state === 'resolved' && answer.access.familyCommunity === true).toBe(expected)
  }
})
