import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LiveSchoolWorkshopCommand } from '@sistemazero/core/live'
import { LiveService } from '../../src/application/live/live.service'
import { LiveNotFoundError, LiveUnavailableError } from '../../src/domain/live/live.errors'
import { schoolWorkshopCohortId } from '../../src/domain/live/school-workshop-cohort-id'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

// Oficinas da escola E-5: a agenda da escola vira uma turma do live, idempotente e reagendável.
const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ESCOLA = randomUUID()
const OUTRA_ESCOLA = randomUUID()
const PAULA = randomUUID()
const BIA = randomUUID()
const CAIO = randomUUID()
const DUDA = randomUUID()
const falha = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error: unknown) => error,
  )

function setup(options: { seats?: boolean } = {}) {
  let now = new Date('2027-03-01T12:00:00.000Z')
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 3, sections: 2, audience: 'kids' })
  // Bia e Duda têm a vaga da escola; o Caio, não.
  const vagas = new Map<string, string[]>([
    [BIA, [ESCOLA]],
    [DUDA, [ESCOLA]],
    [CAIO, []],
  ])
  const changed: string[] = []
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Criança' }) },
    {
      mediaReady: true,
      courses,
      onPermissionsChanged: async (id) => {
        changed.push(id)
      },
      ...(options.seats === false
        ? {}
        : {
            schoolSeats: {
              seatInstitutions: async (profileId: string) => vagas.get(profileId) ?? [],
            },
          }),
    },
  )
  const root = randomUUID()
  const command = (over: Partial<LiveSchoolWorkshopCommand> = {}): LiveSchoolWorkshopCommand => ({
    institutionId: ESCOLA,
    classId: randomUUID(),
    offeringId: randomUUID(),
    rootScheduleId: root,
    scheduleId: root,
    scheduleVersion: 1,
    courseId: course.id,
    title: 'Jogos do 5º ano',
    format: 'onsite',
    conductors: [
      { userId: PAULA, name: 'Paula', role: 'professor', actions: ['conduct', 'assist'] },
    ],
    encounters: [
      {
        lessonId: course.lessons[0]!.id,
        startsAt: '2027-03-10T16:00:00.000Z',
        endsAt: '2027-03-10T17:00:00.000Z',
      },
      {
        lessonId: course.lessons[2]!.id,
        startsAt: '2027-03-17T16:00:00.000Z',
        endsAt: '2027-03-17T17:00:00.000Z',
      },
    ],
    participants: [
      { profileId: BIA, name: 'Bia' },
      { profileId: CAIO, name: 'Caio' },
    ],
    ...over,
  })
  return {
    live,
    repository,
    course,
    courses,
    command,
    root,
    changed,
    vagas,
    setTime: (value: string) => {
      now = new Date(value)
    },
  }
}

describe('E-5: a turma da oficina da escola no live', () => {
  test('materializa com dono, encontros do recorte, escopo de quem conduz e só quem tem a vaga', async () => {
    const f = setup()
    const result = await f.live.materializeSchoolWorkshop(f.command())
    const cohortId = schoolWorkshopCohortId(ESCOLA, f.root)
    expect(result).toEqual({
      kind: 'materialized',
      cohortId,
      excluded: [{ profileId: CAIO, reason: 'sem_vaga' }],
    })
    const stored = await f.repository.findCohort(cohortId)
    expect(stored?.cohort).toMatchObject({
      status: 'open',
      deliveryMode: 'onsite',
      capacity: 40,
      teacherIds: [PAULA],
      owner: { kind: 'institution', institutionId: ESCOLA, scheduleVersion: 1, format: 'onsite' },
    })
    expect(stored?.cohort.educatorScopes?.[PAULA]).toMatchObject({
      role: 'professor',
      actions: ['conduct', 'assist'],
    })
    expect(stored?.sessions.map((session) => session.lessonId)).toEqual([
      f.course.lessons[0]!.id,
      f.course.lessons[2]!.id,
    ])
    expect(stored?.sessions.every((session) => session.contentPlan)).toBe(true)
    expect(stored?.enrollments).toEqual([
      expect.objectContaining({
        accountId: ESCOLA,
        learnerId: BIA,
        status: 'active',
        source: 'institution',
      }),
    ])
    expect(stored?.grants).toHaveLength(2)
    // Repetir o mesmo comando devolve a mesma turma, sem duplicar.
    expect((await f.live.materializeSchoolWorkshop(f.command())).kind).toBe('materialized')
    expect((await f.repository.findCohort(cohortId))?.enrollments).toHaveLength(1)
  })

  test('quem conduz já ocupado em outra turma no horário: recusa sem dizer qual', async () => {
    const f = setup()
    const { course } = f.courses.add({ lessons: 1, audience: 'kids' })
    await f.live.createCohort(admin, course.id, {
      title: 'Oficina oficial',
      timeZone: 'America/Sao_Paulo',
      capacity: 6,
      accessDays: 30,
      teacherIds: [PAULA],
      schedule: [{ startsAt: '2027-03-10T16:30:00.000Z', endsAt: '2027-03-10T17:30:00.000Z' }],
    })
    const result = await f.live.materializeSchoolWorkshop(f.command())
    expect(result).toEqual({
      kind: 'refused',
      reason: 'Uma das pessoas que conduzem já tem outro compromisso neste horário.',
    })
    expect(JSON.stringify(result)).not.toContain('oficial')
  })

  test('reagendar muda as datas da MESMA turma e acerta os alunos; versão velha é recusada', async () => {
    const f = setup()
    const first = await f.live.materializeSchoolWorkshop(f.command())
    if (first.kind !== 'materialized') throw new Error('materializar')
    const before = await f.repository.findCohort(first.cohortId)
    const segunda = randomUUID()
    const result = await f.live.materializeSchoolWorkshop(
      f.command({
        scheduleId: segunda,
        scheduleVersion: 2,
        encounters: [
          {
            lessonId: f.course.lessons[0]!.id,
            startsAt: '2027-03-11T16:00:00.000Z',
            endsAt: '2027-03-11T17:00:00.000Z',
          },
          {
            lessonId: f.course.lessons[2]!.id,
            startsAt: '2027-03-18T16:00:00.000Z',
            endsAt: '2027-03-18T17:00:00.000Z',
          },
        ],
        // A Bia saiu da turma da escola; a Duda chegou.
        participants: [{ profileId: DUDA, name: 'Duda' }],
      }),
    )
    expect(result).toEqual({ kind: 'materialized', cohortId: first.cohortId, excluded: [] })
    const after = await f.repository.findCohort(first.cohortId)
    expect(after?.sessions.map((session) => session.id)).toEqual(
      before?.sessions.map((session) => session.id),
    )
    expect(after?.sessions[0]?.startsAt).toBe('2027-03-11T16:00:00.000Z')
    expect(after?.cohort.owner).toMatchObject({ scheduleId: segunda, scheduleVersion: 2 })
    expect(
      after?.enrollments.map((enrollment) => [enrollment.learnerId, enrollment.status]),
    ).toEqual([
      [BIA, 'revoked'],
      [DUDA, 'active'],
    ])
    expect(f.changed.length).toBeGreaterThan(0)
    // A versão 1 de novo não desfaz o reagendamento.
    expect(
      await f.live.materializeSchoolWorkshop(
        f.command({ scheduleId: randomUUID(), scheduleVersion: 1 }),
      ),
    ).toEqual({ kind: 'refused', reason: 'Esta agenda já foi substituída por outra.' })
    // Depois do início, as datas não mudam por aqui.
    f.setTime('2027-03-11T16:30:00.000Z')
    expect(
      (
        await f.live.materializeSchoolWorkshop(
          f.command({ scheduleId: randomUUID(), scheduleVersion: 3 }),
        )
      ).kind,
    ).toBe('refused')
  })

  test('cancelar fecha a turma e tira as vagas; outra escola não alcança; sem a fonte das vagas, indisponível', async () => {
    const f = setup()
    const first = await f.live.materializeSchoolWorkshop(f.command())
    if (first.kind !== 'materialized') throw new Error('materializar')
    expect(
      await falha(
        f.live.cancelSchoolWorkshop({
          institutionId: OUTRA_ESCOLA,
          rootScheduleId: f.root,
          scheduleId: f.root,
        }),
      ),
    ).toBeInstanceOf(LiveNotFoundError)
    await f.live.cancelSchoolWorkshop({
      institutionId: ESCOLA,
      rootScheduleId: f.root,
      scheduleId: f.root,
    })
    const stored = await f.repository.findCohort(first.cohortId)
    expect(stored?.cohort.status).toBe('closed')
    expect(stored?.enrollments.every((enrollment) => enrollment.status === 'revoked')).toBe(true)
    expect(stored?.grants.every((grant) => grant.revokedAt !== null)).toBe(true)
    expect(
      await falha(setup({ seats: false }).live.materializeSchoolWorkshop(f.command())),
    ).toBeInstanceOf(LiveUnavailableError)
  })
})
