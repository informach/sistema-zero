import { expect, test } from 'bun:test'
import { HubAccessCheckRequestSchema } from '@sistemazero/core/hub-access'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { createHubAccessHttpGateway } from '../../../hub/src/infrastructure/gateways/hub-access-http.gateway'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { HubAccessCheckService } from '../../src/application/access-check/hub-access-check.service'
import { KidsPeerAccessService } from '../../src/application/profiles/kids-peer-access.service'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { InMemoryEntitlementRepository } from '../fakes/in-memory'

function fixture() {
  let at = Date.parse('2026-12-10T02:59:59.900Z')
  const clock = () => new Date(at)
  const frame = freeToolActorFixture({ clock, payer: null })
  const ages = {
    read: async (ids: readonly string[]) => ({
      today: '2026-12-09',
      bands: ids.map((profileId) => ({ profileId, band: 'visionario' as const })),
    }),
  }
  return {
    frame,
    clock,
    ages,
    advance: () => {
      at += 200
    },
  }
}
function hub(f: ReturnType<typeof fixture>, slow = false) {
  return new HubAccessCheckService({
    actors: { resolve: async () => f.frame },
    ages: f.ages,
    reader: {
      read: async (_window, run) => {
        if (slow) f.advance()
        return run({
          access: new AccessCheckService(new InMemoryEntitlementRepository(), f.clock),
          controls: { forChild: async () => DEFAULT_PARENT_CONTROLS },
        })
      },
    },
  })
}
const request = (f: ReturnType<typeof fixture>) => ({
  purpose: 'hub_access_check_v1',
  actor: f.frame.actor,
  courseRefs: [],
  communityRefs: [],
})
test('Hub não emite faixa da véspera se a leitura comercial atravessa meia-noiteSP', async () => {
  const f = fixture()
  await expect(hub(f, true).execute(request(f))).rejects.toThrow()
})
test('lease já emitido ao Hub termina na virada civil e não autoriza consulta ou publicação posterior', async () => {
  const f = fixture(),
    service = hub(f)
  const gateway = createHubAccessHttpGateway({
    baseUrl: 'http://members',
    internalToken: 'test-only',
    clock: f.clock,
    fetchImpl: async (_url, init) =>
      Response.json(
        await service.execute(HubAccessCheckRequestSchema.parse(JSON.parse(String(init.body)))),
      ),
  })
  const lease = await gateway.checkAccessForActor(f.frame.actor, [], [])
  expect(lease.scope.validUntil).toBe('2026-12-10T03:00:00.000Z')
  lease.assertCurrent()
  f.advance()
  expect(() => lease.assertCurrent()).toThrow()
})
test('dados de perfil público lidos após a virada não são devolvidos com autorização de menores da véspera', async () => {
  const f = fixture()
  const service = new KidsPeerAccessService({
    actors: { resolve: async () => f.frame },
    ages: f.ages,
    identities: {
      getProfileIdentities: async (ids) =>
        new Map(ids.map((id) => [id, { firstName: 'Colega', public: true }])),
    },
  })
  await expect(
    service.read(f.frame.actor, ['22222222-2222-4222-8222-222222222222'], async (ids) => {
      expect(ids.length).toBe(1)
      f.advance()
      return 'dados de menor'
    }),
  ).rejects.toThrow()
})

test('a virada entre validação do dia e estreitamento não renova a faixa da véspera', async () => {
  const f = fixture()
  let ageReturned = false,
    postAgeReads = 0
  const context = {
    ...f.frame,
    assertCurrent: () => {
      const at = f.frame.assertCurrent()
      if (ageReturned && ++postAgeReads === 2) f.advance()
      return at
    },
  }
  const service = new HubAccessCheckService({
    actors: { resolve: async () => context },
    ages: {
      read: async (ids) => {
        const result = await f.ages.read(ids)
        ageReturned = true
        return result
      },
    },
    reader: {
      read: async (_window, run) =>
        run({
          access: new AccessCheckService(new InMemoryEntitlementRepository(), f.clock),
          controls: { forChild: async () => DEFAULT_PARENT_CONTROLS },
        }),
    },
  })
  await expect(service.execute(request(f))).rejects.toThrow()
})
