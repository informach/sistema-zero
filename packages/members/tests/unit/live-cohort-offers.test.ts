import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LiveService } from '../../src/application/live/live.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'
import { liveParentActor, liveParentAuthorityFixture } from '../fakes/live-parent-authority'

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const schedule = [
  { startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' },
  { startsAt: '2026-11-21T17:00:00.000Z', endsAt: '2026-11-21T18:00:00.000Z' },
]

async function setup() {
  let now = new Date('2026-11-07T12:00:00.000Z')
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 2, sections: 2, audience: 'kids' })
  const familyAccount = randomUUID()
  const parent = liveParentActor(familyAccount, randomUUID(), now)
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    {
      mediaReady: true,
      courses,
      parentAuthority: liveParentAuthorityFixture(
        () => now,
        new Map([[parent.id, parent.sessionId!]]),
        new Map([[familyAccount, new Set<string>()]]),
      ),
    },
  )
  const cohort = async (
    sale: { occurrencePriceCents: number; minimumPaidSeats?: number } | null,
    capacity = 2,
  ) => {
    const created = await live.createCohort(admin, course.id, {
      title: sale ? 'Turma à venda' : 'Turma da equipe',
      timeZone: 'America/Sao_Paulo',
      capacity,
      accessDays: 30,
      teacherIds: [ana.id],
      ...(sale ? { sale } : {}),
      schedule,
    })
    await live.updateCohort(admin, created.cohort.id, { status: 'open' })
    return created.cohort
  }
  return {
    live,
    parent,
    cohort,
    /** A sessão do responsável é renovada a cada leitura (vale 1 h a partir do relógio). */
    parentNow: () => liveParentActor(familyAccount, parent.sessionId!, now),
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('turmas à venda na vitrine da família (Etapa 4)', () => {
  test('a turma com mínimo mostra o prazo de decisão e sai da vitrine depois dele sem confirmar', async () => {
    const f = await setup()
    const forming = await f.cohort({ occurrencePriceCents: 8990, minimumPaidSeats: 3 })
    const [offer] = (await f.live.catalog(f.parentNow(), 'parents')).offers ?? []
    expect(offer).toMatchObject({
      cohortId: forming.id,
      formation: {
        state: 'forming',
        minimumPaidSeats: 3,
        decisionAt: '2026-11-11T17:00:00.000Z',
        paidSeats: 0,
      },
    })
    f.setTime('2026-11-11T17:00:00.000Z')
    expect((await f.live.catalog(f.parentNow(), 'parents')).offers).toEqual([])
  })

  test('a turma aberta à venda aparece com os encontros e o preço, fora da agenda', async () => {
    const f = await setup()
    const onSale = await f.cohort({ occurrencePriceCents: 8990 })
    await f.cohort(null)
    const view = await f.live.catalog(f.parent, 'parents')
    expect(view.offers).toEqual([
      {
        cohortId: onSale.id,
        title: 'Turma à venda',
        courseTitle: expect.any(String),
        timeZone: 'America/Sao_Paulo',
        deliveryMode: 'online_live',
        occurrencePriceCents: 8990,
        groupOccurrencePriceCents: null,
        capacity: 2,
        empty: true,
        occurrences: schedule,
        full: false,
        // Realizador (12/12/2026): a faixa do curso da turma; sem faixa, para todas as idades.
        ageBand: null,
      },
    ])
    // A agenda continua só de quem tem vaga.
    expect(view.sessions).toEqual([])
  })

  test('com as vagas reservadas a turma aparece cheia; começada, sai da vitrine', async () => {
    const f = await setup()
    const onSale = await f.cohort({ occurrencePriceCents: 8990 }, 1)
    await f.live.holdSeat({
      operationId: randomUUID(),
      cohortId: onSale.id,
      accountId: randomUUID(),
      learnerId: randomUUID(),
    })
    expect((await f.live.catalog(f.parent, 'parents')).offers?.[0]?.full).toBe(true)
    f.setTime('2026-11-21T17:30:00.000Z')
    expect((await f.live.catalog(f.parentNow(), 'parents')).offers).toEqual([])
  })

  test('o aluno e a equipe não recebem a lista de turmas à venda', async () => {
    const f = await setup()
    await f.cohort({ occurrencePriceCents: 8990 })
    expect((await f.live.catalog(admin, 'admin')).offers).toBeUndefined()
  })
})
