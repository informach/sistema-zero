import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LiveService } from '../../src/application/live/live.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'

/**
 * Oficinas da escola E-10: a sala de aula online de 40 alunos, no serviço (o repositório em memória
 * conta leituras e gravações). Prova o que o código decide: 40 entram, a professora vê os 40, cada
 * aluno vê só a si mesmo, o batimento sem novidade não regrava a ocorrência e a presença vai na
 * linha pequena. NÃO é a medição de 40 conexões de verdade (rede da escola, SFU, aparelhos): essa
 * fica para a homologação.
 */
const ESCOLA = randomUUID()
const PAULA = randomUUID()
const ALUNOS = Array.from({ length: 40 }, () => randomUUID())

async function setup() {
  let now = new Date('2027-03-10T15:55:00.000Z')
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 3, audience: 'kids' })
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Criança' }) },
    {
      mediaReady: true,
      courses,
      schoolSeats: { seatInstitutions: async () => [ESCOLA] },
      schoolAuthority: { allows: async () => true },
    },
  )
  const root = randomUUID()
  const result = await live.materializeSchoolWorkshop({
    institutionId: ESCOLA,
    classId: randomUUID(),
    offeringId: randomUUID(),
    rootScheduleId: root,
    scheduleId: root,
    scheduleVersion: 1,
    courseId: course.id,
    title: 'Sala de aula online',
    format: 'classroom',
    conductors: [
      { userId: PAULA, name: 'Paula', role: 'professor', actions: ['conduct', 'assist'] },
    ],
    encounters: [
      {
        lessonId: course.lessons[0]!.id,
        startsAt: '2027-03-10T16:00:00.000Z',
        endsAt: '2027-03-10T17:00:00.000Z',
      },
    ],
    participants: ALUNOS.map((profileId, index) => ({ profileId, name: `Aluno ${index + 1}` })),
  })
  if (result.kind !== 'materialized') throw new Error('materializar')
  const sessionId = result.sessions[0]!.sessionId
  const paula = await live.qualifySchoolEducator(
    {
      id: PAULA,
      accountId: PAULA,
      name: 'Paula',
      staff: false,
      schoolStaffInstitutionIds: [ESCOLA],
    },
    sessionId,
    ['conduct'],
  )
  const aluno = (id: string): LiveActor => ({ id, accountId: id, name: 'Aluno', staff: false })
  const devices = new Map(ALUNOS.map((id) => [id, randomUUID()]))
  return {
    live,
    repository,
    sessionId,
    paula,
    aluno,
    devices,
    advance: (ms: number) => {
      now = new Date(now.getTime() + ms)
    },
  }
}

describe('E-10: a sala de aula online da escola com 40 alunos', () => {
  test('40 entram ao mesmo tempo; a professora vê os 40 e cada aluno só a si mesmo', async () => {
    const f = await setup()
    const versao = async () => (await f.live.room(f.paula, f.sessionId)).occurrence?.version
    await f.live.control(f.paula, f.sessionId, await versao(), { kind: 'open-lobby' })
    await Promise.all(
      ALUNOS.map((id) =>
        f.live.join(f.aluno(id), f.sessionId, { deviceId: f.devices.get(id)!, takeover: false }),
      ),
    )
    await f.live.control(f.paula, f.sessionId, undefined, { kind: 'admit-all' })
    f.advance(5 * 60_000)
    await f.live.control(f.paula, f.sessionId, await versao(), { kind: 'start' })
    const sala = await f.live.room(f.paula, f.sessionId)
    expect(sala.occurrence?.participants).toHaveLength(40)
    expect(sala.occurrence?.participants.every((item) => item.admission === 'admitted')).toBe(true)
    expect(sala.occurrence?.participants.every((item) => item.cameraLocked)).toBe(true)
    const oitavo = ALUNOS[7]
    if (oitavo === undefined) throw new Error('o oitavo aluno')
    const deUm = await f.live.room(f.aluno(oitavo), f.sessionId)
    expect(deUm.occurrence?.participants.map((item) => item.learnerId)).toEqual([oitavo])
  })

  test('40 batimentos por rodada: só a novidade regrava; a presença vai na linha pequena', async () => {
    const f = await setup()
    const versao = async () => (await f.live.room(f.paula, f.sessionId)).occurrence?.version
    await f.live.control(f.paula, f.sessionId, await versao(), { kind: 'open-lobby' })
    for (const id of ALUNOS)
      await f.live.join(f.aluno(id), f.sessionId, { deviceId: f.devices.get(id)!, takeover: false })
    await f.live.control(f.paula, f.sessionId, undefined, { kind: 'admit-all' })
    f.advance(5 * 60_000)
    await f.live.control(f.paula, f.sessionId, await versao(), { kind: 'start' })
    const report = { stepId: null, saveState: 'saved' as const }
    // A primeira rodada é novidade (a atividade de cada um): 40 gravações da ocorrência.
    let writes = f.repository.reads.occurrenceWrites
    await Promise.all(
      ALUNOS.map((id) => f.live.heartbeat(f.aluno(id), f.sessionId, f.devices.get(id)!, report)),
    )
    expect(f.repository.reads.occurrenceWrites).toBe(writes + 40)
    // As rodadas seguintes, sem novidade: nenhuma gravação da ocorrência, só a presença.
    writes = f.repository.reads.occurrenceWrites
    const presence = f.repository.reads.presenceWrites
    const cohortReads = f.repository.reads.cohort
    for (let round = 0; round < 3; round++) {
      f.advance(5_000)
      await Promise.all([
        ...ALUNOS.map((id) =>
          f.live.heartbeat(f.aluno(id), f.sessionId, f.devices.get(id)!, report),
        ),
        f.live.heartbeat(f.paula, f.sessionId, randomUUID()),
      ])
    }
    expect(f.repository.reads.occurrenceWrites).toBe(writes)
    expect(f.repository.reads.presenceWrites).toBe(presence + 3 * 41)
    // Ninguém relê a turma inteira no batimento.
    expect(f.repository.reads.cohort).toBe(cohortReads)
  })
})
