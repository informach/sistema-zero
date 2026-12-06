import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { parseParentControlsPatch } from '@sistemazero/core/parent-controls'
import { LiveService } from '../../src/application/live/live.service'
import { LiveAccessError } from '../../src/domain/live/live.errors'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

const ana: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Ana',
  staff: true,
  admin: true,
}
const bia: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Bia', staff: false }
const startsAt = '2026-11-07T17:00:00.000Z'

async function setup(controls: { voice: boolean; chat: boolean }) {
  const reads: string[] = []
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 2 })
  const live = new LiveService(
    new InMemoryLiveRepository(),
    () => new Date(startsAt),
    { assertOwnership: async () => ({ name: 'Bia' }) },
    {
      mediaReady: true,
      courses,
      parentControls: {
        liveControls: async (learnerId) => {
          reads.push(learnerId)
          return controls
        },
      },
    },
  )
  const { cohort, sessions } = await live.createCohort(ana, course.id, {
    title: 'Turma',
    timeZone: 'America/Sao_Paulo',
    capacity: 8,
    accessDays: 30,
    teacherIds: [ana.id],
    schedule: [{ startsAt, endsAt: '2026-11-07T18:00:00.000Z' }],
  })
  await live.updateCohort(ana, cohort.id, { status: 'open' })
  await live.enroll(ana, cohort.id, {
    accountId: bia.accountId,
    learnerId: bia.id,
    learnerName: 'Bia',
  })
  const session = sessions[0]!
  await live.control(ana, session.id, undefined, { kind: 'start' })
  return { live, session, reads, controls }
}

test('as chaves novas dos pais passam pela régua do Core', () => {
  expect(parseParentControlsPatch({ liveVoice: false, liveChat: true })).toEqual({
    liveVoice: false,
    liveChat: true,
  })
  expect(parseParentControlsPatch({ liveVoice: 'não' })).toBeNull()
})

test('voz desligada pelo responsável: microfone trancado e a professora não libera', async () => {
  const f = await setup({ voice: false, chat: true })
  const device = randomUUID()
  await f.live.join(bia, f.session.id, { deviceId: device, takeover: false })
  await f.live.control(ana, f.session.id, undefined, { kind: 'admit', learnerId: bia.id })
  const room = await f.live.room(ana, f.session.id)
  expect(room.occurrence?.participants[0]).toMatchObject({
    microphoneLocked: true,
    parentVoiceOff: true,
  })
  await expect(
    f.live.control(ana, f.session.id, undefined, { kind: 'unlock-microphone', learnerId: bia.id }),
  ).rejects.toBeInstanceOf(LiveAccessError)
  await expect(
    f.live.control(ana, f.session.id, undefined, { kind: 'grant-turn', learnerId: bia.id }),
  ).rejects.toBeInstanceOf(LiveAccessError)
  // A professora nunca é consultada nas chaves dos pais.
  expect(f.reads).toEqual([bia.id])
  // O responsável liga de novo: na próxima entrada a trava do responsável sai.
  f.controls.voice = true
  await f.live.join(bia, f.session.id, { deviceId: device, takeover: false })
  expect((await f.live.room(ana, f.session.id)).occurrence?.participants[0]).toMatchObject({
    microphoneLocked: false,
    parentVoiceOff: false,
  })
})

test('chat desligado pelo responsável vale na hora, a cada mensagem', async () => {
  const f = await setup({ voice: true, chat: true })
  const device = randomUUID()
  await f.live.join(bia, f.session.id, { deviceId: device, takeover: false })
  await f.live.control(ana, f.session.id, undefined, { kind: 'admit', learnerId: bia.id })
  await f.live.chat(bia, f.session.id, device, 'oi turma')
  f.controls.chat = false
  await expect(f.live.chat(bia, f.session.id, device, 'de novo')).rejects.toThrow(
    'desligaram o chat',
  )
  // A professora continua escrevendo.
  await f.live.chat(ana, f.session.id, randomUUID(), 'Bom trabalho!')
})
