import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE,
  ASSIGNMENT_INPUT_ISSUES,
  ASSIGNMENT_STATE_ISSUES,
  assignmentProgressSentence,
} from '@sistemazero/core/institutions'
import type { LessonEvidenceObjective } from '@sistemazero/core/lesson-sets'
import {
  ASSIGNMENT_FORBIDDEN_MESSAGES,
  type AssignmentActor,
  AssignmentGradingNotAllowedError,
  AssignmentInstitutionUnavailableError,
  AssignmentInvalidError,
  AssignmentNotFoundError,
  AssignmentStateError,
  LessonSetUnavailableError,
  PlanAlreadyOpenError,
} from '../../src/domain/assignment'
import { UpstreamUnavailableError } from '../../src/domain/invitation'
import { assignmentHarness, lessonSetOption } from '../fakes/in-memory-assignments'

const L1 = '11111111-0000-4000-8000-000000000001'
const L2 = '11111111-0000-4000-8000-000000000002'
const L3 = '11111111-0000-4000-8000-000000000003'
const L4 = '11111111-0000-4000-8000-000000000004'
const SET = '22222222-0000-4000-8000-000000000001'
const SET_ONE = '22222222-0000-4000-8000-000000000002'
const actor = (
  n: number,
  role: AssignmentActor['role'],
  name = `Pessoa ${n}`,
): AssignmentActor => ({
  userId: `33333333-0000-4000-8000-00000000000${n}`,
  name,
  role,
})
const CAMILA = actor(1, 'profissional', 'Camila Souza')
const OUTRA = actor(2, 'profissional', 'Renata Lima')
const COORDENACAO = actor(3, 'coordenacao', 'Marta Dias')
const GESTAO = actor(4, 'gestao')
const PROFESSOR = actor(5, 'professor')
const COLEGA = actor(6, 'professor')
const obj = (sectionId: string, checkId: string): LessonEvidenceObjective => ({
  sectionId,
  checkId,
  label: `Objetivo ${sectionId}:${checkId}`,
  optional: false,
})

/** A clínica e a escola em uso, o conjunto de 3 aulas (a 2 com dois objetivos) e um de 1 aula. */
function setup() {
  const h = assignmentHarness('2026-09-02T15:00:00.000Z') // quarta, 12:00 em São Paulo
  h.world.lesson(L1)
  h.world.lesson(L2, { objectives: [obj('s1', 'c1'), obj('s1', 'c2')] })
  h.world.lesson(L3, { objectives: [obj('s2', 'c1')] })
  h.world.lesson(L4)
  h.gateway.sets.set(SET, { set: lessonSetOption(SET, [L1, L2, L3]), usable: true })
  h.gateway.sets.set(SET_ONE, {
    set: lessonSetOption(SET_ONE, [L4], 'Nave Contra Asteroides, aula 1'),
    usable: true,
  })
  const clinic = h.db.addInstitution({ kind: 'clinica', name: 'Clínica Aurora' })
  const school = h.db.addInstitution({
    kind: 'escola',
    name: 'Escola Sol',
    contractModes: ['grade', 'codigo'],
  })
  return { ...h, clinic, school }
}

async function rejects(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise
  } catch (error) {
    if (error instanceof Error) return error
  }
  throw new Error('esperava uma recusa')
}

describe('o plano combinado mostra o andamento lido das evidências (pronto quando)', () => {
  test('0 de 3, depois 1 de 3 com os objetivos, a aula da vez e a semana; sem nada gravado; members fora', async () => {
    const h = setup()
    const child = h.db.enroll(h.clinic, { childName: 'Theo', professionalUserId: CAMILA.userId })
    const { assignment } = await h.service.create(
      h.clinic,
      {
        lessonSetId: SET,
        profileIds: [child.profileId],
        pass: true,
        objective: 'Terminar o jogo da nave sem pressa',
        weeklyLessons: 2,
      },
      CAMILA,
    )
    expect(assignment.kind).toBe('plano')
    expect(assignment.phase).toBe('em_andamento')

    const first = await h.service.get(h.clinic, assignment.id, CAMILA)
    const before = first.recipients[0]?.facts
    expect(first.progressUnavailable).toBe(false)
    expect(before?.lessonsDone).toBe(0)
    expect(before?.lessonsTotal).toBe(3)

    // A aula 1 concluída e 1 dos 2 objetivos da aula 2 cumprido.
    h.world.complete(child.profileId, L1, '2026-09-02T13:00:00.000Z')
    h.world.verify(child.profileId, L2, '2026-09-02T14:00:00.000Z', ['s1:c1'])
    const second = await h.service.get(h.clinic, assignment.id, CAMILA)
    const facts = second.recipients[0]?.facts
    if (!facts) throw new Error('sem fatos')
    expect(facts.lessonsDone).toBe(1)
    expect(facts.lessonsTotal).toBe(3)
    expect(facts.objectivesPassed).toBe(1)
    expect(facts.objectivesTotal).toBe(3)
    expect(facts.currentLessonId).toBe(L2)
    expect(assignmentProgressSentence(facts, { kind: 'plano', weeklyLessons: 2 })).toBe(
      '1 de 2 aulas feitas nesta semana.',
    )
    // Uma criança só: as aulas vêm objetivo por objetivo.
    const lesson2 = second.recipients[0]?.lessons?.[1]
    expect(lesson2?.objectives.map((o) => [o.checkId, o.passedAt !== null, o.tries])).toEqual([
      ['c1', true, 1],
      ['c2', false, 1],
    ])
    // Só leitura: nada gravado.
    expect(h.db.results).toEqual([])
    expect(h.db.assignments[0]?.resultsRecordedAt).toBeNull()
    expect(h.gateway.evidenceCalls.at(-1)?.profileIds).toEqual([child.profileId])

    h.gateway.membersDown = true
    const third = await h.service.get(h.clinic, assignment.id, CAMILA)
    expect(third.progressUnavailable).toBe(true)
    expect(third.recipients[0]?.facts).toBeNull()
  })
})

describe('quem pode (regra 79)', () => {
  test('outra profissional: 404; a coordenação: a lista restrita e 403 no detalhe', async () => {
    const h = setup()
    const child = h.db.enroll(h.clinic, { childName: 'Theo', professionalUserId: CAMILA.userId })
    const { assignment } = await h.service.create(
      h.clinic,
      { lessonSetId: SET, profileIds: [child.profileId], pass: true, objective: 'Treinar passos' },
      CAMILA,
    )
    expect(await rejects(h.service.get(h.clinic, assignment.id, OUTRA))).toBeInstanceOf(
      AssignmentNotFoundError,
    )
    expect((await h.service.list(h.clinic, OUTRA)).items).toEqual([])

    const listed = (await h.service.list(h.clinic, COORDENACAO)).items[0]
    expect(listed?.restricted).toBe(true)
    expect(listed?.lessonSet).toEqual({ id: '', title: '' })
    expect(listed?.objective).toBeNull()
    expect(listed?.lessons).toEqual([])
    expect(listed?.done).toBeNull()
    expect(listed?.recipients).toEqual([
      { profileId: child.profileId, childName: 'Theo', active: true },
    ])
    expect(listed?.createdBy).toEqual({ name: 'Camila Souza', role: 'profissional' })
    const refused = await rejects(h.service.get(h.clinic, assignment.id, COORDENACAO))
    expect(refused).toBeInstanceOf(ForbiddenError)
    expect(refused.message).toBe(ASSIGNMENT_FORBIDDEN_MESSAGES.facts)
    expect(await rejects(h.service.options(h.clinic, COORDENACAO))).toBeInstanceOf(ForbiddenError)
  })

  test('na escola, o professor vê só as que passou e a gestão vê todas', async () => {
    const h = setup()
    const a = h.db.enroll(h.school, { childName: 'Ana', grade: 'ef4' })
    const create = (who: AssignmentActor) =>
      h.service.create(h.school, { lessonSetId: SET, profileIds: [a.profileId], pass: true }, who)
    const mine = await create(PROFESSOR)
    await create(COLEGA)
    expect((await h.service.list(h.school, PROFESSOR)).items.map((i) => i.id)).toEqual([
      mine.assignment.id,
    ])
    expect((await h.service.list(h.school, GESTAO)).items).toHaveLength(2)
    expect(await rejects(h.service.get(h.school, mine.assignment.id, COLEGA))).toBeInstanceOf(
      AssignmentNotFoundError,
    )
  })

  test('o vínculo encerrado na hora: 403 na escrita; o auth fora: 502', async () => {
    const h = setup()
    const a = h.db.enroll(h.school, { childName: 'Ana' })
    h.gateway.linkActive = false
    const body = { lessonSetId: SET, profileIds: [a.profileId], pass: true }
    expect(await rejects(h.service.create(h.school, body, PROFESSOR))).toBeInstanceOf(
      ForbiddenError,
    )
    h.gateway.linkActive = true
    h.gateway.down = true
    expect(await rejects(h.service.create(h.school, body, PROFESSOR))).toBeInstanceOf(
      UpstreamUnavailableError,
    )
    expect(h.db.assignments).toEqual([])
  })

  test('a instituição pausada lê e encerra, mas não cria nem muda', async () => {
    const h = setup()
    const a = h.db.enroll(h.school, { childName: 'Ana' })
    const { assignment } = await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [a.profileId], pass: true },
      GESTAO,
    )
    const school = h.db.institutions.get(h.school)
    if (school) school.status = 'pausada'
    expect(
      await rejects(
        h.service.create(
          h.school,
          { lessonSetId: SET, profileIds: [a.profileId], pass: true },
          GESTAO,
        ),
      ),
    ).toBeInstanceOf(AssignmentInstitutionUnavailableError)
    expect(
      await rejects(h.service.patch(h.school, assignment.id, { acceptLate: false }, GESTAO)),
    ).toBeInstanceOf(AssignmentInstitutionUnavailableError)
    expect((await h.service.list(h.school, GESTAO)).items).toHaveLength(1)
    expect((await h.service.end(h.school, assignment.id, GESTAO)).assignment.status).toBe(
      'encerrada',
    )
  })
})

describe('o plano combinado', () => {
  test('dois planos abertos para a mesma criança: PLAN_ALREADY_OPEN; com prazo ou nota: recusado', async () => {
    const h = setup()
    const child = h.db.enroll(h.clinic, { childName: 'Theo', professionalUserId: CAMILA.userId })
    const body = { lessonSetId: SET, profileIds: [child.profileId], objective: 'Treinar passos' }
    await h.service.create(h.clinic, { ...body, pass: false }, CAMILA)
    expect(
      await rejects(h.service.create(h.clinic, { ...body, pass: true }, CAMILA)),
    ).toBeInstanceOf(PlanAlreadyOpenError)
    const due = await rejects(
      h.service.create(h.clinic, { ...body, pass: true, dueOn: '2026-09-10' }, CAMILA),
    )
    expect(due).toBeInstanceOf(AssignmentInvalidError)
    expect(due.message).toBe(ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    expect(
      (await rejects(h.service.create(h.clinic, { ...body, pass: true, grading: true }, CAMILA)))
        .message,
    ).toBe(ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    // As opções mostram o plano aberto da criança.
    const options = await h.service.options(h.clinic, CAMILA)
    expect(options.kind).toBe('plano')
    expect(options.children[0]?.openPlanId).toBe(h.db.assignments[0]?.id ?? 'x')
    expect(options.lessonSets.map((s) => s.id).sort()).toEqual([SET, SET_ONE].sort())
  })

  test('a profissional só combina com a criança que atende', async () => {
    const h = setup()
    const other = h.db.enroll(h.clinic, { childName: 'Bia', professionalUserId: OUTRA.userId })
    const refused = await rejects(
      h.service.create(
        h.clinic,
        { lessonSetId: SET, profileIds: [other.profileId], pass: true, objective: 'Treinar' },
        CAMILA,
      ),
    )
    expect(refused.message).toBe(ASSIGNMENT_INPUT_ISSUES.childOutOfReach)
    expect((await h.service.options(h.clinic, CAMILA)).children).toEqual([])
  })
})

describe('a tarefa', () => {
  test('de 1 a 60 crianças; outra instituição ou sem inscrição confirmada: recusada', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const fromClinic = h.db.enroll(h.clinic, { childName: 'Theo' })
    const gone = h.db.enroll(h.school, { childName: 'Caio' })
    h.db.leave(gone.id)
    const send = (profileIds: string[]) =>
      h.service.create(h.school, { lessonSetId: SET, profileIds, pass: true }, GESTAO)
    expect((await rejects(send([]))).message).toBe(ASSIGNMENT_INPUT_ISSUES.children)
    const sixtyOne = Array.from(
      { length: 61 },
      (_, i) => `44444444-0000-4000-8000-${String(i).padStart(12, '0')}`,
    )
    expect((await rejects(send(sixtyOne))).message).toBe(ASSIGNMENT_INPUT_ISSUES.maxChildren)
    expect((await rejects(send([ana.profileId, fromClinic.profileId]))).message).toBe(
      ASSIGNMENT_INPUT_ISSUES.childOutOfReach,
    )
    expect((await rejects(send([gone.profileId]))).message).toBe(
      ASSIGNMENT_INPUT_ISSUES.childOutOfReach,
    )
    const ok = await send([ana.profileId])
    expect(ok.created).toBe(true)
    expect(ok.assignment.recipientsCount).toBe(1)
    expect(h.db.recipients).toHaveLength(1)
  })

  test('a nota só na escola com a grade e com algo que a plataforma confira', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const graded = await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: true, grading: true },
      GESTAO,
    )
    expect(graded.assignment.grading).toBe(true)
    // O conjunto de uma aula sem objetivo nem quiz: a nota não se aplica.
    expect(
      await rejects(
        h.service.create(
          h.school,
          { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: true, grading: true },
          GESTAO,
        ),
      ),
    ).toBeInstanceOf(AssignmentGradingNotAllowedError)
    // Escola sem a grade.
    const plain = h.db.addInstitution({ kind: 'escola', contractModes: ['codigo'] })
    const caio = h.db.enroll(plain, { childName: 'Caio' })
    const refused = await rejects(
      h.service.create(
        plain,
        { lessonSetId: SET, profileIds: [caio.profileId], pass: true, grading: true },
        GESTAO,
      ),
    )
    expect(refused).toBeInstanceOf(AssignmentGradingNotAllowedError)
    expect(refused.message).toBe(ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE)
  })

  test('o requestId repetido devolve a mesma (created: false)', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const body = {
      requestId: '55555555-0000-4000-8000-000000000001',
      lessonSetId: SET,
      profileIds: [ana.profileId],
      pass: true,
    }
    const first = await h.service.create(h.school, body, GESTAO)
    const again = await h.service.create(h.school, body, GESTAO)
    expect(again.created).toBe(false)
    expect(again.assignment.id).toBe(first.assignment.id)
    expect(h.db.assignments).toHaveLength(1)
  })
})

describe('o retrato do conjunto', () => {
  test('mudar o conjunto depois não muda a tarefa; passar o rascunho tira de novo; não usável: 409', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const passed = await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: true },
      GESTAO,
    )
    const draft = await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: false },
      GESTAO,
    )
    // A equipe muda o conjunto no Admin: tira a aula 3 e renomeia.
    h.gateway.sets.set(SET, {
      set: lessonSetOption(SET, [L1, L2], 'A Chave do Farol, aulas 1 e 2'),
      usable: true,
    })
    const detail = await h.service.get(h.school, passed.assignment.id, GESTAO)
    expect(detail.lessons.map((l) => l.id)).toEqual([L1, L2, L3])
    expect(detail.lessonSet.title).toBe('A Chave do Farol, aulas 1 a 3')
    const again = await h.service.pass(h.school, draft.assignment.id, GESTAO)
    expect(again.assignment.lessons.map((l) => l.id)).toEqual([L1, L2])
    expect(again.assignment.lessonSet.title).toBe('A Chave do Farol, aulas 1 e 2')

    h.gateway.sets.set(SET, { set: lessonSetOption(SET, [L1, L2]), usable: false })
    expect(
      await rejects(
        h.service.create(
          h.school,
          { lessonSetId: SET, profileIds: [ana.profileId], pass: true },
          GESTAO,
        ),
      ),
    ).toBeInstanceOf(LessonSetUnavailableError)
    h.gateway.membersDown = true
    expect(
      await rejects(
        h.service.create(
          h.school,
          { lessonSetId: SET, profileIds: [ana.profileId], pass: true },
          GESTAO,
        ),
      ),
    ).toBeInstanceOf(UpstreamUnavailableError)
  })
})

describe('mudar e encerrar (a tabela da 4.6)', () => {
  test('o rascunho muda tudo; a tarefa passada só o prazo e o atraso; a encerrada nada', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const bia = h.db.enroll(h.school, { childName: 'Bia' })
    const draft = await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: false, dueOn: '2026-09-10' },
      GESTAO,
    )
    const changed = await h.service.patch(
      h.school,
      draft.assignment.id,
      { profileIds: [ana.profileId, bia.profileId], lessonSetId: SET_ONE, startsOn: '2026-09-04' },
      GESTAO,
    )
    expect(changed.assignment.recipientsCount).toBe(2)
    expect(changed.assignment.lessons.map((l) => l.id)).toEqual([L4])
    // A entrega comparada com o começo GUARDADO (`currentStartsAt`): antes do dia 4 é recusada.
    expect(
      (
        await rejects(
          h.service.patch(h.school, draft.assignment.id, { dueOn: '2026-09-03' }, GESTAO),
        )
      ).message,
    ).toBe(ASSIGNMENT_INPUT_ISSUES.dueBeforeStart)

    const passed = await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: true, dueOn: '2026-09-10' },
      GESTAO,
    )
    const id = passed.assignment.id
    const state = await rejects(h.service.patch(h.school, id, { lessonSetId: SET_ONE }, GESTAO))
    expect(state).toBeInstanceOf(AssignmentStateError)
    expect(state.message).toBe(ASSIGNMENT_STATE_ISSUES.afterPass)
    expect(
      await rejects(h.service.patch(h.school, id, { dueOn: '2026-09-09' }, GESTAO)),
    ).toBeInstanceOf(AssignmentStateError)
    const extended = await h.service.patch(
      h.school,
      id,
      { dueOn: '2026-09-15', acceptLate: false },
      GESTAO,
    )
    expect(extended.assignment.dueAt).toBe('2026-09-16T03:00:00.000Z')
    expect(extended.assignment.acceptLate).toBe(false)

    await h.service.end(h.school, id, GESTAO)
    expect(
      (await rejects(h.service.patch(h.school, id, { acceptLate: true }, GESTAO))).message,
    ).toBe(ASSIGNMENT_STATE_ISSUES.ended)
  })

  test('o plano em andamento muda o objetivo e o ritmo, não o prazo', async () => {
    const h = setup()
    const child = h.db.enroll(h.clinic, { childName: 'Theo', professionalUserId: CAMILA.userId })
    const { assignment } = await h.service.create(
      h.clinic,
      { lessonSetId: SET, profileIds: [child.profileId], pass: true, objective: 'Treinar passos' },
      CAMILA,
    )
    const changed = await h.service.patch(
      h.clinic,
      assignment.id,
      {
        objective: 'Persistir quando o jogo der erro',
        weeklyLessons: 3,
        focusSkills: ['persistir'],
      },
      CAMILA,
    )
    expect(changed.assignment.objective).toBe('Persistir quando o jogo der erro')
    expect(changed.assignment.focusSkills).toEqual(['persistir'])
    expect(
      await rejects(h.service.patch(h.clinic, assignment.id, { dueOn: '2026-09-10' }, CAMILA)),
    ).toBeInstanceOf(AssignmentStateError)
  })

  test('descartar o rascunho some da lista; encerrar grava o resultado do instante (sem prazo)', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const draft = await h.service.create(
      h.school,
      { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: false },
      GESTAO,
    )
    const discarded = await h.service.end(h.school, draft.assignment.id, GESTAO)
    expect(discarded.assignment.status).toBe('encerrada')
    expect(h.db.assignments[0]?.endedReason).toBe('descartada')
    expect((await h.service.list(h.school, GESTAO)).items).toEqual([])
    expect((await h.service.list(h.school, GESTAO, 'encerradas')).items).toEqual([])

    const noDue = await h.service.create(
      h.school,
      { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: true },
      GESTAO,
    )
    h.world.complete(ana.profileId, L4, '2026-09-02T16:00:00.000Z')
    h.clock.set('2026-09-03T12:00:00.000Z')
    const ended = await h.service.end(h.school, noDue.assignment.id, GESTAO)
    expect(ended.assignment.resultsRecordedAt).toBe('2026-09-03T12:00:00.000Z')
    expect(ended.assignment.closedAt).toBe('2026-09-03T12:00:00.000Z')
    expect(h.db.results.map((r) => [r.didLessons, r.onTime, r.cutoffAt])).toEqual([
      [true, null, '2026-09-03T12:00:00.000Z'],
    ])
    // Encerrar a encerrada é idempotente.
    expect((await h.service.end(h.school, noDue.assignment.id, GESTAO)).assignment.status).toBe(
      'encerrada',
    )
    expect((await h.service.list(h.school, GESTAO, 'encerradas')).items[0]?.done).toBe(1)
  })
})

describe('o ciclo, com o relógio falso (5.3 e 5.4)', () => {
  async function taskDueToday(h: ReturnType<typeof setup>, acceptLate: boolean, grading = false) {
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const bia = h.db.enroll(h.school, { childName: 'Bia' })
    const { assignment } = await h.service.create(
      h.school,
      {
        lessonSetId: SET_ONE,
        profileIds: [ana.profileId, bia.profileId],
        pass: true,
        dueOn: '2026-09-02',
        acceptLate,
        grading,
      },
      GESTAO,
    )
    return { ana, bia, id: assignment.id }
  }

  test('o prazo vencido grava uma vez, com until = due_at; repetir não muda nada; sem o atraso fecha', async () => {
    const h = setup()
    const { ana, bia, id } = await taskDueToday(h, false)
    h.world.complete(ana.profileId, L4, '2026-09-02T20:00:00.000Z') // antes do fim do dia
    h.world.complete(bia.profileId, L4, '2026-09-03T05:00:00.000Z') // depois do prazo
    h.clock.set('2026-09-03T02:59:00.000Z')
    expect((await h.service.runCycle()).recorded).toBe(0)
    h.clock.set('2026-09-03T06:00:00.000Z')
    const run = await h.service.runCycle()
    expect(run).toMatchObject({ ran: true, recorded: 1 })
    expect(h.gateway.evidenceCalls.at(-1)?.until).toBe('2026-09-03T03:00:00.000Z')
    const byProfile = (p: string) => h.db.results.find((r) => r.profileId === p)
    expect([byProfile(ana.profileId)?.didLessons, byProfile(ana.profileId)?.onTime]).toEqual([
      true,
      true,
    ])
    expect([byProfile(bia.profileId)?.didLessons, byProfile(bia.profileId)?.onTime]).toEqual([
      false,
      false,
    ])
    const recorded = h.db.assignments.find((a) => a.id === id)
    expect(recorded?.closedAt).toBe(recorded?.resultsRecordedAt ?? 'x')
    const snapshot = JSON.stringify(h.db.results)
    await h.service.runCycle()
    await h.service.runCycle()
    expect(JSON.stringify(h.db.results)).toBe(snapshot)
  })

  test('a trava ocupada não roda nada', async () => {
    const h = setup()
    await taskDueToday(h, true)
    h.clock.set('2026-09-04T00:00:00.000Z')
    h.lock.busy = true
    expect(await h.service.runCycle()).toMatchObject({ ran: false, recorded: 0 })
    expect(h.system.calls).toEqual([])
    expect(h.db.results).toEqual([])
  })

  test('members fora: fica pendente e alerta da 3ª falha, sem perfil no log', async () => {
    const h = setup()
    const { ana, id } = await taskDueToday(h, true)
    h.clock.set('2026-09-04T00:00:00.000Z')
    h.gateway.membersDown = true
    await h.service.runCycle()
    // A espera depois da falha: no mesmo instante a tarefa nem é tentada de novo.
    const calls = h.gateway.evidenceCalls.length
    await h.service.runCycle()
    expect(h.gateway.evidenceCalls.length).toBe(calls)
    expect(h.db.assignments.find((x) => x.id === id)?.resultNextAttemptAt).toBe(
      '2026-09-04T00:05:00.000Z',
    )
    h.clock.advance(5 * 60_000) // a 2ª tentativa
    await h.service.runCycle()
    h.clock.advance(10 * 60_000) // a 3ª (a espera dobrou)
    await h.service.runCycle()
    const a = h.db.assignments.find((x) => x.id === id)
    expect(a?.resultsRecordedAt).toBeNull()
    expect(a?.resultAttempts).toBe(3)
    const errors = h.log.lines.filter((l) => l.event === 'institutions.assignment.result_failing')
    expect(errors.map((e) => [e.level, e.fields.attempts])).toEqual([['error', 3]])
    expect(JSON.stringify(h.log.lines)).not.toContain(ana.profileId)
    h.gateway.membersDown = false
    h.clock.advance(20 * 60_000)
    await h.service.runCycle()
    const recorded = h.db.assignments.find((x) => x.id === id)
    expect(recorded?.resultsRecordedAt).not.toBeNull()
    expect(recorded?.resultNextAttemptAt).toBeNull()
  })

  test('revisão: a tarefa que falha sempre sai da frente e as outras gravam', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const create = (lessonSetId: string) =>
      h.service.create(
        h.school,
        { lessonSetId, profileIds: [ana.profileId], pass: true, dueOn: '2026-09-02' },
        GESTAO,
      )
    const broken = await create(SET_ONE)
    const fine = await create(SET)
    // O members recusa sempre a leitura das aulas da primeira (um 400 que não passa).
    h.gateway.evidenceStatusFor = (input) => (input.lessonIds.includes(L4) ? 400 : null)
    h.clock.set('2026-09-03T06:00:00.000Z')
    expect(await h.service.runCycle()).toMatchObject({ recorded: 1, failed: 1 })
    const at = (id: string) => h.db.assignments.find((x) => x.id === id)
    expect(at(fine.assignment.id)?.resultsRecordedAt).not.toBeNull()
    expect(at(broken.assignment.id)?.resultAttempts).toBe(1)
    // A espera cresce a cada tentativa (5 min, 10, 20, ...) e para em 24 h.
    for (let i = 0; i < 12; i++) {
      const next = at(broken.assignment.id)?.resultNextAttemptAt
      if (next) h.clock.set(next)
      await h.service.runCycle()
    }
    const gone = at(broken.assignment.id)
    expect(gone?.resultAttempts).toBe(13)
    expect(Date.parse(gone?.resultNextAttemptAt ?? '') - h.clock.ms).toBe(24 * 60 * 60_000)
    const alerts = h.log.lines.filter((l) => l.event === 'institutions.assignment.result_failing')
    expect(alerts.length).toBe(11) // da 3ª em diante
  })

  test('revisão: prorrogar o prazo no meio da gravação não grava nada com o prazo antigo', async () => {
    const h = setup()
    const { ana, id } = await taskDueToday(h, false)
    h.world.complete(ana.profileId, L4, '2026-09-05T12:00:00.000Z') // depois do prazo antigo
    h.clock.set('2026-09-03T06:00:00.000Z')
    h.gateway.beforeEvidence = async () => {
      h.gateway.beforeEvidence = null
      await h.service.patch(h.school, id, { dueOn: '2026-09-10' }, GESTAO)
    }
    expect(await h.service.runCycle()).toMatchObject({ ran: true, recorded: 0, failed: 0 })
    const extended = h.db.assignments.find((x) => x.id === id)
    expect(extended?.dueAt).toBe('2026-09-11T03:00:00.000Z')
    expect(extended?.resultsRecordedAt).toBeNull()
    expect(h.db.results).toEqual([])
    // A volta seguinte, depois do prazo novo, grava com o corte novo (a aula do dia 5 conta).
    h.clock.set('2026-09-11T04:00:00.000Z')
    expect((await h.service.runCycle()).recorded).toBe(1)
    expect(h.gateway.evidenceCalls.at(-1)?.until).toBe('2026-09-11T03:00:00.000Z')
    const anaResult = h.db.results.find((r) => r.profileId === ana.profileId)
    expect([anaResult?.didLessons, anaResult?.onTime, anaResult?.cutoffAt]).toEqual([
      true,
      true,
      '2026-09-11T03:00:00.000Z',
    ])
  })

  test('o atraso atualiza "fez" e "cumpriu" sem mudar "no prazo" nem a nota, e fecha em 30 dias', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const { assignment } = await h.service.create(
      h.school,
      {
        lessonSetId: SET,
        profileIds: [ana.profileId],
        pass: true,
        dueOn: '2026-09-02',
        grading: true,
      },
      GESTAO,
    )
    h.clock.set('2026-09-03T06:00:00.000Z')
    await h.service.runCycle()
    const first = h.db.results[0]
    expect([first?.didLessons, first?.metObjectives, first?.onTime, first?.grade]).toEqual([
      false,
      false,
      false,
      0,
    ])
    // Depois do prazo, Ana faz tudo.
    for (const lesson of [L1, L2, L3])
      h.world.complete(ana.profileId, lesson, '2026-09-05T12:00:00.000Z')
    h.world.verify(ana.profileId, L2, '2026-09-05T12:00:00.000Z', ['s1:c1', 's1:c2'])
    h.world.verify(ana.profileId, L3, '2026-09-05T12:00:00.000Z', ['s2:c1'])
    h.clock.set('2026-09-06T00:00:00.000Z')
    expect((await h.service.runCycle()).late).toBe(1)
    const late = h.db.results[0]
    expect([late?.didLessons, late?.metObjectives, late?.onTime, late?.grade]).toEqual([
      true,
      true,
      false,
      0,
    ])
    expect(late?.recordedAt).toBe(first?.recordedAt ?? 'x')
    expect(late?.updatedAt).toBe('2026-09-06T00:00:00.000Z')
    expect(h.db.assignments.find((a) => a.id === assignment.id)?.closedAt).toBeNull()
    h.clock.set('2026-10-03T03:00:00.000Z') // o dia 2 + 30 dias, mais um (exclusivo)
    expect((await h.service.runCycle()).closed).toBe(1)
    expect(h.db.assignments.find((a) => a.id === assignment.id)?.closedAt).toBe(
      '2026-10-03T03:00:00.000Z',
    )
  })

  test('quem saiu antes do prazo não ganha resultado; na escola o resultado fica, na clínica some', async () => {
    const h = setup()
    const { ana, bia, id } = await taskDueToday(h, false)
    h.db.leave(bia.id, Date.parse('2026-09-02T18:00:00.000Z'))
    h.clock.set('2026-09-03T06:00:00.000Z')
    await h.service.runCycle()
    expect(h.db.results.map((r) => r.profileId)).toEqual([ana.profileId])
    // Ana sai depois do resultado gravado: na escola continua, como quem saiu.
    const anaEnrollment = h.db.enrollments.find((e) => e.profileId === ana.profileId)
    if (anaEnrollment) h.db.leave(anaEnrollment.id)
    const detail = await h.service.get(h.school, id, GESTAO)
    expect(detail.recipients.map((r) => [r.childName, r.active, r.result !== null])).toEqual([
      ['Ana', false, true],
    ])

    const child = h.db.enroll(h.clinic, { childName: 'Theo', professionalUserId: CAMILA.userId })
    const plan = await h.service.create(
      h.clinic,
      { lessonSetId: SET_ONE, profileIds: [child.profileId], pass: true, objective: 'Treinar' },
      CAMILA,
    )
    await h.service.end(h.clinic, plan.assignment.id, CAMILA)
    expect(h.db.results.some((r) => r.profileId === child.profileId)).toBe(true)
    h.db.leave(h.db.enrollments.find((e) => e.profileId === child.profileId)?.id ?? '')
    const coordination = (await h.service.list(h.clinic, COORDENACAO, 'encerradas')).items[0]
    expect(coordination?.recipients).toEqual([])
  })
})

describe('revisão do lote 18: o corte do detalhe e as inscrições', () => {
  test('antes de o ciclo gravar, o detalhe lê até o prazo (ativa vencida) ou até encerrar', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const { assignment } = await h.service.create(
      h.school,
      { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: true, dueOn: '2026-09-02' },
      GESTAO,
    )
    h.world.complete(ana.profileId, L4, '2026-09-03T05:00:00.000Z') // depois do prazo
    h.clock.set('2026-09-03T06:00:00.000Z') // o ciclo ainda não passou
    const late = await h.service.get(h.school, assignment.id, GESTAO)
    expect(h.gateway.evidenceCalls.at(-1)?.until).toBe('2026-09-03T03:00:00.000Z')
    expect(late.recipients[0]?.facts?.didLessons).toBe(false)

    // A encerrada (antes do prazo) e ainda sem resultado: o corte é o instante de encerrar.
    h.clock.set('2026-09-02T16:00:00.000Z')
    const other = await h.service.create(
      h.school,
      { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: true, dueOn: '2026-09-09' },
      GESTAO,
    )
    h.gateway.membersDown = true // o resultado do instante não grava
    await h.service.end(h.school, other.assignment.id, GESTAO)
    h.gateway.membersDown = false
    h.clock.set('2026-09-04T00:00:00.000Z')
    await h.service.get(h.school, other.assignment.id, GESTAO)
    expect(h.gateway.evidenceCalls.at(-1)?.until).toBe('2026-09-02T16:00:00.000Z')
  })

  test('quem sai e volta (inscrição nova confirmada) continua na tarefa e ganha resultado', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const { assignment } = await h.service.create(
      h.school,
      { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: true, dueOn: '2026-09-02' },
      GESTAO,
    )
    h.db.leave(ana.id, Date.parse('2026-09-02T15:30:00.000Z'))
    h.clock.set('2026-09-02T16:00:00.000Z')
    h.db.enroll(h.school, {
      childName: 'Ana Clara',
      profileId: ana.profileId,
      confirmedAt: h.clock.ms,
    })
    const detail = await h.service.get(h.school, assignment.id, GESTAO)
    expect(detail.recipients.map((r) => [r.childName, r.active])).toEqual([['Ana Clara', true]])
    h.world.complete(ana.profileId, L4, '2026-09-02T17:00:00.000Z')
    h.clock.set('2026-09-03T06:00:00.000Z')
    await h.service.runCycle()
    expect(h.db.results.map((r) => [r.profileId, r.didLessons])).toEqual([[ana.profileId, true]])
  })

  test('o rascunho nunca mostra a inscrição pendente ou cancelada do perfil', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    const draft = await h.service.create(
      h.school,
      { lessonSetId: SET_ONE, profileIds: [ana.profileId], pass: false },
      GESTAO,
    )
    h.db.leave(ana.id)
    h.db.unseen(h.school, ana.profileId, 'Nome Pendente', 'aguardando_pagamento')
    h.db.unseen(h.school, ana.profileId, 'Nome Cancelado', 'cancelada')
    const stored = h.db.assignments.find((a) => a.id === draft.assignment.id)
    if (!stored) throw new Error('rascunho')
    const tenant = h.db.aggregate(stored)
    expect(tenant.recipients.map((r) => [r.childName, r.grade, r.active])).toEqual([
      ['Ana', null, false],
    ])
    const detail = await h.service.get(h.school, draft.assignment.id, GESTAO)
    expect(JSON.stringify(detail)).not.toContain('Nome Pendente')
    expect(JSON.stringify(detail)).not.toContain('Nome Cancelado')
  })
})

describe('o bloco do Admin', () => {
  test('a contagem por fase e as linhas, sem nomes de crianças, objetivo nem fatos', async () => {
    const h = setup()
    const ana = h.db.enroll(h.school, { childName: 'Ana' })
    await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: true },
      GESTAO,
    )
    await h.service.create(
      h.school,
      { lessonSetId: SET, profileIds: [ana.profileId], pass: false },
      GESTAO,
    )
    const view = await h.service.adminView(h.school)
    expect(view.counts).toEqual({
      rascunho: 1,
      agendada: 0,
      em_andamento: 1,
      prazo_encerrado: 0,
      encerrada: 0,
    })
    expect(Object.keys(view.items[0] ?? {}).sort()).toEqual(
      [
        'createdByRole',
        'dueAt',
        'id',
        'kind',
        'lessonSetTitle',
        'phase',
        'recipients',
        'resultsRecordedAt',
        'startsAt',
      ].sort(),
    )
    expect(JSON.stringify(view)).not.toContain('Ana')
  })
})
