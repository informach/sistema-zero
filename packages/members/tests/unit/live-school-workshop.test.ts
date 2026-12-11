import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  LIVE_RECORDING_TERMS_VERSION,
  type LiveSchoolWorkshopCommand,
  liveRecordingConsentValid,
} from '@sistemazero/core/live'
import { LiveService } from '../../src/application/live/live.service'
import { SchoolWorkshopHelpService } from '../../src/application/support-routing/school-workshop-help.service'
import {
  LiveAccessError,
  LiveNotFoundError,
  LiveUnavailableError,
} from '../../src/domain/live/live.errors'
import { schoolWorkshopCohortId } from '../../src/domain/live/school-workshop-cohort-id'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import type {
  SchoolWorkshopHelpConversationRecord,
  SchoolWorkshopHelpConversations,
} from '../../src/domain/ports/school-workshop-help.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'
import { liveParentActor, liveParentAuthorityFixture } from '../fakes/live-parent-authority'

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

function setup(
  options: {
    seats?: boolean
    authority?: Map<string, boolean>
    parent?: {
      actor: LiveActor
      sessions: Map<string, string>
      guardians: Map<string, Set<string>>
    }
  } = {},
) {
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
      ...(options.parent
        ? {
            parentAuthority: liveParentAuthorityFixture(
              () => now,
              options.parent.sessions,
              options.parent.guardians,
            ),
          }
        : {}),
      onPermissionsChanged: async (id) => {
        changed.push(id)
      },
      ...(options.authority
        ? {
            schoolAuthority: {
              allows: async (institutionId: string, query: { userId: string; action: string }) =>
                options.authority?.get(`${institutionId}:${query.userId}:${query.action}`) ?? false,
            },
          }
        : {}),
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
    expect(result).toMatchObject({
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
    // O encontro de cada aula volta na ordem (a sala do professor abre por ele): os encontros
    // gravados são exatamente os que a resposta devolveu.
    if (result.kind !== 'materialized') throw new Error('materializar')
    expect(
      stored?.sessions.map((session) => ({ lessonId: session.lessonId, sessionId: session.id })),
    ).toEqual(result.sessions)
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
    expect(result).toMatchObject({ kind: 'materialized', cohortId: first.cohortId, excluded: [] })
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

  test('E-6: quem vem do app Escola conduz só na turma da escola, com a delegação de agora', async () => {
    const autoridade = new Map<string, boolean>([
      [`${ESCOLA}:${PAULA}:conduct`, true],
      [`${ESCOLA}:${PAULA}:assist`, true],
    ])
    const f = setup({ authority: autoridade })
    const result = await f.live.materializeSchoolWorkshop(f.command())
    if (result.kind !== 'materialized') throw new Error('materializar')
    const stored = await f.repository.findCohort(result.cohortId)
    const sessionId = stored!.sessions[0]!.id
    const paula: LiveActor = {
      id: PAULA,
      accountId: PAULA,
      name: 'Paula',
      staff: false,
      schoolStaffInstitutionIds: [ESCOLA],
    }
    const qualificada = await f.live.qualifySchoolEducator(paula, sessionId, ['conduct', 'assist'])
    expect(qualificada.educator).toBe(true)
    expect((await f.live.room(qualificada, sessionId)).role).toBe('teacher')
    // Vínculo de outra escola: não vira educadora; a sala não a reconhece.
    const deOutra = await f.live.qualifySchoolEducator(
      { ...paula, schoolStaffInstitutionIds: [OUTRA_ESCOLA] },
      sessionId,
      ['conduct'],
    )
    expect(deOutra.educator).toBeUndefined()
    expect(await falha(f.live.room(deOutra, sessionId))).toBeInstanceOf(LiveNotFoundError)
    // Só ajudar não conduz a sala.
    autoridade.set(`${ESCOLA}:${PAULA}:conduct`, false)
    f.setTime('2027-03-01T12:00:06.000Z')
    expect(
      (await f.live.qualifySchoolEducator(paula, sessionId, ['conduct'])).educator,
    ).toBeUndefined()
    expect(
      (await f.live.qualifySchoolEducator(paula, sessionId, ['conduct', 'assist'])).educator,
    ).toBe(true)
    // Revogada a delegação no serviço das escolas: em até 5 s ela sai.
    autoridade.set(`${ESCOLA}:${PAULA}:assist`, false)
    expect((await f.live.qualifySchoolEducator(paula, sessionId, ['assist'])).educator).toBe(true)
    f.setTime('2027-03-01T12:00:12.000Z')
    expect(
      (await f.live.qualifySchoolEducator(paula, sessionId, ['assist'])).educator,
    ).toBeUndefined()
    // A equipe do Sistema Zero e quem não vem do app Escola passam como vieram.
    expect(await f.live.qualifySchoolEducator(admin, sessionId, ['conduct'])).toBe(admin)
  })

  test('E-6: sala de aula online, câmera dos alunos desligada e a fala uma pessoa por vez, com prazo', async () => {
    const f = setup({
      authority: new Map([
        [`${ESCOLA}:${PAULA}:conduct`, true],
        [`${ESCOLA}:${PAULA}:assist`, true],
      ]),
    })
    const result = await f.live.materializeSchoolWorkshop(
      f.command({
        format: 'classroom',
        participants: [
          { profileId: BIA, name: 'Bia' },
          { profileId: DUDA, name: 'Duda' },
        ],
      }),
    )
    if (result.kind !== 'materialized') throw new Error('materializar')
    const sessionId = (await f.repository.findCohort(result.cohortId))!.sessions[0]!.id
    f.setTime('2027-03-10T15:55:00.000Z')
    const paula = await f.live.qualifySchoolEducator(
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
    const versao = async () => (await f.live.room(paula, sessionId)).occurrence?.version
    await f.live.control(paula, sessionId, await versao(), { kind: 'open-lobby' })
    // Os alunos entram pelo crachá: a sessão sem conta (a conta é o próprio perfil).
    const aluno = (id: string, nome: string): LiveActor => ({
      id,
      accountId: id,
      name: nome,
      staff: false,
    })
    await f.live.join(aluno(BIA, 'Bia'), sessionId, { deviceId: randomUUID(), takeover: false })
    await f.live.join(aluno(DUDA, 'Duda'), sessionId, { deviceId: randomUUID(), takeover: false })
    await f.live.control(paula, sessionId, undefined, { kind: 'admit-all' })
    f.setTime('2027-03-10T16:00:00.000Z')
    await f.live.control(paula, sessionId, await versao(), { kind: 'start' })
    const participantes = async () => {
      const turma = (await f.repository.findCohort(result.cohortId))!
      const encontro = turma.sessions.find((item) => item.id === sessionId)!
      return turma.occurrences.find((item) => item.id === encontro.occurrenceId)!.participants
    }
    expect((await participantes()).every((item) => item.cameraLocked)).toBe(true)
    expect(
      await falha(
        f.live.control(paula, sessionId, undefined, { kind: 'unlock-camera', learnerId: BIA }),
      ),
    ).toBeInstanceOf(LiveAccessError)
    expect(
      await falha(
        f.live.control(paula, sessionId, undefined, { kind: 'speaking-mode', mode: 'open' }),
      ),
    ).toBeInstanceOf(LiveAccessError)
    await f.live.control(paula, sessionId, undefined, { kind: 'grant-turn', learnerId: BIA })
    expect((await participantes()).find((item) => item.learnerId === BIA)).toMatchObject({
      turnGranted: true,
      turnUntil: '2027-03-10T16:02:00.000Z',
    })
    // Dar a vez à Duda tira a da Bia.
    await f.live.control(paula, sessionId, undefined, { kind: 'grant-turn', learnerId: DUDA })
    const depois = await participantes()
    expect(depois.find((item) => item.learnerId === BIA)?.turnGranted).toBe(false)
    expect(depois.find((item) => item.learnerId === DUDA)?.turnGranted).toBe(true)
    // A vez vence sozinha: o próximo heartbeat da professora a tira (e o SFU recebe a revogação).
    f.setTime('2027-03-10T16:02:30.000Z')
    const antes = f.changed.length
    await f.live.heartbeat(paula, sessionId, randomUUID())
    expect((await participantes()).find((item) => item.learnerId === DUDA)?.turnGranted).toBe(false)
    expect(f.changed.length).toBeGreaterThan(antes)
  })

  test('E-8: a escola pede a gravação do online; cada família autoriza pela vaga da escola', async () => {
    const parent = liveParentActor(randomUUID(), randomUUID(), new Date('2027-03-01T12:00:00.000Z'))
    const f = setup({
      parent: {
        actor: parent,
        sessions: new Map([[parent.id, parent.sessionId!]]),
        guardians: new Map([[parent.id, new Set([BIA])]]),
      },
    })
    const policy = { purpose: 'cohort_replay' as const, retentionDays: 30 }
    // No presencial a escola não pede gravação.
    expect(
      await falha(f.live.materializeSchoolWorkshop(f.command({ recordingPolicy: policy }))),
    ).not.toBeNull()
    const result = await f.live.materializeSchoolWorkshop(
      f.command({ format: 'classroom', recordingPolicy: policy }),
    )
    if (result.kind !== 'materialized') throw new Error('materializar')
    let stored = await f.repository.findCohort(result.cohortId)
    expect(stored?.cohort.recordingPolicy).toEqual(policy)
    const seat = stored!.enrollments.find((item) => item.learnerId === BIA)!
    expect(seat.accountId).toBe(ESCOLA)
    // A família da Bia autoriza a própria criança, mesmo a vaga sendo da escola.
    const decided = await f.live.decideRecordingConsent(parent, seat.id, {
      granted: true,
      termsVersion: LIVE_RECORDING_TERMS_VERSION,
      policy,
    })
    expect(liveRecordingConsentValid(decided.recordingConsent, policy)).toBe(true)
    // Outra família não decide pela Bia.
    const stranger = liveParentActor(
      randomUUID(),
      randomUUID(),
      new Date('2027-03-01T12:00:00.000Z'),
    )
    expect(
      await falha(
        f.live.decideRecordingConsent(stranger, seat.id, {
          granted: true,
          termsVersion: LIVE_RECORDING_TERMS_VERSION,
          policy,
        }),
      ),
    ).not.toBeNull()
    // A escola muda o prazo: política nova, e a autorização antiga deixa de valer.
    await f.live.materializeSchoolWorkshop(
      f.command({
        format: 'classroom',
        scheduleId: randomUUID(),
        scheduleVersion: 2,
        recordingPolicy: { ...policy, retentionDays: 7 },
      }),
    )
    stored = await f.repository.findCohort(result.cohortId)
    expect(stored?.cohort.recordingPolicy?.retentionDays).toBe(7)
    const again = stored!.enrollments.find((item) => item.id === seat.id)!
    expect(liveRecordingConsentValid(again.recordingConsent, stored!.cohort.recordingPolicy!)).toBe(
      false,
    )
    // E desliga.
    await f.live.materializeSchoolWorkshop(
      f.command({ format: 'classroom', scheduleId: randomUUID(), scheduleVersion: 3 }),
    )
    stored = await f.repository.findCohort(result.cohortId)
    expect(stored?.cohort.recordingPolicy ?? null).toBeNull()
  })
})

describe('E-7: a ajuda pedida na oficina da escola', () => {
  test('vai a quem conduz o encontro, só para a criança com a vaga e no acesso do encontro', async () => {
    const f = setup()
    const result = await f.live.materializeSchoolWorkshop(f.command({ format: 'classroom' }))
    if (result.kind !== 'materialized') throw new Error('materializar')
    const turma = (await f.repository.findCohort(result.cohortId))!
    const encontro = [...turma.sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]!
    f.setTime('2027-03-10T16:10:00.000Z')
    // A ajuda vira a conversa do perfil (`workshop_occurrence`), que o responsável lê nos Recados.
    // F2 da P1-14: a turma é da escola, então a conversa também é (a educadora atende no Escola).
    expect(await f.live.workshopHelpOrigin(BIA, encontro.occurrenceId)).toEqual({
      educatorId: PAULA,
      institutionId: ESCOLA,
      courseId: f.course.id,
      lessonId: f.course.lessons[0]!.id,
      title: 'Oficina · Jogos do 5º ano',
    })
    // Quem ficou sem a vaga da escola não pede ajuda pela oficina.
    expect(await f.live.workshopHelpOrigin(CAIO, encontro.occurrenceId)).toBeNull()
  })

  test('a educadora da escola lê e responde só a ajuda das turmas que pode conduzir ou ajudar agora', async () => {
    const autoridade = new Map<string, boolean>([[`${ESCOLA}:${PAULA}:assist`, true]])
    const f = setup({ authority: autoridade })
    const result = await f.live.materializeSchoolWorkshop(f.command({ format: 'classroom' }))
    if (result.kind !== 'materialized') throw new Error('materializar')
    const turma = (await f.repository.findCohort(result.cohortId))!
    const encontro = turma.occurrences[0]!.id
    const conversations = new FakeSchoolHelpConversations()
    const conversaDaBia = conversations.add({ occurrenceId: encontro, profileId: BIA })
    // Conversa de oficina de outra turma (ou de criança fora desta turma): nunca aparece.
    conversations.add({ occurrenceId: randomUUID(), profileId: BIA })
    const deOutraCrianca = conversations.add({ occurrenceId: encontro, profileId: randomUUID() })
    const help = new SchoolWorkshopHelpService({ live: f.live, conversations })
    const paula: LiveActor = {
      id: PAULA,
      accountId: PAULA,
      name: 'Paula',
      staff: false,
      schoolStaffInstitutionIds: [ESCOLA],
    }
    const lista = await help.list(paula)
    expect(lista.conversations.map((item) => item.id)).toEqual([conversaDaBia])
    expect(lista.conversations[0]).toMatchObject({
      learnerName: 'Bia',
      workshopTitle: 'Jogos do 5º ano',
      unread: true,
    })
    const aberta = await help.conversation(paula, conversaDaBia)
    expect(aberta.conversation.learnerName).toBe('Bia')
    const id = randomUUID()
    await help.reply(paula, conversaDaBia, { id, body: 'Oi, Bia! Vou te ajudar agora.' })
    expect(conversations.replies).toEqual([
      {
        educatorId: PAULA,
        conversationId: conversaDaBia,
        id,
        body: 'Oi, Bia! Vou te ajudar agora.',
        authorName: 'Paula',
      },
    ])
    // Resposta vazia ou com campo a mais: recusada antes de gravar.
    expect(
      await falha(help.reply(paula, conversaDaBia, { id: randomUUID(), body: ' ' })),
    ).not.toBeNull()
    expect(
      await falha(
        help.reply(paula, conversaDaBia, { id: randomUUID(), body: 'oi', profileId: BIA }),
      ),
    ).not.toBeNull()
    expect(conversations.replies).toHaveLength(1)
    // A criança de fora da turma não é lida, nem pelo id.
    expect(await falha(help.conversation(paula, deOutraCrianca))).toBeInstanceOf(Error)
    // Vínculo de outra escola, a equipe do Sistema Zero e a sessão de suporte: nada.
    const deOutra = { ...paula, schoolStaffInstitutionIds: [OUTRA_ESCOLA] }
    expect((await help.list(deOutra)).conversations).toEqual([])
    expect(
      await falha(help.reply(deOutra, conversaDaBia, { id: randomUUID(), body: 'oi' })),
    ).not.toBeNull()
    expect((await help.list({ ...paula, support: true })).conversations).toEqual([])
    expect((await help.list(admin)).conversations).toEqual([])
    // Revogada a delegação no serviço das escolas: em até 5 s ela deixa de ver e de responder.
    autoridade.set(`${ESCOLA}:${PAULA}:assist`, false)
    f.setTime('2027-03-01T12:00:06.000Z')
    expect((await help.list(paula)).conversations).toEqual([])
    expect(await falha(help.conversation(paula, conversaDaBia))).not.toBeNull()
    expect(conversations.replies).toHaveLength(1)
  })
})

/** As conversas de oficina em memória (a porta só guarda e lê; quem vê é decidido no serviço). */
class FakeSchoolHelpConversations implements SchoolWorkshopHelpConversations {
  readonly rows = new Map<string, SchoolWorkshopHelpConversationRecord>()
  readonly replies: Array<Record<string, unknown>> = []
  add(input: { occurrenceId: string; profileId: string }) {
    const id = randomUUID()
    this.rows.set(id, {
      id,
      ...input,
      title: 'Oficina · Jogos do 5º ano',
      workflowStatus: 'waiting_teacher',
      lastMessageAt: new Date('2027-03-10T16:20:00.000Z'),
      createdAt: new Date('2027-03-10T16:20:00.000Z'),
      unread: true,
    })
    return id
  }
  async list(occurrenceIds: readonly string[]) {
    return [...this.rows.values()].filter((row) => occurrenceIds.includes(row.occurrenceId))
  }
  async origin(conversationId: string) {
    const row = this.rows.get(conversationId)
    return row ? { occurrenceId: row.occurrenceId, profileId: row.profileId } : null
  }
  async read(conversationId: string) {
    const row = this.rows.get(conversationId)
    if (!row) throw new Error('não achou')
    return { conversation: row, messages: [], nextCursor: null }
  }
  async reply(
    educatorId: string,
    command: { id: string; conversationId: string; body: string; authorName: string | null },
  ) {
    this.replies.push({ educatorId, ...command })
    return {
      conversationId: command.conversationId,
      messageId: command.id,
      createdAt: '2027-03-10T16:21:00.000Z',
      state: 'recorded',
    }
  }
  async markRead() {}
}
