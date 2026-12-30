import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import {
  familyGraceAccessEnd,
  PurchasedOfferComponentSchema,
  riderCycleComponent,
} from '@sistemazero/core/family-commerce'
import { and, eq, sql } from 'drizzle-orm'
import type { z } from 'zod'
import { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type { AccessSelection } from '../../src/domain/access-rights/access-facts'
import { purchaseSourceId } from '../../src/domain/commerce/purchase-delivery'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyCommerceCoverageRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-coverage.repository'
import { DrizzleFamilyProfileSourcesReader } from '../../src/infrastructure/persistence/drizzle/family-profile-sources.reader'
import { DrizzlePurchaseFulfillmentRepository } from '../../src/infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import { DrizzlePurchaseSourceReader } from '../../src/infrastructure/persistence/drizzle/purchase-source.reader'
import {
  accessGrantSources,
  accessGrants,
  profileAllocations,
  purchaseSourcePeriods,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

type ComponentInput = z.input<typeof PurchasedOfferComponentSchema>
const fundedAt = '2026-12-01T12:05:00.000Z'
const agreement = randomUUID()

function component(patch: Partial<ComponentInput>) {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Família completa mensal',
    grossCents: 9700,
    discountCents: 0,
    netCents: 9700,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 3,
      termsVersion: 'termos-familia-v2',
      termsSha256: 'c'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: '2026-12-01T12:01:00.000Z',
    },
    delivery: {
      kind: 'resource_access',
      resources: [
        { kind: 'journey', audience: 'kids' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ],
      actions: ['start', 'continue', 'execute', 'read'],
      profileCapacity: 2,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: { kind: 'billing_cycle', intervalMonths: 1 },
    occurrencePriceAllocations: [],
    billingAgreementRef: agreement,
    autoRenew: true,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
    ...patch,
  })
}

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  )
}

async function failureCauses(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => {
      const messages: string[] = []
      let cause = error
      while (cause instanceof Error) {
        messages.push(cause.message)
        cause = cause.cause
      }
      return messages.join('\n')
    },
  )
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-05: entrega de componentes no PostgreSQL real',
  () => {
    let database: { connection: DbConnection; close(): Promise<void> }
    let service: FulfillPurchasedComponentsService
    const clock = () => new Date('2026-12-01T12:06:00.000Z')

    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      service = new FulfillPurchasedComponentsService({
        purchases: new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        clock,
      })
    }, 120_000)
    afterAll(async () => {
      if (database) await database.close()
    }, 30_000)

    function command(
      item: ReturnType<typeof component>,
      patch: Partial<ComponentFulfillmentCommand> = {},
    ): ComponentFulfillmentCommand {
      return {
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: item.id,
        generation: 1,
        snapshotSha256: 'd'.repeat(64),
        component: item,
        parentComponent: null,
        beneficiary: { kind: 'family', familyId: randomUUID() },
        fundedAt,
        period: { startsAt: fundedAt, endsAt: '2027-01-01T12:05:00.000Z' },
        ...patch,
      }
    }

    async function grantsOf(orderId: string, componentId: string) {
      return database.connection.db
        .select()
        .from(accessGrants)
        .where(
          and(
            eq(accessGrants.sourceKind, 'purchase'),
            eq(accessGrants.sourceId, purchaseSourceId(orderId, componentId)),
          ),
        )
    }

    test.each([
      600, 2001,
    ])('seleção atualiza o instante depois da trava (%ims): prazo vencido não aloca', async (advanceMs) => {
      const item = component({}),
        first = command(item),
        accountId = randomUUID(),
        profileId = randomUUID()
      if (first.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      const familyId = first.beneficiary.familyId
      const endsAt = new Date(clock().getTime() + 500).toISOString()
      // O acesso por ciclo vai até o fim pago + carência: o relógio da seleção parte de 500 ms
      // antes do fim do acesso, e o avanço sob a trava passa dele.
      let at = new Date(Date.parse(familyGraceAccessEnd(endsAt)) - 500)
      await service.fulfill({ ...first, period: { startsAt: fundedAt, endsAt } })
      const purchases = new DrizzlePurchaseFulfillmentRepository(database.connection.db)
      const authorized = new FulfillPurchasedComponentsService({
        purchases,
        clock: () => at,
        authority: {
          checkoutScope: async () => {
            throw new Error('Não usado nesta prova de seleção.')
          },
          async selectionScope(account, family, ids) {
            const checkedAt = at.toISOString()
            return {
              op: 'selection_scope',
              accountId: account,
              familyId: family,
              profileIds: ids,
              allowed: true,
              checkedAt,
              validUntil: new Date(at.getTime() + 2000).toISOString(),
            }
          },
        },
      })
      const held = Promise.withResolvers<number>(),
        release = Promise.withResolvers<void>()
      const blocker = database.connection.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`access-source:purchase:${purchaseSourceId(first.orderId, first.componentId)}`}, 0))`,
        )
        const [row] = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)
        if (!row) throw new Error('PID da barreira ausente.')
        held.resolve(row.pid)
        await release.promise
      })
      const pid = await held.promise
      const pending = failure(
        authorized.selectProfilesAuthorized({
          accountId,
          command: {
            operationId: randomUUID(),
            orderId: first.orderId,
            componentId: first.componentId,
            beneficiary: { kind: 'family', familyId },
            profileIds: [profileId],
          },
        }),
      )
      try {
        const deadline = performance.now() + 3000
        let blocked = false
        while (!blocked && performance.now() < deadline) {
          const [row] = await database.connection.sql<
            { blocked: boolean }[]
          >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${pid}=any(pg_blocking_pids(pid))) as blocked`
          blocked = row?.blocked === true
          if (!blocked) await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        at = new Date(at.getTime() + advanceMs)
      } finally {
        release.resolve()
        await blocker
      }
      const error = await pending
      expect(error).not.toBeNull()
      if (advanceMs >= 2000) expect(error).toContain('autorização')
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, purchaseSourceId(first.orderId, first.componentId)))
      expect(allocations).toHaveLength(0)
    })

    test('entrega repetida: uma licença, termos e vigência do snapshot preservados', async () => {
      const plan = component({})
      const first = command(plan)
      const receipt = await service.fulfill(first)
      expect(await service.fulfill(first)).toEqual(receipt)
      expect(receipt).toMatchObject({ status: 'completed', source: { version: 1 } })
      const grants = await grantsOf(first.orderId, plan.id)
      expect(grants).toHaveLength(2)
      expect(grants.every((grant) => grant.status === 'active')).toBe(true)
      // Ciclo pago até 01/01; o acesso segue a carência de 7 dias da proposta Família.
      expect(grants.map((grant) => grant.endsAt?.toISOString())).toEqual([
        '2027-01-08T12:05:00.000Z',
        '2027-01-08T12:05:00.000Z',
      ])
      // O mesmo operationId com outro período não vira segunda licença: conflita.
      expect(
        await failure(
          service.fulfill({
            ...first,
            period: { startsAt: fundedAt, endsAt: '2027-02-01T12:05:00.000Z' },
          }),
        ),
      ).toBe('Esta operação já foi usada com outro comando.')
    }, 30_000)

    test('vigência anual divergente é recusada antes de criar fonte ou grant', async () => {
      const item = component({
          duration: { kind: 'calendar_months', months: 12 },
          billingAgreementRef: null,
          autoRenew: false,
        }),
        first = command(item, {
          period: { startsAt: fundedAt, endsAt: '2027-12-01T12:05:00.000Z' },
        })
      for (const endsAt of [null, '2027-01-01T12:05:00.000Z']) {
        expect(
          await failure(service.fulfill({ ...first, period: { startsAt: fundedAt, endsAt } })),
        ).toContain('Vigência divergente')
        expect(await grantsOf(first.orderId, item.id)).toHaveLength(0)
        expect(
          await new DrizzlePurchaseSourceReader(database.connection.db).current(
            purchaseSourceId(first.orderId, item.id),
          ),
        ).toBeNull()
      }
      expect((await service.fulfill(first)).status).toBe('completed')
      expect(
        (await grantsOf(first.orderId, item.id)).every(
          (grant) => grant.endsAt?.toISOString() === first.period.endsAt,
        ),
      ).toBe(true)
    }, 30_000)

    test('nonce de entrega cobre snapshot, termos e aceite, mesmo com os mesmos grants', async () => {
      const first = command(component({}))
      const receipt = await service.fulfill(first)
      for (const changed of [
        { ...first, snapshotSha256: 'e'.repeat(64) },
        {
          ...first,
          component: {
            ...first.component,
            sourceOffer: { ...first.component.sourceOffer, termsVersion: 'outros-termos' },
          },
        },
        {
          ...first,
          component: {
            ...first.component,
            sourceOffer: { ...first.component.sourceOffer, acceptanceRecordRef: randomUUID() },
          },
        },
      ])
        expect(await failure(service.fulfill(changed))).toBe(
          'Esta operação já foi usada com outro comando.',
        )
      expect(await service.fulfill(first)).toEqual(receipt)
      expect(await grantsOf(first.orderId, first.componentId)).toHaveLength(2)
    }, 30_000)

    test('nonce concluído não vira pendência se o mesmo comando for trocado por oficina', async () => {
      const first = command(component({}))
      const receipt = await service.fulfill(first)
      const occurrence = randomUUID()
      const workshop = component({
        id: first.componentId,
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'workshop_occurrence', occurrenceId: occurrence }],
          actions: ['read'],
          profileCapacity: null,
        },
        duration: {
          kind: 'workshop_occurrences',
          offeringId: randomUUID(),
          occurrenceIds: [occurrence],
          preparationStartsAt: '2026-12-10T12:00:00.000Z',
          continuationEndsAt: '2027-01-09T12:00:00.000Z',
          exportEndsAt: '2027-03-10T12:00:00.000Z',
        },
        occurrencePriceAllocations: [
          { occurrenceId: occurrence, netCents: first.component.netCents },
        ],
        billingAgreementRef: null,
        autoRenew: false,
      })
      expect(await failure(service.fulfill({ ...first, component: workshop }))).toBe(
        'Esta operação já foi usada com outro comando.',
      )
      expect(await service.fulfill(first)).toEqual(receipt)
    }, 30_000)

    test('seleção tem nonce do lote inteiro e recibo histórico independente do estado atual', async () => {
      const first = command(component({}))
      await service.fulfill(first)
      const a = randomUUID(),
        b = randomUUID()
      const selection = {
        operationId: randomUUID(),
        orderId: first.orderId,
        componentId: first.componentId,
        beneficiary: first.beneficiary,
        profileIds: [a],
      }
      const receipt = await service.selectProfiles(selection)
      expect(await failure(service.selectProfiles({ ...selection, profileIds: [a, b] }))).toBe(
        'Esta operação já foi usada com outro comando.',
      )
      await service.selectProfiles({ ...selection, operationId: randomUUID(), profileIds: [b] })
      expect(await service.selectProfiles(selection)).toEqual(receipt)
      expect(receipt.allocated).toBe(1)
    }, 30_000)

    test('lote maior que a capacidade não consome a primeira vaga ao falhar', async () => {
      const item = component({
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'journey', audience: 'kids' }],
          actions: ['read'],
          profileCapacity: 1,
        },
      })
      const first = command(item)
      await service.fulfill(first)
      const selection = {
        operationId: randomUUID(),
        orderId: first.orderId,
        componentId: first.componentId,
        beneficiary: first.beneficiary,
        profileIds: [randomUUID(), randomUUID()],
      }
      expect(await failure(service.selectProfiles(selection))).toBe(
        'Todas as vagas desta fonte estão alocadas.',
      )
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, purchaseSourceId(first.orderId, item.id)))
      expect(allocations).toHaveLength(0)
    }, 30_000)

    test('falha na última alocação da compra reverte fonte, grants e primeira alocação', async () => {
      const plan = component({})
      const [a, b] = [randomUUID(), randomUUID()].sort()
      if (!a || !b) throw new Error('Fixture sem dois perfis ordenados.')
      const extra = component({
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'purchase_component', componentId: plan.id },
          additionalProfiles: 2,
          allocation: { kind: 'selected_profiles', profileIds: [a, b] },
        },
      })
      const first = command(extra, { parentComponent: plan })
      // Trigger de falha real no banco descartável: nenhum método de produção é substituído.
      await database.connection.sql.unsafe(
        `create function members.fail_commerce_allocation() returns trigger language plpgsql as $$ begin if NEW.profile_id = '${b}'::uuid then raise exception 'falha da última alocação'; end if; return NEW; end $$`,
      )
      await database.connection.sql.unsafe(
        'create trigger fail_commerce_allocation before insert on members.profile_allocations for each row execute function members.fail_commerce_allocation()',
      )
      try {
        expect(await failureCauses(service.fulfill(first))).toContain('falha da última alocação')
        expect(
          await new DrizzlePurchaseSourceReader(database.connection.db).current(
            purchaseSourceId(first.orderId, extra.id),
          ),
        ).toBeNull()
        expect(await grantsOf(first.orderId, extra.id)).toHaveLength(0)
        expect(
          await database.connection.db
            .select()
            .from(profileAllocations)
            .where(eq(profileAllocations.sourceId, purchaseSourceId(first.orderId, extra.id))),
        ).toHaveLength(0)
      } finally {
        await database.connection.sql.unsafe(
          'drop trigger fail_commerce_allocation on members.profile_allocations',
        )
        await database.connection.sql.unsafe('drop function members.fail_commerce_allocation()')
      }
      expect((await service.fulfill(first)).status).toBe('completed')
    }, 30_000)

    test('renovação antecipada mantém dezembro e janeiro; lacuna sem pagamento não é preenchida', async () => {
      const first = command(component({}))
      await service.fulfill(first)
      const profileId = randomUUID()
      await service.selectProfiles({
        operationId: randomUUID(),
        orderId: first.orderId,
        componentId: first.componentId,
        beneficiary: first.beneficiary,
        profileIds: [profileId],
      })
      const selection: AccessSelection = {
        profileId,
        resource: { kind: 'journey', audience: 'kids' },
        action: 'read',
      }
      const rights = new DrizzleAccessRightsRepository(database.connection.db)
      const covered = async (at: string) =>
        licenseCoverage(selection, await rights.evidence(selection), new Date(at)).state ===
        'covered'
      await service.fulfill({
        ...first,
        operationId: randomUUID(),
        generation: 2,
        period: { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
      })
      for (const at of [
        '2026-12-15T12:00:00.000Z',
        '2027-01-01T12:04:59.999Z',
        '2027-01-01T12:05:00.000Z',
        '2027-02-01T12:04:59.999Z',
        // Carência da proposta Família: 7 dias depois do fim pago.
        '2027-02-08T12:04:59.999Z',
      ])
        expect(await covered(at)).toBe(true)
      expect(await covered('2027-02-08T12:05:00.000Z')).toBe(false)
      await service.fulfill({
        ...first,
        operationId: randomUUID(),
        generation: 3,
        period: { startsAt: '2027-03-01T12:05:00.000Z', endsAt: '2027-04-01T12:05:00.000Z' },
      })
      expect(await covered('2027-02-15T12:00:00.000Z')).toBe(false)
      expect(await covered('2027-03-15T12:00:00.000Z')).toBe(true)
      expect(await covered('2026-12-15T12:00:00.000Z')).toBe(true)
    }, 30_000)

    test('lista pode repetir perfil ativo e o perfil liberado volta com outra alocação histórica', async () => {
      const first = command(component({}))
      await service.fulfill(first)
      const a = randomUUID(),
        b = randomUUID()
      const selection = {
        operationId: randomUUID(),
        orderId: first.orderId,
        componentId: first.componentId,
        beneficiary: first.beneficiary,
        profileIds: [a],
      }
      const receipt = await service.selectProfiles(selection)
      const oldAllocation = receipt.allocationIds[0]
      if (!oldAllocation) throw new Error('Fixture sem alocação.')
      const both = await service.selectProfiles({
        ...selection,
        operationId: randomUUID(),
        profileIds: [a, b],
      })
      expect(both.allocated).toBe(2)
      expect(both.allocationIds).toContain(oldAllocation)
      await new DrizzleAccessRightsRepository(database.connection.db).release(
        {
          operationId: randomUUID(),
          allocationId: oldAllocation,
          expectedVersion: 1,
        },
        new Date('2026-12-01T12:06:00.001Z'),
      )
      const later = new FulfillPurchasedComponentsService({
        purchases: new DrizzlePurchaseFulfillmentRepository(database.connection.db),
        clock: () => new Date('2026-12-01T12:06:00.002Z'),
      })
      const returned = await later.selectProfiles({ ...selection, operationId: randomUUID() })
      expect(returned.allocated).toBe(2)
      expect(returned.allocationIds).not.toContain(oldAllocation)
      expect(await service.selectProfiles(selection)).toEqual(receipt)
      const [history] = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, oldAllocation))
      expect(history?.state).toBe('ended')
    }, 30_000)

    test('mesmo nonce concorrente retorna o mesmo recibo e concorrência não excede capacidade', async () => {
      const first = command(
        component({
          delivery: {
            kind: 'resource_access',
            resources: [{ kind: 'journey', audience: 'kids' }],
            actions: ['read'],
            profileCapacity: 1,
          },
        }),
      )
      const receipts = await Promise.all([service.fulfill(first), service.fulfill(first)])
      expect(receipts[0]).toEqual(receipts[1])
      const selection = {
        operationId: randomUUID(),
        orderId: first.orderId,
        componentId: first.componentId,
        beneficiary: first.beneficiary,
        profileIds: [randomUUID()],
      }
      const same = await Promise.all([
        service.selectProfiles(selection),
        service.selectProfiles(selection),
      ])
      expect(same[0]).toEqual(same[1])
      // Outra fonte, uma vaga e duas operações distintas: uma vence, a outra não escreve.
      const other = command(component({ delivery: first.component.delivery }))
      await service.fulfill(other)
      const races = await Promise.allSettled(
        [randomUUID(), randomUUID()].map((profileId) =>
          service.selectProfiles({
            ...selection,
            operationId: randomUUID(),
            orderId: other.orderId,
            componentId: other.componentId,
            beneficiary: other.beneficiary,
            profileIds: [profileId],
          }),
        ),
      )
      expect(races.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
      expect(races.filter((result) => result.status === 'rejected')).toHaveLength(1)
      expect(
        (
          await new DrizzlePurchaseSourceReader(database.connection.db).current(
            purchaseSourceId(other.orderId, other.componentId),
          )
        )?.activeAllocations,
      ).toBe(1)
    }, 30_000)

    test('falha ao persistir recibo final reverte toda a entrega e retry conclui uma única vez', async () => {
      const first = command(component({}))
      await database.connection.sql.unsafe(
        `create function members.fail_commerce_receipt() returns trigger language plpgsql as $$ begin if NEW.id = '${first.operationId}'::uuid then raise exception 'falha do recibo final'; end if; return NEW; end $$`,
      )
      await database.connection.sql.unsafe(
        'create trigger fail_commerce_receipt before insert on members.access_rights_operations for each row execute function members.fail_commerce_receipt()',
      )
      try {
        expect(await failureCauses(service.fulfill(first))).toContain('falha do recibo final')
        expect(await grantsOf(first.orderId, first.componentId)).toHaveLength(0)
        expect(
          await new DrizzlePurchaseSourceReader(database.connection.db).current(
            purchaseSourceId(first.orderId, first.componentId),
          ),
        ).toBeNull()
      } finally {
        await database.connection.sql.unsafe(
          'drop trigger fail_commerce_receipt on members.access_rights_operations',
        )
        await database.connection.sql.unsafe('drop function members.fail_commerce_receipt()')
      }
      const receipt = await service.fulfill(first)
      expect(await service.fulfill(first)).toEqual(receipt)
      expect(await grantsOf(first.orderId, first.componentId)).toHaveLength(2)
    }, 30_000)

    test('revogação de segurança continua terminal e retry antigo só devolve o recibo histórico', async () => {
      const first = command(component({}))
      const receipt = await service.fulfill(first)
      const sourceId = purchaseSourceId(first.orderId, first.componentId)
      await new DrizzleAccessRightsRepository(database.connection.db).applySource(
        {
          operationId: randomUUID(),
          expectedVersion: 1,
          source: { kind: 'purchase', id: sourceId, version: 2 },
          beneficiary: first.beneficiary,
          profileCapacity: 2,
          state: 'revoked',
          endCause: 'security_revoked',
          grants: [],
        },
        clock(),
      )
      expect(await service.fulfill(first)).toEqual(receipt)
      expect(
        await failure(
          service.fulfill({
            ...first,
            operationId: randomUUID(),
            generation: 3,
            period: { startsAt: '2027-02-01T12:05:00.000Z', endsAt: '2027-03-01T12:05:00.000Z' },
          }),
        ),
      ).toBe('A revisão não pode transferir a fonte ou reabrir uma fonte revogada.')
      expect(
        (await grantsOf(first.orderId, first.componentId)).filter(
          (grant) => grant.status === 'active',
        ),
      ).toHaveLength(0)
      expect(
        (await new DrizzlePurchaseSourceReader(database.connection.db).current(sourceId))?.state,
      ).toBe('revoked')
    }, 30_000)

    test('renovação verificada é a geração seguinte; fora de ordem conflita e é retomada', async () => {
      const plan = component({})
      const first = command(plan)
      await service.fulfill(first)
      const third = {
        ...first,
        operationId: randomUUID(),
        generation: 3,
        period: { startsAt: '2027-02-01T12:05:00.000Z', endsAt: '2027-03-01T12:05:00.000Z' },
      }
      expect(await failure(service.fulfill(third))).toBe(
        'A fonte foi alterada; atualize a revisão antes de tentar novamente.',
      )
      const second = {
        ...first,
        operationId: randomUUID(),
        generation: 2,
        period: { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
      }
      expect((await service.fulfill(second)).status).toBe('completed')
      expect((await service.fulfill(third)).status).toBe('completed')
      const active = (await grantsOf(first.orderId, plan.id)).filter(
        (grant) => grant.status === 'active',
      )
      expect(active.map((grant) => grant.endsAt?.toISOString())).toEqual([
        '2027-03-08T12:05:00.000Z',
        '2027-03-08T12:05:00.000Z',
      ])
    }, 30_000)

    test('oficina fica aguardando a P1-16, sem licença', async () => {
      const occurrence = randomUUID()
      const workshop = component({
        description: 'Oficina oficial online',
        grossCents: 8990,
        netCents: 8990,
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'workshop_occurrence', occurrenceId: occurrence }],
          actions: ['start', 'read'],
          profileCapacity: null,
        },
        duration: {
          kind: 'workshop_occurrences',
          offeringId: randomUUID(),
          occurrenceIds: [occurrence],
          preparationStartsAt: '2026-12-10T12:00:00.000Z',
          continuationEndsAt: '2027-01-09T12:00:00.000Z',
          exportEndsAt: '2027-03-10T12:00:00.000Z',
        },
        occurrencePriceAllocations: [{ occurrenceId: occurrence, netCents: 8990 }],
        billingAgreementRef: null,
        autoRenew: false,
      })
      const pending = command(workshop, {
        beneficiary: { kind: 'profile', profileId: randomUUID() },
      })
      expect(await service.fulfill(pending)).toMatchObject({
        status: 'awaiting_dependency',
        dependency: 'P1-16',
      })
      expect(await grantsOf(pending.orderId, workshop.id)).toHaveLength(0)
    }, 30_000)

    test('escolha tardia: perfis até a capacidade; terceiro negado; outra família recusada', async () => {
      const plan = component({})
      const delivered = command(plan)
      await service.fulfill(delivered)
      const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()]
      const select = (profileIds: string[], beneficiary = delivered.beneficiary) =>
        service.selectProfiles({
          operationId: randomUUID(),
          orderId: delivered.orderId,
          componentId: plan.id,
          beneficiary,
          profileIds,
        })
      expect(await failure(select([a], { kind: 'family', familyId: randomUUID() }))).toBe(
        'A compra ainda não está entregue para esta família.',
      )
      const receipt = await select([a, b])
      expect(receipt).toMatchObject({ capacity: 2, allocated: 2 })
      expect(await failure(select([c]))).toBe('Todas as vagas desta fonte estão alocadas.')
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, purchaseSourceId(delivered.orderId, plan.id)))
      expect(allocations.filter((row) => row.state === 'active')).toHaveLength(2)
    }, 30_000)

    test('perfil extra: fonte própria com os recursos do plano principal e perfil escolhido', async () => {
      const plan = component({})
      const profile = randomUUID()
      const extra = component({
        description: 'Perfil extra',
        grossCents: 3990,
        netCents: 3990,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'purchase_component', componentId: plan.id },
          additionalProfiles: 1,
          allocation: { kind: 'selected_profiles', profileIds: [profile] },
        },
      })
      const delivered = command(extra, { parentComponent: plan })
      const receipt = await service.fulfill(delivered)
      expect(receipt).toMatchObject({ status: 'completed' })
      if (receipt.status === 'completed') expect(receipt.allocationIds).toHaveLength(1)
      const grants = await grantsOf(delivered.orderId, extra.id)
      expect(grants.map((grant) => grant.resource)).toEqual([
        { kind: 'journey', audience: 'kids' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ])
    }, 30_000)

    test('proposta Família: o período da base e das extras fica guardado para a próxima cotação', async () => {
      const plan = component({})
      const extra = component({
        description: 'Criança extra',
        grossCents: 4990,
        netCents: 4990,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'purchase_component', componentId: plan.id },
          additionalProfiles: 2,
          allocation: { kind: 'pending_selection' },
        },
      })
      const base = command(plan)
      if (base.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      const familyId = base.beneficiary.familyId
      const extraCommand = command(extra, {
        orderId: base.orderId,
        parentComponent: plan,
        beneficiary: base.beneficiary,
      })
      // A extra pode ser entregue antes da base: a ligação é pela fonte, sem depender da ordem.
      await service.fulfill(extraCommand)
      await service.fulfill(base)
      // Repetir a entrega devolve o recibo e não grava outro período.
      await service.fulfill(base)
      const baseId = purchaseSourceId(base.orderId, plan.id)
      const rows = await database.connection.db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.operationId, base.operationId))
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        sourceId: baseId,
        pricingMode: 'subscription',
        baseSourceId: null,
        additionalProfiles: null,
      })
      const coverage = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
      const scope = { familyId, familyVersion: 1, legacyAccountIds: [], profileIds: [] }
      const during = await coverage.read(scope, new Date('2026-12-15T12:00:00.000Z'), () => {})
      expect(during.activeFamilyPlan?.base).toEqual({
        licenseId: baseId,
        licenseVersion: 1,
        pricingMode: 'subscription',
        periodStart: fundedAt,
        periodEnd: '2027-01-01T12:05:00.000Z',
        extraProfiles: 2,
        renewed: false,
      })
      // Na carência o plano continua (não abre uma segunda base), mas o período pago acabou: não
      // há base para cotar a criança extra.
      const grace = await coverage.read(scope, new Date('2027-01-02T12:00:00.000Z'), () => {})
      expect(grace.activeFamilyPlan).not.toBeNull()
      expect(grace.activeFamilyPlan?.base ?? null).toBeNull()
      // Depois da carência não há plano vigente.
      const after = await coverage.read(scope, new Date('2027-01-08T12:05:00.000Z'), () => {})
      expect(after.activeFamilyPlan).toBeNull()
    }, 30_000)

    test('catálogo integral registra a base e entrega um extra posterior com o mesmo período', async () => {
      const plan = component({
        grossCents: 29700,
        netCents: 29700,
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'digital_catalog', audience: 'family' }],
          actions: ['read', 'start'],
          profileCapacity: 2,
        },
      })
      const base = command(plan)
      await service.fulfill(base)
      const baseId = purchaseSourceId(base.orderId, plan.id)
      if (base.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      const coverageReader = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
      const scope = {
        familyId: base.beneficiary.familyId,
        familyVersion: 1,
        legacyAccountIds: [],
        profileIds: [],
      }
      const at = new Date('2026-12-15T12:00:00.000Z')
      const beforeExtra = await coverageReader.read(scope, at, () => {})
      expect(beforeExtra.activeFamilyPlan).toMatchObject({
        includesDigitalCatalog: true,
        base: { licenseId: baseId, extraProfiles: 0 },
      })
      const extra = component({
        grossCents: 4990,
        netCents: 4990,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'existing_family_license', licenseId: baseId, expectedLicenseVersion: 1 },
          additionalProfiles: 1,
          allocation: { kind: 'pending_selection' },
        },
        duration: {
          kind: 'co_termed',
          parentComponentId: baseId,
          parentContractVersion: 1,
          endsAt: '2027-01-01T12:05:00.000Z',
        },
        billingAgreementRef: null,
        autoRenew: false,
      })
      const delivery = command(extra, { beneficiary: base.beneficiary })
      expect(await service.fulfill(delivery)).toMatchObject({ status: 'completed' })
      const afterExtra = await coverageReader.read(scope, at, () => {})
      expect(afterExtra.activeFamilyPlan).toMatchObject({
        includesDigitalCatalog: true,
        base: { licenseId: baseId, extraProfiles: 1 },
      })
      // Uma fonte de vagas adicional não apaga a base e não antecipa a vigência.
      const vagas = new DrizzleFamilyProfileSourcesReader(database.connection.db)
      const consultar = (quando: Date, cursor: string | null = null) =>
        vagas.list(scope.familyId, quando, () => {}, { cursor, limit: 1, withPaidPackage: 'true' })
      const primeira = await consultar(at)
      const fim = familyGraceAccessEnd('2027-01-01T12:05:00.000Z')
      expect(primeira.paidPackageUntil).toBe(fim)
      expect(primeira.page.nextCursor).not.toBeNull()
      expect((await consultar(at, primeira.page.nextCursor)).paidPackageUntil).toBeUndefined()
      expect((await consultar(new Date('2026-11-30T12:00:00Z'))).paidPackageUntil).toBeNull()
      expect((await consultar(new Date(fim))).paidPackageUntil).toBeNull()
      expect(
        (await vagas.list(scope.familyId, at, () => {}, { cursor: null, limit: 50 }))
          .paidPackageUntil,
      ).toBeUndefined()
      const periods = await database.connection.db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.sourceId, baseId))
      expect(periods).toHaveLength(1)
      expect(periods[0]).toMatchObject({
        baseSourceId: null,
        periodStartsAt: new Date(base.period.startsAt),
        periodEndsAt: new Date('2027-01-01T12:05:00.000Z'),
      })
      expect(await grantsOf(delivery.orderId, extra.id)).toMatchObject([
        {
          resource: { kind: 'digital_catalog', audience: 'family' },
          endsAt: new Date(familyGraceAccessEnd('2027-01-01T12:05:00.000Z')),
        },
      ])
    })

    test('proposta Família: criança extra numa base vigente entra no contrato e termina com ela', async () => {
      const plan = component({})
      const base = command(plan)
      if (base.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      await service.fulfill(base)
      const baseId = purchaseSourceId(base.orderId, plan.id)
      const baseEnd = '2027-01-01T12:05:00.000Z'
      const extraStart = '2026-12-15T12:00:00.000Z'
      function coTermed(
        additionalProfiles: number,
        patch: { version?: number; endsAt?: string } = {},
      ) {
        const version = patch.version ?? 1
        return component({
          description: 'Criança extra mensal',
          grossCents: 4990,
          discountCents: 2738,
          netCents: 2252,
          delivery: {
            kind: 'family_profile_extension',
            parent: {
              kind: 'existing_family_license',
              licenseId: baseId,
              expectedLicenseVersion: version,
            },
            additionalProfiles,
            allocation: { kind: 'pending_selection' },
          },
          duration: {
            kind: 'co_termed',
            parentComponentId: baseId,
            parentContractVersion: version,
            endsAt: patch.endsAt ?? baseEnd,
          },
          billingAgreementRef: null,
          autoRenew: false,
        })
      }
      const later = (
        item: ReturnType<typeof component>,
        patch: Partial<ComponentFulfillmentCommand> = {},
      ) =>
        command(item, {
          beneficiary: base.beneficiary,
          fundedAt: extraStart,
          period: { startsAt: extraStart, endsAt: baseEnd },
          ...patch,
        })
      const extra = coTermed(1)
      const delivered = later(extra)
      const receipt = await service.fulfill(delivered)
      expect(receipt).toMatchObject({ status: 'completed' })
      // Os recursos são os da base, do início da extra até onde o acesso da base vai (o fim
      // pago mais a carência).
      const accessEnd = familyGraceAccessEnd(baseEnd)
      const grants = await grantsOf(delivered.orderId, extra.id)
      expect(
        grants.map((grant) => ({
          resource: grant.resource,
          startsAt: grant.startsAt.toISOString(),
          endsAt: grant.endsAt?.toISOString(),
        })),
      ).toEqual([
        {
          resource: { kind: 'journey', audience: 'kids' },
          startsAt: extraStart,
          endsAt: accessEnd,
        },
        {
          resource: { kind: 'arquipelago', worldRef: 'vagalume' },
          startsAt: extraStart,
          endsAt: accessEnd,
        },
      ])
      const [source] = await database.connection.db
        .select()
        .from(accessGrantSources)
        .where(eq(accessGrantSources.id, purchaseSourceId(delivered.orderId, extra.id)))
      expect(source).toMatchObject({ beneficiaryKind: 'family', profileCapacity: 1 })
      const [row] = await database.connection.db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.operationId, delivered.operationId))
      expect(row).toMatchObject({
        baseSourceId: baseId,
        additionalProfiles: 1,
        pricingMode: 'one_time',
      })
      const coverage = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
      const scope = {
        familyId: base.beneficiary.familyId,
        familyVersion: 1,
        legacyAccountIds: [],
        profileIds: [],
      }
      const during = await coverage.read(scope, new Date('2026-12-20T12:00:00.000Z'), () => {})
      expect(during.activeFamilyPlan?.base).toMatchObject({ licenseId: baseId, extraProfiles: 1 })
      // Repetir a mesma entrega devolve o recibo, sem outra extra.
      expect(await service.fulfill(delivered)).toEqual(receipt)
      // Teto da proposta (até 3 extras): 1 já ligada + 3 passa do limite.
      expect(await service.fulfill(later(coTermed(3)))).toMatchObject({
        status: 'needs_review',
        reason: 'A família já tem o máximo de crianças extras neste período.',
      })
      // Outra família, outra versão da base ou outro término: nada é entregue.
      expect(
        await service.fulfill(
          later(coTermed(1), { beneficiary: { kind: 'family', familyId: randomUUID() } }),
        ),
      ).toMatchObject({
        status: 'needs_review',
        reason: 'A base desta criança extra é de outra família.',
      })
      expect(await service.fulfill(later(coTermed(1, { version: 2 })))).toMatchObject({
        status: 'needs_review',
        reason: 'O plano da família mudou desde a cotação; a entrega precisa de revisão.',
      })
      const longer = '2027-02-01T12:05:00.000Z'
      expect(
        await service.fulfill(
          later(coTermed(1, { endsAt: longer }), {
            period: { startsAt: extraStart, endsAt: longer },
          }),
        ),
      ).toMatchObject({
        status: 'needs_review',
        reason: 'A criança extra não termina junto com o período atual da base.',
      })
      // Sem linha de período (fonte anterior à tabela), a extra espera a renovação.
      await database.connection.db
        .delete(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.sourceId, baseId))
      expect(await service.fulfill(later(coTermed(1)))).toMatchObject({
        status: 'needs_review',
        reason: 'A criança extra não termina junto com o período atual da base.',
      })
    }, 30_000)

    test('proposta Família: cancelar o mensal a pedido devolve o acesso ao fim pago, base e extras', async () => {
      const plan = component({})
      const base = command(plan)
      if (base.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      await service.fulfill(base)
      const baseId = purchaseSourceId(base.orderId, plan.id)
      const baseEnd = '2027-01-01T12:05:00.000Z'
      const extraStart = '2026-12-15T12:00:00.000Z'
      const extra = component({
        description: 'Criança extra mensal',
        grossCents: 4990,
        discountCents: 2738,
        netCents: 2252,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'existing_family_license', licenseId: baseId, expectedLicenseVersion: 1 },
          additionalProfiles: 1,
          allocation: { kind: 'pending_selection' },
        },
        duration: {
          kind: 'co_termed',
          parentComponentId: baseId,
          parentContractVersion: 1,
          endsAt: baseEnd,
        },
        billingAgreementRef: null,
        autoRenew: false,
      })
      const extraCommand = command(extra, {
        beneficiary: base.beneficiary,
        fundedAt: extraStart,
        period: { startsAt: extraStart, endsAt: baseEnd },
      })
      expect(await service.fulfill(extraCommand)).toMatchObject({ status: 'completed' })
      const extraId = purchaseSourceId(extraCommand.orderId, extra.id)
      const ends = async (orderId: string, componentId: string) =>
        (await grantsOf(orderId, componentId))
          .filter((grant) => grant.status === 'active')
          .map((grant) => grant.endsAt?.toISOString())
      // Antes: o acesso vai até a carência.
      expect(await ends(base.orderId, plan.id)).toEqual([
        familyGraceAccessEnd(baseEnd),
        familyGraceAccessEnd(baseEnd),
      ])
      const end = {
        operationId: randomUUID(),
        orderId: base.orderId,
        componentId: plan.id,
      }
      const receipt = await service.endSubscription(end)
      expect(receipt).toEqual({
        status: 'completed',
        operationId: end.operationId,
        sources: [
          { kind: 'purchase', id: baseId, version: 2 },
          { kind: 'purchase', id: extraId, version: 2 },
        ],
      })
      // Depois: base e criança extra terminam no fim PAGO; as concessões antigas são terminais.
      expect(await ends(base.orderId, plan.id)).toEqual([baseEnd, baseEnd])
      expect(await ends(extraCommand.orderId, extra.id)).toEqual([baseEnd, baseEnd])
      const revoked = (await grantsOf(base.orderId, plan.id)).filter(
        (grant) => grant.status === 'revoked',
      )
      expect(revoked).toHaveLength(2)
      // A mesma operação repete o recibo; outra operação não encurta de novo.
      expect(await service.endSubscription(end)).toEqual(receipt)
      expect(await service.endSubscription({ ...end, operationId: randomUUID() })).toMatchObject({
        status: 'completed',
        sources: [],
      })
      // A mesma operação com outro comando é recusada.
      expect(await failure(service.endSubscription({ ...end, componentId: randomUUID() }))).toBe(
        'Esta operação já foi usada com outro comando.',
      )
      // Pedido nunca entregue: nada a encurtar.
      expect(
        await service.endSubscription({
          operationId: randomUUID(),
          orderId: randomUUID(),
          componentId: randomUUID(),
        }),
      ).toMatchObject({ status: 'not_delivered' })
    }, 30_000)

    test('proposta Família: compra avulsa de 12 meses grava a base como compra única', async () => {
      const plan = component({
        duration: { kind: 'calendar_months', months: 12 },
        billingAgreementRef: null,
        autoRenew: false,
      })
      const delivered = command(plan, {
        period: { startsAt: fundedAt, endsAt: '2027-12-01T12:05:00.000Z' },
      })
      await service.fulfill(delivered)
      const [row] = await database.connection.db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.operationId, delivered.operationId))
      expect(row).toMatchObject({ pricingMode: 'one_time', baseSourceId: null })
      // Biblioteca avulsa não é base familiar: nada é guardado.
      const library = component({
        delivery: {
          kind: 'resource_access',
          resources: [{ kind: 'journey', audience: 'kids' }],
          actions: ['start'],
          profileCapacity: null,
        },
        duration: { kind: 'calendar_months', months: 12 },
        billingAgreementRef: null,
        autoRenew: false,
      })
      const single = command(library, {
        beneficiary: { kind: 'profile', profileId: randomUUID() },
        period: { startsAt: fundedAt, endsAt: '2027-12-01T12:05:00.000Z' },
      })
      await service.fulfill(single)
      expect(
        await database.connection.db
          .select()
          .from(purchaseSourcePeriods)
          .where(eq(purchaseSourcePeriods.operationId, single.operationId)),
      ).toHaveLength(0)
    }, 30_000)
    test('proposta Família: saída antecipada do anual encerra base e extras na data; extra sozinha não arrasta a base', async () => {
      const annualEnd = '2027-12-01T12:05:00.000Z'
      const plan = component({
        description: 'Assinatura familiar por 12 meses',
        duration: { kind: 'calendar_months', months: 12 },
        billingAgreementRef: null,
        autoRenew: false,
      })
      const base = command(plan, { period: { startsAt: fundedAt, endsAt: annualEnd } })
      if (base.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      await service.fulfill(base)
      const baseId = purchaseSourceId(base.orderId, plan.id)
      const extraStart = '2026-12-01T12:05:30.000Z'
      const extra = (n: number) =>
        component({
          description: `Criança extra anual ${n}`,
          grossCents: 53900,
          discountCents: 0,
          netCents: 53900,
          delivery: {
            kind: 'family_profile_extension',
            parent: {
              kind: 'existing_family_license',
              licenseId: baseId,
              expectedLicenseVersion: 1,
            },
            additionalProfiles: 1,
            allocation: { kind: 'pending_selection' },
          },
          duration: {
            kind: 'co_termed',
            parentComponentId: baseId,
            parentContractVersion: 1,
            endsAt: annualEnd,
          },
          billingAgreementRef: null,
          autoRenew: false,
        })
      const deliverExtra = async (n: number) => {
        const item = extra(n)
        const delivered = command(item, {
          beneficiary: base.beneficiary,
          fundedAt: extraStart,
          period: { startsAt: extraStart, endsAt: annualEnd },
        })
        expect(await service.fulfill(delivered)).toMatchObject({ status: 'completed' })
        return { orderId: delivered.orderId, componentId: item.id }
      }
      const first = await deliverExtra(1)
      const second = await deliverExtra(2)
      const firstId = purchaseSourceId(first.orderId, first.componentId)
      const secondId = purchaseSourceId(second.orderId, second.componentId)
      const exitAt = '2026-12-01T12:06:00.000Z'
      const ends = async (orderId: string, componentId: string) =>
        (await grantsOf(orderId, componentId))
          .filter((grant) => grant.status === 'active')
          .map((grant) => grant.endsAt?.toISOString())

      // Prova do motor legado V1 diretamente no repositório; a rota atual exige intenção V2.
      const endLegacy = (
        command: Parameters<DrizzlePurchaseFulfillmentRepository['endLicenseEarly']>[0],
      ) =>
        new DrizzlePurchaseFulfillmentRepository(database.connection.db).endLicenseEarly(
          command,
          new Date('2026-12-01T12:06:00.000Z'),
        )
      // Retirar só a primeira extra: a base e a outra extra continuam.
      const onlyExtra = { operationId: randomUUID(), ...first, endsAt: exitAt }
      const extraReceipt = await endLegacy(onlyExtra)
      expect(extraReceipt).toEqual({
        status: 'completed',
        operationId: onlyExtra.operationId,
        endsAt: exitAt,
        sources: [
          {
            id: firstId,
            version: 2,
            role: 'extra',
            purchasedStart: extraStart,
            purchasedEnd: annualEnd,
          },
        ],
      })
      expect(new Set(await ends(first.orderId, first.componentId))).toEqual(new Set([exitAt]))
      expect(new Set(await ends(base.orderId, plan.id))).toEqual(new Set([annualEnd]))
      expect(new Set(await ends(second.orderId, second.componentId))).toEqual(new Set([annualEnd]))
      // A mesma operação repete o recibo; a mesma operação com outro comando é recusada.
      expect(await endLegacy(onlyExtra)).toEqual(extraReceipt)
      expect(await failure(endLegacy({ ...onlyExtra, endsAt: annualEnd }))).toBe(
        'Esta operação já foi usada com outro comando.',
      )
      // Saída da base: encerra a base e a extra que ainda vale, com o período comprado de cada uma.
      const exit = {
        operationId: randomUUID(),
        orderId: base.orderId,
        componentId: plan.id,
        endsAt: exitAt,
      }
      expect(await endLegacy(exit)).toEqual({
        status: 'completed',
        operationId: exit.operationId,
        endsAt: exitAt,
        sources: [
          {
            id: baseId,
            version: 2,
            role: 'base',
            purchasedStart: fundedAt,
            purchasedEnd: annualEnd,
          },
          {
            id: secondId,
            version: 2,
            role: 'extra',
            purchasedStart: extraStart,
            purchasedEnd: annualEnd,
          },
        ],
      })
      expect(new Set(await ends(base.orderId, plan.id))).toEqual(new Set([exitAt]))
      expect(new Set(await ends(second.orderId, second.componentId))).toEqual(new Set([exitAt]))
      const [period] = await database.connection.db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.sourceId, baseId))
      expect(period?.periodEndsAt.toISOString()).toBe(exitAt)
      // A base já encerrada não sai de novo; a cobertura não a mostra como vigente.
      expect(await endLegacy({ ...exit, operationId: randomUUID() })).toMatchObject({
        status: 'not_active',
      })
      const coverage = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
      const after = await coverage.read(
        {
          familyId: base.beneficiary.familyId,
          familyVersion: 1,
          legacyAccountIds: [],
          profileIds: [],
        },
        new Date('2026-12-02T12:00:00.000Z'),
        () => {},
      )
      expect(after.activeFamilyPlan).toBeNull()
      // Retroativa é recusada; mensal não sai assim (cancela a renovação).
      expect(
        await failure(
          endLegacy({
            ...exit,
            operationId: randomUUID(),
            endsAt: '2026-12-01T11:00:00.000Z',
          }),
        ),
      ).toBe('A saída antecipada não pode ser retroativa.')
      const monthly = component({})
      const monthlyBase = command(monthly)
      await service.fulfill(monthlyBase)
      expect(
        await endLegacy({
          operationId: randomUUID(),
          orderId: monthlyBase.orderId,
          componentId: monthly.id,
          endsAt: exitAt,
        }),
      ).toMatchObject({
        status: 'not_active',
        reason: 'Assinatura mensal não tem saída antecipada: cancele a renovação.',
      })
    }, 30_000)

    test('proposta Família: a extra na mensalidade renova com a base, mesma fonte e mesma criança', async () => {
      const plan = component({})
      const base = command(plan)
      if (base.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      await service.fulfill(base)
      const baseId = purchaseSourceId(base.orderId, plan.id)
      const january = '2027-01-01T12:05:00.000Z'
      const february = '2027-02-01T12:05:00.000Z'
      const march = '2027-03-01T12:05:00.000Z'
      const extraStart = '2026-12-15T12:00:00.000Z'
      const profile = randomUUID()
      const extra = component({
        description: 'Criança extra mensal',
        grossCents: 4990,
        discountCents: 2738,
        netCents: 2252,
        delivery: {
          kind: 'family_profile_extension',
          parent: { kind: 'existing_family_license', licenseId: baseId, expectedLicenseVersion: 1 },
          additionalProfiles: 1,
          allocation: { kind: 'selected_profiles', profileIds: [profile] },
        },
        duration: {
          kind: 'co_termed',
          parentComponentId: baseId,
          parentContractVersion: 1,
          endsAt: january,
        },
        billingAgreementRef: null,
        autoRenew: false,
      })
      const first = command(extra, {
        beneficiary: base.beneficiary,
        fundedAt: extraStart,
        period: { startsAt: extraStart, endsAt: january },
      })
      expect(await service.fulfill(first)).toMatchObject({ status: 'completed' })
      const extraId = purchaseSourceId(first.orderId, extra.id)
      // A extra que segue na mensalidade: a geração seguinte da mesma fonte, depois da base.
      const cycle = (
        generation: number,
        licenseVersion: number,
        startsAt: string,
        endsAt: string,
      ) =>
        command(riderCycleComponent(extra, { licenseVersion, periodEndsAt: endsAt }), {
          orderId: first.orderId,
          beneficiary: base.beneficiary,
          generation,
          fundedAt: startsAt,
          period: { startsAt, endsAt },
        })
      // Antes de a base renovar, não há período da base para a extra acompanhar.
      expect(await service.fulfill(cycle(2, 1, january, february))).toMatchObject({
        status: 'needs_review',
        reason: 'A criança extra não termina junto com o período atual da base.',
      })
      const renewed = await service.fulfill({
        ...base,
        operationId: randomUUID(),
        generation: 2,
        period: { startsAt: january, endsAt: february },
      })
      expect(renewed).toMatchObject({ status: 'completed', source: { id: baseId, version: 2 } })
      // Versão antiga da base (cotação de antes da renovação) vai para revisão.
      expect(await service.fulfill(cycle(2, 1, january, february))).toMatchObject({
        status: 'needs_review',
        reason: 'O plano da família mudou desde a cotação; a entrega precisa de revisão.',
      })
      const second = cycle(2, 2, january, february)
      const receipt = await service.fulfill(second)
      expect(receipt).toMatchObject({
        status: 'completed',
        source: { id: extraId, version: 2 },
        allocationIds: [],
      })
      expect(await service.fulfill(second)).toEqual(receipt)
      const active = (await grantsOf(first.orderId, extra.id)).filter(
        (grant) => grant.status === 'active',
      )
      expect(active.map((grant) => grant.endsAt?.toISOString())).toEqual([
        familyGraceAccessEnd(february),
        familyGraceAccessEnd(february),
      ])
      // A criança escolhida na compra continua na vaga, sem outra alocação.
      const allocations = await database.connection.db
        .select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, extraId))
      expect(allocations.filter((row) => row.state === 'active')).toMatchObject([
        { profileId: profile },
      ])
      const periods = await database.connection.db
        .select()
        .from(purchaseSourcePeriods)
        .where(eq(purchaseSourcePeriods.sourceId, extraId))
      expect(
        periods
          .map((row) => [row.periodStartsAt.toISOString(), row.periodEndsAt.toISOString()])
          .sort(),
      ).toEqual([
        [extraStart, january],
        [january, february],
      ])
      expect(periods.every((row) => row.baseSourceId === baseId)).toBe(true)
      // No período novo a família tem uma extra, não duas.
      const coverage = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
      const scope = {
        familyId: base.beneficiary.familyId,
        familyVersion: 1,
        legacyAccountIds: [],
        profileIds: [],
      }
      const during = await coverage.read(scope, new Date('2027-01-15T12:00:00.000Z'), () => {})
      expect(during.activeFamilyPlan?.base).toMatchObject({
        licenseId: baseId,
        licenseVersion: 2,
        periodEnd: february,
        extraProfiles: 1,
      })
      // O período seguinte segue o mesmo caminho: primeiro a base, depois a extra.
      await service.fulfill({
        ...base,
        operationId: randomUUID(),
        generation: 3,
        period: { startsAt: february, endsAt: march },
      })
      expect(await service.fulfill(cycle(3, 3, february, march))).toMatchObject({
        status: 'completed',
        source: { id: extraId, version: 3 },
      })
    }, 30_000)

    test('proposta Família: renovação do plano de 12 meses começa no fim do atual, uma vez só', async () => {
      const annual = (patch: Partial<ComponentInput> = {}) =>
        component({
          description: 'Assinatura familiar por 12 meses',
          duration: { kind: 'calendar_months', months: 12 },
          billingAgreementRef: null,
          autoRenew: false,
          ...patch,
        })
      const currentEnd = '2027-12-01T12:05:00.000Z'
      const nextEnd = '2028-12-01T12:05:00.000Z'
      const first = annual()
      const current = command(first, { period: { startsAt: fundedAt, endsAt: currentEnd } })
      if (current.beneficiary.kind !== 'family') throw new Error('Família ausente.')
      await service.fulfill(current)
      const currentId = purchaseSourceId(current.orderId, first.id)
      const renewing = (patch: { version?: number; startsAt?: string } = {}) => {
        const startsAt = patch.startsAt ?? currentEnd
        const endsAt = patch.startsAt ? '2028-11-01T12:05:00.000Z' : nextEnd
        const item = annual({
          acquisition: {
            kind: 'renew_license',
            targetLicenseId: currentId,
            expectedLicenseVersion: patch.version ?? 1,
            acquiredStartsAt: startsAt,
            acquiredEndsAt: endsAt,
          },
        })
        return {
          item,
          command: command(item, {
            beneficiary: current.beneficiary,
            fundedAt: '2027-11-10T12:00:00.000Z',
            period: { startsAt, endsAt },
          }),
        }
      }
      const coverage = new DrizzleFamilyCommerceCoverageRepository(database.connection.db)
      const scope = {
        familyId: current.beneficiary.familyId,
        familyVersion: 1,
        legacyAccountIds: [],
        profileIds: [],
      }
      const before = await coverage.read(scope, new Date('2027-11-10T12:00:00.000Z'), () => {})
      expect(before.activeFamilyPlan?.base).toMatchObject({ licenseId: currentId, renewed: false })

      // Outra família, outra versão ou um início que não é o fim do período: revisão, nada entregue.
      const stranger = renewing()
      expect(
        await service.fulfill({
          ...stranger.command,
          beneficiary: { kind: 'family', familyId: randomUUID() },
        }),
      ).toMatchObject({ status: 'needs_review', reason: 'O plano renovado é de outra família.' })
      expect(await service.fulfill(renewing({ version: 2 }).command)).toMatchObject({
        status: 'needs_review',
        reason: 'O plano renovado mudou desde a cotação; a entrega precisa de revisão.',
      })
      expect(
        await service.fulfill(renewing({ startsAt: '2027-11-01T12:05:00.000Z' }).command),
      ).toMatchObject({
        status: 'needs_review',
        reason: 'A renovação não começa no fim do período do plano renovado.',
      })

      const renewal = renewing()
      expect(await service.fulfill(renewal.command)).toMatchObject({ status: 'completed' })
      const grants = await grantsOf(renewal.command.orderId, renewal.item.id)
      expect(
        grants.map((grant) => [grant.startsAt.toISOString(), grant.endsAt?.toISOString()]),
      ).toEqual([
        [currentEnd, nextEnd],
        [currentEnd, nextEnd],
      ])
      // A cotação seguinte vê o período novo já contratado: não renova de novo.
      const after = await coverage.read(scope, new Date('2027-11-12T12:00:00.000Z'), () => {})
      expect(after.activeFamilyPlan?.base).toMatchObject({ licenseId: currentId, renewed: true })
      // Repetir a mesma entrega devolve o recibo; outra renovação da mesma base vai para revisão.
      expect(await service.fulfill(renewal.command)).toMatchObject({ status: 'completed' })
      expect(await service.fulfill(renewing().command)).toMatchObject({
        status: 'needs_review',
        reason: 'O próximo período deste plano já foi contratado.',
      })
      // No período novo, a base vigente é a renovada, ainda sem renovação.
      const next = await coverage.read(scope, new Date('2028-01-10T12:00:00.000Z'), () => {})
      expect(next.activeFamilyPlan?.base).toMatchObject({
        licenseId: purchaseSourceId(renewal.command.orderId, renewal.item.id),
        periodStart: currentEnd,
        periodEnd: nextEnd,
        pricingMode: 'one_time',
        renewed: false,
      })
    }, 30_000)
  },
)
