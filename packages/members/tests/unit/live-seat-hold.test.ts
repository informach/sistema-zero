import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import { WorkshopTicketFulfillment } from '../../src/application/commerce/workshop-ticket-fulfillment'
import { LiveService } from '../../src/application/live/live.service'
import { LiveConflictError } from '../../src/domain/live/live.errors'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const startsAt = '2026-11-14T17:00:00.000Z'
const family = () => ({ accountId: randomUUID(), learnerId: randomUUID() })
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )

async function setup(capacity = 2) {
  let now = new Date('2026-11-07T12:00:00.000Z')
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 2, sections: 2 })
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    { mediaReady: true, courses },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, {
    title: 'Turma de sábado',
    timeZone: 'America/Sao_Paulo',
    capacity,
    accessDays: 30,
    teacherIds: [ana.id],
    sale: { occurrencePriceCents: 8990 },
    schedule: [
      { startsAt, endsAt: '2026-11-14T18:00:00.000Z' },
      { startsAt: '2026-11-21T17:00:00.000Z', endsAt: '2026-11-21T18:00:00.000Z' },
    ],
  })
  await live.updateCohort(admin, cohort.id, { status: 'open' })
  const hold = (who = family(), operationId = randomUUID()) =>
    live.holdSeat({ operationId, cohortId: cohort.id, ...who, holdMs: 30 * 60_000 })
  const occurrenceIds = sessions.map((session) => session.occurrenceId)
  const purchase = (operationId = randomUUID()) => ({
    orderId: randomUUID(),
    componentId: randomUUID(),
    operationId,
    generation: 1,
    continuationEndsAt: '2026-12-21T18:00:00.000Z',
    exportEndsAt: '2027-02-19T18:00:00.000Z',
  })
  return {
    live,
    repository,
    cohort,
    sessions,
    occurrenceIds,
    hold,
    purchase,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('vaga da oficina: reservada na compra, confirmada no pagamento (Etapa 4)', () => {
  test('a reserva ocupa lugar, sem acesso; repetir a operação devolve a mesma', async () => {
    const f = await setup(1)
    const bia = family()
    const operationId = randomUUID()
    const held = await f.hold(bia, operationId)
    expect(held).toMatchObject({ status: 'held', current: true, cohortId: f.cohort.id })
    expect(held.occurrences.map((item) => item.occurrenceId)).toEqual(f.occurrenceIds)
    expect((await f.hold(bia, operationId)).holdId).toBe(held.holdId)
    // Turma de uma vaga: a reserva ocupa o lugar (nem a equipe passa da lotação).
    expect(await rejection(f.hold())).toBeInstanceOf(LiveConflictError)
    expect(
      await rejection(
        f.live.enroll(admin, f.cohort.id, {
          accountId: randomUUID(),
          learnerId: randomUUID(),
          learnerName: 'Caio',
        }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    // Sem acesso enquanto só reservada.
    const stored = await f.repository.findCohort(f.cohort.id)
    expect(stored?.grants).toHaveLength(0)
  })

  test('turma fora da venda não reserva; o preço sai da turma e pode mudar só pela administração', async () => {
    const f = await setup()
    expect((await f.hold()).occurrencePriceCents).toBe(8990)
    await f.live.updateCohort(admin, f.cohort.id, { sale: null })
    expect(await rejection(f.hold())).toBeInstanceOf(LiveConflictError)
    expect(
      await rejection(
        f.live.updateCohort(admin, f.cohort.id, { sale: { occurrencePriceCents: 5 } }),
      ),
    ).toBeInstanceOf(Error)
  })

  test('a mesma criança não reserva duas vagas; a reserva desfeita libera o lugar', async () => {
    const f = await setup(1)
    const bia = family()
    const operationId = randomUUID()
    const held = await f.hold(bia, operationId)
    expect(await rejection(f.hold(bia))).toBeInstanceOf(LiveConflictError)
    await f.live.releaseSeatHold(held.holdId, operationId)
    expect((await f.hold()).status).toBe('held')
  })

  test('o pagamento confirma a vaga com o acesso do ingresso, só nos encontros comprados', async () => {
    const f = await setup()
    const held = await f.hold()
    const bought = f.purchase()
    const result = await f.live.confirmPurchasedSeat({
      holdId: held.holdId,
      cohortId: f.cohort.id,
      occurrenceIds: [f.occurrenceIds[0]!],
      purchase: bought,
    })
    expect(result.kind).toBe('confirmed')
    if (result.kind !== 'confirmed') throw new Error('não confirmou')
    const stored = await f.repository.findCohort(f.cohort.id)
    const enrollment = stored?.enrollments.find((item) => item.id === held.holdId)
    expect(enrollment).toMatchObject({
      status: 'active',
      source: 'purchase',
      purchase: { operationId: bought.operationId, continuationEndsAt: bought.continuationEndsAt },
    })
    expect(stored?.grants).toEqual([
      expect.objectContaining({
        id: result.grantIds[0],
        sessionId: f.sessions[0]!.id,
        endsAt: bought.continuationEndsAt,
      }),
    ])
    // Reentrega da mesma compra: o mesmo resultado, nada a mais.
    expect(
      await f.live.confirmPurchasedSeat({
        holdId: held.holdId,
        cohortId: f.cohort.id,
        occurrenceIds: [f.occurrenceIds[0]!],
        purchase: bought,
      }),
    ).toEqual(result)
    // Outra compra sobre a mesma vaga vai para revisão.
    expect(
      await f.live.confirmPurchasedSeat({
        holdId: held.holdId,
        cohortId: f.cohort.id,
        occurrenceIds: [f.occurrenceIds[0]!],
        purchase: f.purchase(),
      }),
    ).toMatchObject({ kind: 'review' })
  })

  test('pagamento atrasado: confirma se ainda há lugar; turma cheia vai para revisão', async () => {
    const f = await setup(1)
    const late = await f.hold()
    f.setTime('2026-11-07T13:00:00.000Z')
    // A reserva venceu: outra família ocupa a última vaga.
    const other = await f.hold()
    await f.live.confirmPurchasedSeat({
      holdId: other.holdId,
      cohortId: f.cohort.id,
      occurrenceIds: f.occurrenceIds,
      purchase: f.purchase(),
    })
    const result = await f.live.confirmPurchasedSeat({
      holdId: late.holdId,
      cohortId: f.cohort.id,
      occurrenceIds: f.occurrenceIds,
      purchase: f.purchase(),
    })
    expect(result).toMatchObject({ kind: 'review' })
    const stored = await f.repository.findCohort(f.cohort.id)
    expect(stored?.enrollments.filter((item) => item.status === 'active')).toHaveLength(1)
  })

  test('pagamento atrasado com lugar livre confirma; a varredura libera as vencidas', async () => {
    const f = await setup(2)
    const late = await f.hold()
    const abandoned = await f.hold()
    f.setTime('2026-11-07T13:00:00.000Z')
    expect(
      await f.live.confirmPurchasedSeat({
        holdId: late.holdId,
        cohortId: f.cohort.id,
        occurrenceIds: f.occurrenceIds,
        purchase: f.purchase(),
      }),
    ).toMatchObject({ kind: 'confirmed' })
    expect(await f.live.releaseExpiredHolds()).toBe(1)
    const stored = await f.repository.findCohort(f.cohort.id)
    expect(stored?.enrollments.find((item) => item.id === abandoned.holdId)?.status).toBe(
      'released',
    )
  })

  test('o ingresso entregue pelo funil vira recibo completo ou revisão, nunca vaga a mais', async () => {
    const f = await setup()
    const held = await f.hold()
    const fulfillment = new WorkshopTicketFulfillment({ live: f.live })
    const command = (resources: unknown[]): ComponentFulfillmentCommand =>
      ({
        operationId: randomUUID(),
        orderId: randomUUID(),
        componentId: randomUUID(),
        generation: 1,
        snapshotSha256: 'a'.repeat(64),
        component: {
          duration: {
            kind: 'workshop_occurrences',
            offeringId: f.cohort.id,
            occurrenceIds: f.occurrenceIds,
            preparationStartsAt: '2026-11-07T12:00:00.000Z',
            continuationEndsAt: '2026-12-21T18:00:00.000Z',
            exportEndsAt: '2027-02-19T18:00:00.000Z',
          },
          delivery: { kind: 'resource_access', resources, profileCapacity: 1 },
        },
        beneficiary: { kind: 'family', familyId: randomUUID() },
      }) as unknown as ComponentFulfillmentCommand
    const participation = (occurrenceId: string, participantId = held.holdId) => ({
      kind: 'official_workshop_participation',
      occurrenceId,
      participantId,
    })
    expect(WorkshopTicketFulfillment.handles(command([]))).toBe(true)
    // Ingresso sem a vaga de cada encontro, ou com duas vagas: revisão.
    expect((await fulfillment.fulfill(command([participation(f.occurrenceIds[0]!)]))).status).toBe(
      'needs_review',
    )
    expect(
      (
        await fulfillment.fulfill(
          command([
            participation(f.occurrenceIds[0]!),
            participation(f.occurrenceIds[1]!, randomUUID()),
          ]),
        )
      ).status,
    ).toBe('needs_review')
    const ok = command(f.occurrenceIds.map((id) => participation(id)))
    const receipt = await fulfillment.fulfill(ok)
    expect(receipt).toMatchObject({ status: 'completed', operationId: ok.operationId })
    if (receipt.status !== 'completed') throw new Error('não entregou')
    expect(receipt.grantIds).toHaveLength(2)
    // Turma exclusiva sem a reserva do grupo nesta turma: revisão, nunca vaga.
    expect(
      (
        await fulfillment.fulfill(
          command([
            {
              kind: 'official_workshop_group',
              groupBookingId: randomUUID(),
              offeringId: f.cohort.id,
            },
          ]),
        )
      ).status,
    ).toBe('needs_review')
  })
})
