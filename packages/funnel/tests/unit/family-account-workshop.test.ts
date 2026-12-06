import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type FamilyAccountWorkshopOrderRequest,
  FamilyAccountWorkshopQuoteViewSchema,
} from '@sistemazero/core/commerce/family-order'
import type {
  LiveGroupHoldCommand,
  LiveGroupHoldView,
  LiveSeatHoldCommand,
  LiveSeatHoldView,
} from '@sistemazero/core/live'
import type {
  CreateWorkshopOrderInput,
  FamilyOrderView,
} from '../../src/server/checkout-components'
import {
  createAccountSubscribe,
  WORKSHOP_QUOTE_HOLD_MS,
  WORKSHOP_UNAVAILABLE,
} from '../../src/server/family-order/account-subscribe'
import {
  FamilyOrderConflictError,
  FamilyOrderValidationError,
} from '../../src/server/family-order/ports'
import {
  workshopGroupTerms,
  workshopTicketTerms,
} from '../../src/server/family-order/workshop-ticket'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'

// Proposta Família, Etapa 4: a família compra o ingresso da oficina oficial pela conta. A cotação
// reserva a vaga da criança escolhida; o pedido relê a mesma reserva e cobra com o e-mail da conta.

const accountId = randomUUID()
const familyId = randomUUID()
const child = randomUUID()
const stranger = randomUUID()
const cohortId = randomUUID()
const NOW = new Date('2026-12-05T12:00:00.000Z')
type Deps = Parameters<typeof createAccountSubscribe>[0]

const holdView = (patch: Partial<LiveSeatHoldView> = {}): LiveSeatHoldView => ({
  holdId: randomUUID(),
  cohortId,
  status: 'held',
  current: true,
  expiresAt: '2026-12-05T13:00:00.000Z',
  courseId: randomUUID(),
  title: 'Jogos de sábado',
  timeZone: 'America/Sao_Paulo',
  deliveryMode: 'online_live',
  occurrencePriceCents: 8990,
  occurrences: [
    {
      occurrenceId: randomUUID(),
      sessionId: randomUUID(),
      startsAt: '2026-12-12T17:00:00.000Z',
      endsAt: '2026-12-12T18:00:00.000Z',
    },
    {
      occurrenceId: randomUUID(),
      sessionId: randomUUID(),
      startsAt: '2026-12-19T17:00:00.000Z',
      endsAt: '2026-12-19T18:00:00.000Z',
    },
  ],
  ...patch,
})

const order: FamilyOrderView = {
  orderId: randomUUID(),
  state: 'awaiting_payment',
  reviewReason: null,
  saleTotalCents: 17980,
  appliedCreditCents: 0,
  newMoneyCents: 17980,
  components: [
    {
      componentId: randomUUID(),
      description: 'Ingresso da oficina Jogos de sábado',
      fundingKind: 'one_time',
      fundingState: 'pending',
      deliveryState: 'pending',
      period: null,
      reviewReason: null,
      dependency: null,
    },
  ],
  charges: [{ kind: 'one_time', state: 'dispatched', amountCents: 17980, paymentId: randomUUID() }],
}

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava recusa.')
}

const groupView = (patch: Partial<LiveGroupHoldView> = {}): LiveGroupHoldView => {
  const { holdId: _holdId, occurrencePriceCents: _price, ...base } = holdView()
  return {
    ...base,
    status: 'held',
    expiresAt: '2026-12-05T13:00:00.000Z',
    groupBookingId: randomUUID(),
    capacity: 6,
    groupOccurrencePriceCents: 39900,
    ...patch,
  }
}

function setup(options: { enabled?: boolean; hold?: LiveSeatHoldView } = {}) {
  const held: LiveSeatHoldCommand[] = []
  const heldGroups: LiveGroupHoldCommand[] = []
  const group = groupView()
  const created: CreateWorkshopOrderInput[] = []
  const reserved = options.hold ?? holdView()
  const unused = () => {
    throw new Error('Fora desta prova.')
  }
  const deps: Deps = {
    enabled: options.enabled ?? true,
    clock: () => NOW,
    pix: {
      pix: async () => ({
        copiaECola: '00020126580014br.gov.bcb.pix',
        qrCodeBase64: 'iVBORw0KGgo=',
        expiresAt: '2026-12-05T13:00:00.000Z',
      }),
    },
    family: {
      buyerFamily: async () => ({ familyId, remainingMs: () => 2000, assertCurrent() {} }),
      coverage: unused,
      canSelectProfiles: async (_account, family, profiles) =>
        family === familyId && profiles.every((id) => id === child),
    },
    catalog: {
      offerId: unused,
      quote: unused,
      libraryOffer: unused,
      libraryOffers: unused,
    },
    orders: {
      acceptedAt: unused,
      createForAccount: unused,
      courseCreditOptions: unused,
      status: unused,
      async createWorkshopForAccount(input) {
        created.push(input)
        return order
      },
      async createWorkshopGroupForAccount(input) {
        created.push(input)
        return order
      },
    },
    workshopHolds: {
      async hold(input) {
        held.push(input)
        return reserved
      },
      release: unused,
      async holdGroup(input) {
        heldGroups.push(input)
        return group
      },
      releaseGroup: unused,
    },
  }
  return { held, heldGroups, group, created, reserved, subscribe: createAccountSubscribe(deps) }
}

describe('ingresso da oficina pela conta do Família (Etapa 4)', () => {
  test('a cotação reserva a vaga da criança e devolve o preço, os encontros e o texto', async () => {
    const f = setup()
    const body = { operationId: randomUUID(), cohortId, profileId: child }
    const authority = await syntheticFamilyAccountAuthority('workshop-quote', accountId, body)
    const view = await f.subscribe.workshopQuoteForAccount(accountId, body, authority)
    expect(FamilyAccountWorkshopQuoteViewSchema.parse(view)).toEqual(view)
    expect(f.held).toEqual([{ ...body, accountId, holdMs: WORKSHOP_QUOTE_HOLD_MS }])
    expect(view).toMatchObject({
      holdId: f.reserved.holdId,
      occurrencePriceCents: 8990,
      totalCents: 17980,
      terms: workshopTicketTerms(f.reserved),
    })
    expect(view.terms.text).toContain('Assinar o pacote Sistema Zero não inclui vagas em oficinas.')
  })

  test('criança de outra família, turma fora da venda ou venda fechada: nada é reservado', async () => {
    const f = setup()
    const foreign = { operationId: randomUUID(), cohortId, profileId: stranger }
    expect(
      await failure(
        f.subscribe.workshopQuoteForAccount(
          accountId,
          foreign,
          await syntheticFamilyAccountAuthority('workshop-quote', accountId, foreign),
        ),
      ),
    ).toBeInstanceOf(FamilyOrderValidationError)
    expect(f.held).toEqual([])

    const closed = setup({ enabled: false })
    const body = { operationId: randomUUID(), cohortId, profileId: child }
    const refused = await failure(
      closed.subscribe.workshopQuoteForAccount(
        accountId,
        body,
        await syntheticFamilyAccountAuthority('workshop-quote', accountId, body),
      ),
    )
    expect(refused).toBeInstanceOf(FamilyOrderConflictError)
    expect((refused as Error).message).toBe(WORKSHOP_UNAVAILABLE)
    expect(closed.held).toEqual([])

    const notForSale = setup({ hold: holdView({ occurrencePriceCents: null }) })
    expect(
      await failure(
        notForSale.subscribe.workshopQuoteForAccount(
          accountId,
          body,
          await syntheticFamilyAccountAuthority('workshop-quote', accountId, body),
        ),
      ),
    ).toBeInstanceOf(FamilyOrderConflictError)
  })

  test('a reserva vencida não volta a ser cotada', async () => {
    const f = setup({ hold: holdView({ current: false, status: 'released' }) })
    const body = { operationId: randomUUID(), cohortId, profileId: child }
    const refused = await failure(
      f.subscribe.workshopQuoteForAccount(
        accountId,
        body,
        await syntheticFamilyAccountAuthority('workshop-quote', accountId, body),
      ),
    )
    expect(refused).toBeInstanceOf(FamilyOrderConflictError)
  })

  test('o pedido leva o e-mail da conta e o Pix, e mostra a cobrança para pagar', async () => {
    const f = setup()
    const terms = workshopTicketTerms(f.reserved)
    const body: FamilyAccountWorkshopOrderRequest = {
      idempotencyKey: randomUUID(),
      operationId: randomUUID(),
      cohortId,
      profileId: child,
      termsVersion: terms.version,
      termsSha256: terms.sha256,
      payer: {
        name: 'Ana Souza',
        document: '52998224725',
        phone: '11987654321',
        birth: '1988-04-12',
        address: {
          zipcode: '01310100',
          street: 'Avenida Paulista',
          number: '1000',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
        },
      },
      payment: { kind: 'pix' },
    }
    const authority = await syntheticFamilyAccountAuthority('workshop-order', accountId, body)
    const view = await f.subscribe.workshopOrderForAccount(
      accountId,
      body,
      'ana@example.com',
      authority,
    )
    expect(f.created).toEqual([
      {
        accountId,
        idempotencyKey: body.idempotencyKey,
        operationId: body.operationId,
        cohortId,
        profileId: child,
        termsVersion: terms.version,
        termsSha256: terms.sha256,
        payer: { ...body.payer, email: 'ana@example.com' },
        oneTimeMethod: { kind: 'pix' },
      },
    ])
    expect(view.charges[0]?.pix?.copiaECola).toBeTruthy()
    expect(view.saleTotalCents).toBe(17980)

    const anonymous = setup()
    const again = await syntheticFamilyAccountAuthority('workshop-order', accountId, body)
    expect(
      await failure(anonymous.subscribe.workshopOrderForAccount(accountId, body, null, again)),
    ).toBeInstanceOf(FamilyOrderConflictError)
    expect(anonymous.created).toEqual([])
  })
})

describe('turma exclusiva pela conta do Família (decisão preservada 9)', () => {
  test('a cotação reserva a turma inteira, sem escolher criança, com o preço do grupo', async () => {
    const f = setup()
    const body = { operationId: randomUUID(), cohortId }
    const view = await f.subscribe.workshopGroupQuoteForAccount(
      accountId,
      body,
      await syntheticFamilyAccountAuthority('workshop-group-quote', accountId, body),
    )
    expect(f.heldGroups).toEqual([{ ...body, accountId, holdMs: WORKSHOP_QUOTE_HOLD_MS }])
    expect(f.held).toEqual([])
    expect(view).toMatchObject({
      groupBookingId: f.group.groupBookingId,
      capacity: 6,
      groupOccurrencePriceCents: 39900,
      totalCents: 79800,
      terms: workshopGroupTerms(f.group),
    })
    expect(view.terms.text).toContain('Retirar um convidado não gera devolução')
  })

  test('o pedido vai como turma exclusiva, sem perfil, com o e-mail da conta', async () => {
    const f = setup()
    const terms = workshopGroupTerms(f.group)
    const body = {
      idempotencyKey: randomUUID(),
      operationId: randomUUID(),
      cohortId,
      termsVersion: terms.version,
      termsSha256: terms.sha256,
      payer: {
        name: 'Ana Souza',
        document: '52998224725',
        phone: '11987654321',
        birth: '1988-04-12',
        address: {
          zipcode: '01310100',
          street: 'Avenida Paulista',
          number: '1000',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
        },
      },
      payment: { kind: 'pix' as const },
    }
    await f.subscribe.workshopGroupOrderForAccount(
      accountId,
      body,
      'ana@example.com',
      await syntheticFamilyAccountAuthority('workshop-group-order', accountId, body),
    )
    expect(f.created).toEqual([
      expect.objectContaining({
        profileId: null,
        exclusive: true,
        cohortId,
        payer: { ...body.payer, email: 'ana@example.com' },
        oneTimeMethod: { kind: 'pix' },
      }),
    ])
  })
})
