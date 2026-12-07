import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LiveService } from '../../src/application/live/live.service'
import { LiveConflictError } from '../../src/domain/live/live.errors'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

// Técnica 08, seção 11: a turma vendida com mínimo forma, confirma ou é cancelada no prazo.

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const family = () => ({ accountId: randomUUID(), learnerId: randomUUID() })
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )
/** 72 horas antes do primeiro encontro (14/11, 17h UTC). */
const DECISION_AT = '2026-11-11T17:00:00.000Z'
/** O prazo mais a folga de 10 minutos para os pagamentos que estão chegando. */
const SETTLED_AT = '2026-11-11T17:10:00.000Z'

async function setup(minimumPaidSeats: number | null = 2) {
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
    capacity: 4,
    accessDays: 30,
    teacherIds: [ana.id],
    sale: { occurrencePriceCents: 8990, ...(minimumPaidSeats ? { minimumPaidSeats } : {}) },
    schedule: [
      { startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' },
      { startsAt: '2026-11-21T17:00:00.000Z', endsAt: '2026-11-21T18:00:00.000Z' },
    ],
  })
  await live.updateCohort(admin, cohort.id, { status: 'open' })
  const occurrenceIds = sessions.map((session) => session.occurrenceId)
  const hold = (who = family()) =>
    live.holdSeat({ operationId: randomUUID(), cohortId: cohort.id, ...who, holdMs: 30 * 60_000 })
  const pay = async (who = family()) => {
    const held = await hold(who)
    const purchase = {
      orderId: randomUUID(),
      componentId: randomUUID(),
      operationId: randomUUID(),
      generation: 1,
      continuationEndsAt: '2026-12-21T18:00:00.000Z',
      exportEndsAt: '2027-02-19T18:00:00.000Z',
    }
    const result = await live.confirmPurchasedSeat({
      holdId: held.holdId,
      cohortId: cohort.id,
      occurrenceIds,
      purchase,
    })
    expect(result.kind).toBe('confirmed')
    return { ...held, purchase }
  }
  const stored = async () => {
    const found = await repository.findCohort(cohort.id)
    if (!found) throw new Error('turma sumiu')
    return found
  }
  return {
    live,
    repository,
    cohort,
    hold,
    pay,
    stored,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('formação da turma oficial com mínimo de crianças pagas', () => {
  test('confirma ao juntar o mínimo de pagas; depois do prazo a turma confirmada segue vendendo', async () => {
    const f = await setup(2)
    await f.pay()
    // A reserva leva o mínimo e o prazo para o texto do ingresso.
    expect((await f.hold()).formation).toEqual({ minimumPaidSeats: 2, decisionAt: DECISION_AT })
    // Uma paga e uma reserva: a reserva não conta.
    expect(await f.live.reconcileFormations()).toBe(0)
    expect((await f.stored()).cohort.formation).toBeUndefined()
    await f.pay()
    expect(await f.live.reconcileFormations()).toBe(1)
    expect((await f.stored()).cohort.formation).toMatchObject({ state: 'confirmed', paidSeats: 2 })
    expect(await f.live.reconcileFormations()).toBe(0)
    f.setTime('2026-11-12T12:00:00.000Z')
    expect((await f.hold()).status).toBe('held')
  })

  test('no prazo sem o mínimo: cancela, libera as reservas, cancela os encontros e mantém as pagas', async () => {
    const f = await setup(3)
    const paid = await f.pay()
    const held = await f.hold()
    // A reserva feita perto do prazo vence nele, não 30 minutos depois.
    f.setTime('2026-11-11T16:45:00.000Z')
    expect((await f.hold()).expiresAt).toBe(DECISION_AT)
    // No prazo, ainda espera os pagamentos que estão chegando.
    f.setTime(DECISION_AT)
    expect(await f.live.reconcileFormations()).toBe(0)
    f.setTime(SETTLED_AT)
    expect(await f.live.reconcileFormations()).toBe(1)
    const after = await f.stored()
    expect(after.cohort.formation).toMatchObject({
      state: 'canceled',
      decidedAt: SETTLED_AT,
      paidSeats: 1,
    })
    expect(after.enrollments.find((item) => item.id === held.holdId)?.status).toBe('released')
    expect(after.enrollments.find((item) => item.id === paid.holdId)?.status).toBe('active')
    expect(after.occurrences.every((item) => item.state === 'cancelled')).toBe(true)
    const refused = await rejection(f.hold())
    expect(refused).toBeInstanceOf(LiveConflictError)
    expect((refused as Error).message).toBe(
      'Esta turma foi cancelada por não juntar o mínimo de crianças.',
    )
    // A compra paga vai para o funil devolver; a reserva liberada, não.
    expect(await f.live.canceledPurchases()).toEqual({
      purchases: [
        {
          cohortId: f.cohort.id,
          orderId: paid.purchase.orderId,
          componentId: paid.purchase.componentId,
          canceledAt: SETTLED_AT,
        },
      ],
    })
    // Depois de 60 dias a lista não traz mais a turma.
    f.setTime('2027-01-11T17:00:00.000Z')
    expect(await f.live.canceledPurchases()).toEqual({ purchases: [] })
  })

  test('formando depois do prazo não vende, mesmo antes de a varredura decidir', async () => {
    const f = await setup(2)
    f.setTime('2026-11-12T12:00:00.000Z')
    const refused = await rejection(f.hold())
    expect(refused).toBeInstanceOf(LiveConflictError)
    expect((refused as Error).message).toContain('O prazo para formar esta turma acabou')
  })

  test('turma sem mínimo não passa pela formação', async () => {
    const f = await setup(null)
    expect(await f.repository.cohortsForming()).toEqual([])
    f.setTime(SETTLED_AT)
    expect(await f.live.reconcileFormations()).toBe(0)
    expect((await f.hold()).status).toBe('held')
  })

  test('o mínimo só muda antes de vender; a cancelada não volta à venda sem ele', async () => {
    const f = await setup(null)
    await f.pay()
    // Turma vendida sem a regra: pôr um mínimo agora a cancelaria.
    expect(
      await rejection(
        f.live.updateCohort(admin, f.cohort.id, {
          sale: { occurrencePriceCents: 8990, minimumPaidSeats: 5 },
        }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    const g = await setup(2)
    g.setTime(SETTLED_AT)
    expect(await g.live.reconcileFormations()).toBe(1)
    expect(
      await rejection(
        g.live.updateCohort(admin, g.cohort.id, { sale: { occurrencePriceCents: 8990 } }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    expect(await rejection(g.hold())).toBeInstanceOf(LiveConflictError)
  })

  test('o pagamento que chega depois do cancelamento vai para revisão, sem virar vaga', async () => {
    const f = await setup(3)
    const held = await f.hold()
    f.setTime(SETTLED_AT)
    expect(await f.live.reconcileFormations()).toBe(1)
    const result = await f.live.confirmPurchasedSeat({
      holdId: held.holdId,
      cohortId: f.cohort.id,
      occurrenceIds: (await f.stored()).sessions.map((session) => session.occurrenceId),
      purchase: {
        orderId: randomUUID(),
        componentId: randomUUID(),
        operationId: randomUUID(),
        generation: 1,
        continuationEndsAt: '2026-12-21T18:00:00.000Z',
        exportEndsAt: '2027-02-19T18:00:00.000Z',
      },
    })
    expect(result).toEqual({
      kind: 'review',
      reason:
        'A turma foi cancelada por não juntar o mínimo de crianças: o valor volta ao pagador.',
    })
    expect((await f.stored()).enrollments.find((item) => item.id === held.holdId)?.status).not.toBe(
      'active',
    )
  })
})
