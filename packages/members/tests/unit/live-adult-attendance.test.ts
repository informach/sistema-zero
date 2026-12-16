import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LiveService } from '../../src/application/live/live.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

/** Mesa da família, lote 4: "Você esteve" e "encontro N de M" na agenda do adulto. */
const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const startsAt = '2026-11-07T17:00:00.000Z'
const cohortInput = (teacherIds: string[]) => ({
  title: 'Turma de sábado',
  timeZone: 'America/Sao_Paulo',
  capacity: 8,
  accessDays: 30,
  teacherIds,
  schedule: [
    { startsAt, endsAt: '2026-11-07T18:00:00.000Z' },
    { startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' },
  ],
})

async function setup(audience: 'adult' | 'kids') {
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ audience, lessons: 2 })
  const adults = [randomUUID(), randomUUID()].map(
    (id): LiveActor => ({ id, accountId: id, name: 'Adulto', staff: false }),
  )
  const child: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Bia', staff: false }
  const live = new LiveService(
    repository,
    () => new Date(startsAt),
    { assertOwnership: async () => ({ name: 'Nome' }) },
    { courses, mediaReady: true },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, cohortInput([ana.id]))
  await live.updateCohort(admin, cohort.id, { status: 'open' })
  const seats = audience === 'adult' ? adults : [child]
  for (const person of seats)
    await live.enroll(admin, cohort.id, {
      accountId: person.accountId,
      learnerId: audience === 'adult' ? person.id : person.id,
      learnerName: person.name,
    })
  return { live, sessions, adults, child }
}

test('o adulto vê se esteve em cada encontro e a posição do encontro na turma', async () => {
  const { live, sessions, adults } = await setup('adult')
  const [present, absent] = adults as [LiveActor, LiveActor]
  const first = sessions[0]!
  // Antes de acontecer, ninguém sabe.
  const before = await live.catalog(present, 'learner')
  expect(before.sessions.map((s) => [s.encounterNumber, s.encounterCount, s.attended])).toEqual([
    [1, 2, null],
    [2, 2, null],
  ])
  await live.control(ana, first.id, undefined, { kind: 'start' })
  await live.join(present, first.id, { deviceId: randomUUID(), takeover: false })
  await live.control(ana, first.id, undefined, { kind: 'admit', learnerId: present.id })
  // Ao vivo: quem entrou já esteve; quem ainda não entrou, ainda não se sabe.
  expect((await live.catalog(present, 'learner')).sessions[0]?.attended).toBe(true)
  expect((await live.catalog(absent, 'learner')).sessions[0]?.attended).toBeNull()
  await live.control(ana, first.id, undefined, { kind: 'end' })
  const mine = (await live.catalog(present, 'learner')).sessions
  expect(mine.find((s) => s.id === first.id)?.attended).toBe(true)
  expect(mine.find((s) => s.id === sessions[1]!.id)?.attended).toBeNull()
  const theirs = (await live.catalog(absent, 'learner')).sessions
  expect(theirs.find((s) => s.id === first.id)?.attended).toBe(false)
  // A equipe vê a posição, nunca a presença de alguém no lugar dela.
  const team = (await live.catalog(admin, 'admin')).sessions
  expect(team.map((s) => [s.encounterNumber, s.encounterCount])).toEqual([
    [1, 2],
    [2, 2],
  ])
  expect(team.every((s) => !('attended' in s))).toBe(true)
})

test('a agenda da criança não ganha a presença; só a posição do encontro', async () => {
  const { live, child } = await setup('kids')
  const sessions = (await live.catalog(child, 'learner')).sessions
  expect(sessions).toHaveLength(2)
  expect(sessions.map((s) => s.encounterNumber)).toEqual([1, 2])
  expect(sessions.every((s) => !('attended' in s))).toBe(true)
})
