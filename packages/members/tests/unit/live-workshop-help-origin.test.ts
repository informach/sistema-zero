import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LiveService } from '../../src/application/live/live.service'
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
const bia = { id: randomUUID(), accountId: randomUUID() }
const startsAt = '2026-11-07T17:00:00.000Z'

async function setup() {
  let now = new Date(startsAt)
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 2 })
  const live = new LiveService(
    new InMemoryLiveRepository(),
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    { mediaReady: true, courses },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, {
    title: 'Turma de sábado',
    timeZone: 'America/Sao_Paulo',
    capacity: 8,
    accessDays: 30,
    teacherIds: [ana.id],
    schedule: [{ startsAt, endsAt: '2026-11-07T18:00:00.000Z' }],
  })
  return {
    live,
    cohort,
    session: sessions[0]!,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

test('ajuda de oficina: só com vaga e acesso atuais, para a equipe do encontro', async () => {
  const f = await setup()
  const occurrence = f.session.occurrenceId
  // Turma em rascunho não é origem.
  expect(await f.live.workshopHelpOrigin(bia.id, occurrence)).toBeNull()
  await f.live.updateCohort(admin, f.cohort.id, { status: 'open' })
  expect(await f.live.workshopHelpOrigin(bia.id, occurrence)).toBeNull()
  const seat = await f.live.enroll(admin, f.cohort.id, {
    accountId: bia.accountId,
    learnerId: bia.id,
    learnerName: 'Bia',
  })
  expect(await f.live.workshopHelpOrigin(bia.id, occurrence)).toEqual({
    educatorId: ana.id,
    // Oficina oficial: sem escola dona, a ajuda fica com o Sistema Zero.
    institutionId: null,
    courseId: f.cohort.courseId!,
    lessonId: f.session.lessonId!,
    title: 'Oficina · Turma de sábado',
  })
  // Encontro desconhecido, ou outra criança: não.
  expect(await f.live.workshopHelpOrigin(bia.id, randomUUID())).toBeNull()
  expect(await f.live.workshopHelpOrigin(randomUUID(), occurrence)).toBeNull()
  // Depois do prazo de acesso do encontro, a origem acaba.
  f.setTime('2026-12-08T00:00:00.000Z')
  expect(await f.live.workshopHelpOrigin(bia.id, occurrence)).toBeNull()
  f.setTime(startsAt)
  await f.live.revoke(admin, seat.id)
  expect(await f.live.workshopHelpOrigin(bia.id, occurrence)).toBeNull()
})
