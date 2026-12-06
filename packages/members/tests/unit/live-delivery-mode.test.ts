import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type { LiveCreateCohort } from '@sistemazero/core/live'
import { LiveService } from '../../src/application/live/live.service'
import { LiveConflictError, LiveUnavailableError } from '../../src/domain/live/live.errors'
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
const bia: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Bia', staff: false }
const device = randomUUID()
const startsAt = '2026-11-07T17:00:00.000Z'
const endsAt = '2026-11-07T18:00:00.000Z'
const base: LiveCreateCohort = {
  title: 'Turma de sábado',
  timeZone: 'America/Sao_Paulo',
  capacity: 8,
  accessDays: 30,
  teacherIds: [ana.id],
  schedule: [{ startsAt, endsAt }],
}

/** A cohort with the child admitted; `mediaReady: false` = the broadcast was never verified. */
async function setup(input: Partial<LiveCreateCohort>, mediaReady = false) {
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 2, audience: 'kids' })
  const live = new LiveService(
    repository,
    () => new Date(startsAt),
    { assertOwnership: async () => ({ name: 'Bia' }) },
    { mediaReady, courses },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, { ...base, ...input })
  await live.updateCohort(admin, cohort.id, { status: 'open' })
  await live.enroll(admin, cohort.id, {
    accountId: bia.accountId,
    learnerId: bia.id,
    learnerName: bia.name,
  })
  const session = sessions[0]!
  await live.control(ana, session.id, undefined, { kind: 'open-lobby' })
  await live.join(bia, session.id, { deviceId: device, takeover: false })
  await live.control(ana, session.id, undefined, { kind: 'admit', learnerId: bia.id })
  return { live, cohort, session, course, courses }
}

describe('turma presencial e capacidade por modalidade (proposta Família, Etapa 4)', () => {
  test('sem modalidade a turma é online; a modalidade fica gravada', async () => {
    const online = await setup({})
    expect(online.cohort.deliveryMode).toBe('online_live')
    const onsite = await setup({ deliveryMode: 'onsite', capacity: 20 })
    expect(onsite.cohort).toMatchObject({ deliveryMode: 'onsite', capacity: 20 })
  })

  test('a capacidade respeita o teto de cada modalidade', async () => {
    const f = await setup({})
    const create = (input: Partial<LiveCreateCohort>) =>
      f.live.createCohort(admin, f.course.id, { ...base, ...input }).then(
        () => null,
        (error) => error,
      )
    const online = await create({ capacity: 9 })
    expect(online).toBeInstanceOf(ValidationError)
    expect(online.message).toBe('Uma turma online tem de 1 a 8 participantes.')
    const onsite = await create({ deliveryMode: 'onsite', capacity: 21 })
    expect(onsite.message).toBe('Uma turma presencial tem de 1 a 20 participantes.')
    expect(await create({ capacity: 0 })).toBeInstanceOf(ValidationError)
    const mode = await create({ deliveryMode: 'hybrid' as never })
    expect(mode.message).toBe('Escolha se a turma é online ao vivo ou presencial.')
  })

  test('a online ainda espera a verificação da transmissão para começar', async () => {
    const f = await setup({})
    const refused = await f.live.control(ana, f.session.id, undefined, { kind: 'start' }).then(
      () => null,
      (error) => error,
    )
    expect(refused).toBeInstanceOf(LiveUnavailableError)
  })

  test('a presencial começa sem mídia e nunca oferece transmissão, voz ou câmera', async () => {
    const f = await setup({ deliveryMode: 'onsite', capacity: 12 })
    const started = await f.live.control(ana, f.session.id, undefined, { kind: 'start' })
    expect(started.occurrence?.state).toBe('live')
    expect(started.mediaReady).toBe(false)

    const room = await f.live.room(bia, f.session.id)
    expect(room.access.canOpen).toBe(true)
    expect(room.access.canJoinMedia).toBe(false)
    expect(room.mediaReady).toBe(false)

    const media = await f.live.authorizeMedia(bia, started.occurrence!.id, device).then(
      () => null,
      (error) => error,
    )
    expect(media).toBeInstanceOf(LiveUnavailableError)
    expect(media.message).toBe('Encontro presencial não tem transmissão.')

    for (const command of [
      { kind: 'speaking-mode', mode: 'open' },
      { kind: 'mute', learnerId: null },
      { kind: 'grant-turn', learnerId: bia.id },
      { kind: 'lock-camera', learnerId: null },
    ] as const) {
      const error = await f.live.control(ana, f.session.id, undefined, command).then(
        () => null,
        (e) => e,
      )
      expect(error).toBeInstanceOf(LiveConflictError)
    }
    // The content of the encounter is still conducted (parts and chat).
    const chat = await f.live.control(ana, f.session.id, undefined, {
      kind: 'chat',
      enabled: false,
    })
    expect(chat.occurrence?.chatEnabled).toBe(false)
  })

  test('a mídia verificada não abre a transmissão da presencial', async () => {
    const f = await setup({ deliveryMode: 'onsite' }, true)
    const started = await f.live.control(ana, f.session.id, undefined, { kind: 'start' })
    expect(started.mediaReady).toBe(false)
    const room = await f.live.room(bia, f.session.id)
    expect(room.access.canJoinMedia).toBe(false)
  })
})

test('turma presencial exige as ferramentas do curso qualificadas no tablet (Etapa 4)', async () => {
  const { LiveService } = await import('../../src/application/live/live.service')
  const { InMemoryLiveCourses, InMemoryLiveRepository } = await import('../fakes/live-in-memory')
  const { LiveConflictError } = await import('../../src/domain/live/live.errors')
  const { liveQualificationMatrix } = await import('@sistemazero/core/live')
  const actor = {
    id: crypto.randomUUID(),
    accountId: crypto.randomUUID(),
    name: 'Ana',
    staff: true,
    admin: true,
  }
  let checked: string[] = []
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1 })
  const live = new LiveService(
    new InMemoryLiveRepository(),
    () => new Date('2026-11-07T12:00:00.000Z'),
    { assertOwnership: async () => ({ name: 'Bia' }) },
    {
      mediaReady: true,
      courses,
      qualification: { forCourse: async () => liveQualificationMatrix(['studio'], checked) },
    },
  )
  const input = {
    title: 'Presencial',
    timeZone: 'America/Sao_Paulo',
    capacity: 20,
    accessDays: 30,
    teacherIds: [actor.id],
    deliveryMode: 'onsite' as const,
    schedule: [{ startsAt: '2026-11-14T17:00:00.000Z', endsAt: '2026-11-14T18:00:00.000Z' }],
  }
  await expect(live.createCohort(actor, course.id, input)).rejects.toBeInstanceOf(LiveConflictError)
  // Online não depende do tablet.
  await live.createCohort(actor, course.id, { ...input, deliveryMode: 'online_live', capacity: 8 })
  checked = ['tablet_estudio']
  expect((await live.createCohort(actor, course.id, input)).cohort.deliveryMode).toBe('onsite')
})
