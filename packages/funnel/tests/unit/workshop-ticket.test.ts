import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LiveSeatHoldView } from '@sistemazero/core/live'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import {
  buildWorkshopTicket,
  workshopTicketTerms,
} from '../../src/server/family-order/workshop-ticket'

const hold = (overrides: Partial<LiveSeatHoldView> = {}): LiveSeatHoldView => ({
  holdId: randomUUID(),
  cohortId: randomUUID(),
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
  ...overrides,
})

test('o ingresso vira um pedido só de oficina, no contrato V2, sem o Catalog', () => {
  const reserved = hold()
  const orderId = randomUUID()
  const acceptedAt = '2026-12-05T12:00:00.000Z'
  const ticket = buildWorkshopTicket({
    hold: reserved,
    orderId,
    operationId: randomUUID(),
    acceptedAt,
  })
  const built = buildFamilyOrder({
    orderId,
    accountId: randomUUID(),
    quote: ticket.quote,
    acceptances: [],
    libraryIds: {},
    workshops: [{ component: ticket.component, line: ticket.line }],
    courseCredit: null,
    acceptedAt,
  })
  expect(built.snapshot.pricingMode).toBe('one_time')
  expect(built.snapshot.saleTotalCents).toBe(17980)
  expect(built.oneTimeComponentIds).toEqual([ticket.component.id])
  const [component] = built.snapshot.components
  expect(component?.duration).toMatchObject({
    kind: 'workshop_occurrences',
    offeringId: reserved.cohortId,
  })
  expect(component?.occurrencePriceAllocations.map((item) => item.netCents)).toEqual([8990, 8990])
  expect(
    component?.delivery.kind === 'resource_access' &&
      component.delivery.resources.every(
        (resource) =>
          resource.kind === 'official_workshop_participation' &&
          resource.participantId === reserved.holdId,
      ),
  ).toBe(true)
  expect(component?.sourceOffer.termsSha256).toBe(workshopTicketTerms(reserved).sha256)
})

test('reserva vencida, desfeita ou fora da venda não vira pedido', () => {
  const at = '2026-12-05T12:00:00.000Z'
  const base = { orderId: randomUUID(), operationId: randomUUID(), acceptedAt: at }
  expect(() => buildWorkshopTicket({ ...base, hold: hold({ current: false }) })).toThrow('venceu')
  expect(() => buildWorkshopTicket({ ...base, hold: hold({ status: 'released' }) })).toThrow()
  expect(() =>
    buildWorkshopTicket({ ...base, hold: hold({ expiresAt: '2026-12-05T11:59:00.000Z' }) }),
  ).toThrow('venceu')
  expect(() =>
    buildWorkshopTicket({ ...base, hold: hold({ occurrencePriceCents: null }) }),
  ).toThrow('à venda')
})
