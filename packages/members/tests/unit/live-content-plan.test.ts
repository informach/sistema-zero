import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import { LiveService } from '../../src/application/live/live.service'
import { LiveAccessError, LiveNotFoundError } from '../../src/domain/live/live.errors'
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
const outsider: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Eva', staff: true }
const startsAt = '2026-11-07T17:00:00.000Z'
const endsAt = '2026-11-07T18:00:00.000Z'
const later = { startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' }
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )

async function setup() {
  let now = new Date(startsAt)
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course, lessons } = courses.add({ lessons: 2, sections: 3, audience: 'kids' })
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    { mediaReady: true, courses },
  )
  const base = {
    title: 'Turma de sábado',
    timeZone: 'America/Sao_Paulo',
    capacity: 8,
    accessDays: 30,
    teacherIds: [ana.id],
  }
  return {
    live,
    repository,
    courses,
    course,
    lessons,
    base,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('plano de conteúdo por encontro (proposta Família, Etapa 4, decisão 3)', () => {
  test('sem escolha, cada encontro fixa todas as partes publicadas, obrigatórias, com a revisão', async () => {
    const f = await setup()
    const { sessions } = await f.live.createCohort(admin, f.course.id, {
      ...f.base,
      schedule: [{ startsAt, endsAt }, later],
    })
    for (const [order, session] of sessions.entries()) {
      const published = f.courses.sections.get(f.lessons[order]!.id)!
      expect(session.contentPlan).toEqual({
        lessonId: published.lessonId,
        structureRevision: published.structureRevision,
        parts: published.sectionIds.map((sectionId, index) => ({
          sectionId,
          title: `Parte ${index + 1}`,
          purpose: 'required',
        })),
        pinnedAt: startsAt,
      })
    }
  })

  test('o recorte do encontro: partes escolhidas na ordem da publicação, com a finalidade', async () => {
    const f = await setup()
    const [first, second, third] = f.lessons[0]!.sectionIds as [string, string, string]
    const { sessions } = await f.live.createCohort(admin, f.course.id, {
      ...f.base,
      schedule: [
        {
          startsAt,
          endsAt,
          parts: [
            { sectionId: third, purpose: 'enrichment' },
            { sectionId: first, purpose: 'required' },
          ],
        },
        later,
      ],
    })
    expect(sessions[0]!.contentPlan?.parts.map((part) => [part.sectionId, part.purpose])).toEqual([
      [first, 'required'],
      [third, 'enrichment'],
    ])
    expect(sessions[0]!.contentPlan?.parts.some((part) => part.sectionId === second)).toBe(false)
  })

  test('recusa recorte sem parte obrigatória, com parte de fora ou repetida', async () => {
    const f = await setup()
    const [first] = f.lessons[0]!.sectionIds as [string]
    for (const parts of [
      [{ sectionId: first, purpose: 'enrichment' as const }],
      [{ sectionId: randomUUID(), purpose: 'required' as const }],
      [
        { sectionId: first, purpose: 'required' as const },
        { sectionId: first, purpose: 'enrichment' as const },
      ],
      [],
    ]) {
      const refused = await rejection(
        f.live.createCohort(admin, f.course.id, {
          ...f.base,
          schedule: [{ startsAt, endsAt, parts }, later],
        }),
      )
      expect(refused).toBeInstanceOf(ValidationError)
    }
  })

  test('a reposição do encontro mantém o plano (mesma unidade, outra data)', async () => {
    const f = await setup()
    const { sessions } = await f.live.createCohort(admin, f.course.id, {
      ...f.base,
      schedule: [{ startsAt, endsAt }, later],
    })
    const session = sessions[0]!
    const before = session.contentPlan
    await f.live.updateCohort(admin, session.cohortId, { status: 'open' })
    const room = await f.live.room(ana, session.id)
    const cancelled = await f.live.control(ana, session.id, room.occurrence!.version, {
      kind: 'cancel',
    })
    const replacement = await f.live.replaceOccurrence(ana, session.id, {
      expectedVersion: cancelled.occurrence!.version,
      startsAt: '2026-11-08T17:00:00.000Z',
      endsAt: '2026-11-08T18:00:00.000Z',
    })
    expect(replacement.state).toBe('scheduled')
    expect((await f.live.contentPlan(admin, session.id)).plan).toEqual(before!)
  })

  test('a equipe vê o plano e a aula de agora; publicar de novo marca como desatualizado', async () => {
    const f = await setup()
    const { sessions } = await f.live.createCohort(admin, f.course.id, {
      ...f.base,
      schedule: [{ startsAt, endsAt }, later],
    })
    const session = sessions[1]!
    const read = await f.live.contentPlan(ana, session.id)
    expect(read.stale).toBe(false)
    expect(read.published?.sections).toHaveLength(3)
    // Quem não é da turma não lê o plano.
    expect(await rejection(f.live.contentPlan(outsider, session.id))).toBeInstanceOf(
      LiveNotFoundError,
    )
    f.courses.sections.get(f.lessons[1]!.id)!.structureRevision = randomUUID()
    expect((await f.live.contentPlan(ana, session.id)).stale).toBe(true)
  })

  test('revisão explícita: só a administração, fixa a publicação de agora e é auditada', async () => {
    const f = await setup()
    const { cohort, sessions } = await f.live.createCohort(admin, f.course.id, {
      ...f.base,
      schedule: [{ startsAt, endsAt }, later],
    })
    const session = sessions[1]!
    const lesson = f.courses.sections.get(f.lessons[1]!.id)!
    const added = randomUUID()
    lesson.sectionIds.push(added)
    lesson.sectionTitles.push('Desafio extra')
    lesson.structureRevision = randomUUID()
    expect(await rejection(f.live.setContentPlan(ana, session.id, null))).toBeInstanceOf(
      LiveAccessError,
    )
    const revised = await f.live.setContentPlan(admin, session.id, [
      { sectionId: lesson.sectionIds[0]!, purpose: 'required' },
      { sectionId: added, purpose: 'enrichment' },
    ])
    expect(revised.plan.structureRevision).toBe(lesson.structureRevision)
    expect(revised.plan.parts.map((part) => part.title)).toEqual(['Parte 1', 'Desafio extra'])
    const read = await f.live.contentPlan(admin, session.id)
    expect(read.stale).toBe(false)
    expect(read.plan).toEqual(revised.plan)
    expect(cohort.id).toBeTruthy()
    expect(f.repository.auditLog.map((item) => item.action)).toContain('session.content-plan')
  })

  test('aula fora do ar não fixa plano novo', async () => {
    const f = await setup()
    f.courses.sections.get(f.lessons[0]!.id)!.published = false
    expect(
      await rejection(
        f.live.createCohort(admin, f.course.id, {
          ...f.base,
          schedule: [{ startsAt, endsAt }, later],
        }),
      ),
    ).toBeInstanceOf(ValidationError)
  })

  test('o aviso de plano desatualizado chega à sala da professora', async () => {
    const f = await setup()
    const { cohort, sessions } = await f.live.createCohort(admin, f.course.id, {
      ...f.base,
      schedule: [{ startsAt, endsAt }, later],
    })
    expect(cohort.id).toBeTruthy()
    await f.live.updateCohort(admin, cohort.id, { status: 'open' })
    expect((await f.live.room(ana, sessions[0]!.id)).contentPlanStale).toBe(false)
    f.courses.sections.get(f.lessons[0]!.id)!.structureRevision = randomUUID()
    // A sala usa o cache curto das partes publicadas (30 s): o aviso chega na próxima leitura.
    f.setTime('2026-11-07T17:00:31.000Z')
    expect((await f.live.room(ana, sessions[0]!.id)).contentPlanStale).toBe(true)
  })
})
