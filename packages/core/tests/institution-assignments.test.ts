import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  ASSIGNMENT_ADMIN_EMPTY_MESSAGE,
  ASSIGNMENT_ADMIN_FOOTNOTE,
  ASSIGNMENT_CHILDREN_LIST_MAX,
  ASSIGNMENT_END_REASONS,
  ASSIGNMENT_FOCUS_SKILLS_MAX,
  ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE,
  ASSIGNMENT_HORIZON_DAYS,
  ASSIGNMENT_INPUT_ISSUES,
  ASSIGNMENT_KIND_LABELS,
  ASSIGNMENT_KINDS,
  ASSIGNMENT_LATE_WINDOW_DAYS,
  ASSIGNMENT_LIST_STATES,
  ASSIGNMENT_MAX_RECIPIENTS,
  ASSIGNMENT_OBJECTIVE_MAX,
  ASSIGNMENT_OBJECTIVE_MIN,
  ASSIGNMENT_OPEN_STATUSES,
  ASSIGNMENT_PHASE_LABELS,
  ASSIGNMENT_PHASES,
  ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE,
  ASSIGNMENT_SITUATIONS,
  ASSIGNMENT_STATE_ISSUES,
  ASSIGNMENT_STATUSES,
  ASSIGNMENT_WEEKLY_LESSONS_MAX,
  type AssignmentAccess,
  type AssignmentKind,
  type AssignmentLessonRef,
  type AssignmentRecipientFacts,
  type AssignmentStatus,
  type AssignmentSummaryView,
  assignmentAccessFor,
  assignmentAdminRowText,
  assignmentDayStart,
  assignmentDone,
  assignmentDueAt,
  assignmentDueDay,
  assignmentGrade,
  assignmentGradingAllowed,
  assignmentKindFor,
  assignmentLateResult,
  assignmentLateUntil,
  assignmentLateWindowOpen,
  assignmentPassCheck,
  assignmentPhase,
  assignmentProgressSentence,
  assignmentRecipientFacts,
  assignmentResultFromFacts,
  assignmentReviewDue,
  assignmentSituation,
  assignmentSituationText,
  assignmentWeekStart,
  INSTITUTION_KINDS,
  INSTITUTION_LINK_ROLES,
  type InstitutionKind,
  type InstitutionLinkRole,
  isAssignmentKind,
  lessonSetGradable,
  parseAssignmentInput,
  parseAssignmentPatch,
  restrictAssignmentSummary,
} from '../src/institutions'
import {
  LESSON_EVIDENCE_MAX_PROFILES,
  type LessonEvidenceLesson,
  type LessonEvidenceResponse,
  type ProfileLessonEvidence,
} from '../src/lesson-sets'
import { saoPauloDayKey } from '../src/time'

const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`
const SET = uuid(50)
const L1 = uuid(1)
const L2 = uuid(2)
const L3 = uuid(3)
const P1 = uuid(101)
const P2 = uuid(102)

/** Quinta-feira, 3 de setembro de 2026, 09:00 em São Paulo. */
const NOW = new Date('2026-09-03T12:00:00.000Z')
const TODAY = '2026-09-03'

describe('vocabulário e listas que viram CHECK', () => {
  test('as listas e os rótulos', () => {
    expect(ASSIGNMENT_KINDS).toEqual(['tarefa', 'plano'])
    expect(ASSIGNMENT_KIND_LABELS).toEqual({ tarefa: 'Tarefa', plano: 'Plano combinado' })
    expect(isAssignmentKind('plano')).toBe(true)
    expect(isAssignmentKind('plano combinado')).toBe(false)
    expect(ASSIGNMENT_STATUSES).toEqual(['rascunho', 'ativa', 'encerrada'])
    expect(ASSIGNMENT_OPEN_STATUSES).toEqual(['rascunho', 'ativa'])
    expect(ASSIGNMENT_END_REASONS).toEqual(['encerrada', 'descartada'])
    expect(ASSIGNMENT_LIST_STATES).toEqual(['abertas', 'encerradas'])
    expect(ASSIGNMENT_PHASES.map((phase) => ASSIGNMENT_PHASE_LABELS[phase])).toEqual([
      'Rascunho',
      'Agendada',
      'Em andamento',
      'Prazo encerrado',
      'Encerrada',
    ])
  })

  test('os tetos', () => {
    expect(ASSIGNMENT_MAX_RECIPIENTS).toBe(60)
    expect(ASSIGNMENT_MAX_RECIPIENTS).toBe(LESSON_EVIDENCE_MAX_PROFILES)
    expect([ASSIGNMENT_OBJECTIVE_MIN, ASSIGNMENT_OBJECTIVE_MAX]).toEqual([3, 120])
    expect(ASSIGNMENT_WEEKLY_LESSONS_MAX).toBe(7)
    expect(ASSIGNMENT_FOCUS_SKILLS_MAX).toBe(3)
    expect(ASSIGNMENT_LATE_WINDOW_DAYS).toBe(30)
    expect(ASSIGNMENT_HORIZON_DAYS).toBe(366)
    expect(ASSIGNMENT_CHILDREN_LIST_MAX).toBe(500)
  })

  test('roda no navegador: só importa os conjuntos, as habilidades, o tempo e o vocabulário', () => {
    const source = readFileSync(join(import.meta.dir, '../src/institutions/assignments.ts'), 'utf8')
    const imports = [...source.matchAll(/^import (type )?\{[^}]*\} from '([^']+)'/gm)].map(
      (m) => `${m[1] ?? ''}${m[2]}`,
    )
    expect(imports.sort()).toEqual(['../skills', '../time', 'type ../lesson-sets', 'type ./index'])
    expect(/from ['"]zod['"]|require\(/.test(source)).toBe(false)
  })
})

describe('o tipo, quem pode e a nota', () => {
  test('o tipo pela instituição', () => {
    expect(assignmentKindFor('escola')).toBe('tarefa')
    expect(assignmentKindFor('clinica')).toBe('plano')
    expect(assignmentKindFor('parceira')).toBe('plano')
  })

  test('a tabela de acesso inteira (4.2)', () => {
    const expected: Record<
      InstitutionKind,
      Partial<Record<InstitutionLinkRole, AssignmentAccess>>
    > = {
      escola: {
        gestao: { create: true, scope: 'todas', facts: true },
        coordenacao: { create: true, scope: 'todas', facts: true },
        professor: { create: true, scope: 'proprias', facts: true },
      },
      clinica: {
        profissional: { create: true, scope: 'atendidas', facts: true },
        coordenacao: { create: false, scope: 'todas', facts: false },
      },
      parceira: {
        profissional: { create: true, scope: 'atendidas', facts: true },
        coordenacao: { create: false, scope: 'todas', facts: false },
      },
    }
    for (const kind of INSTITUTION_KINDS)
      for (const role of INSTITUTION_LINK_ROLES)
        expect(assignmentAccessFor(kind, role)).toEqual(expected[kind][role] ?? null)
  })

  test('a nota só na escola com a grade', () => {
    expect(assignmentGradingAllowed({ kind: 'escola', contractModes: ['grade'] })).toBe(true)
    expect(assignmentGradingAllowed({ kind: 'escola', contractModes: ['codigo', 'grade'] })).toBe(
      true,
    )
    expect(assignmentGradingAllowed({ kind: 'escola', contractModes: ['codigo'] })).toBe(false)
    expect(assignmentGradingAllowed({ kind: 'clinica', contractModes: ['grade'] })).toBe(false)
    expect(assignmentGradingAllowed({ kind: 'parceira', contractModes: [] })).toBe(false)
  })
})

describe('as datas (regra adotada 81)', () => {
  test('o começo é a 00:00 do dia; o prazo, a 00:00 do dia seguinte', () => {
    expect(assignmentDayStart('2026-09-03').toISOString()).toBe('2026-09-03T03:00:00.000Z')
    expect(assignmentDueAt('2026-09-14').toISOString()).toBe('2026-09-15T03:00:00.000Z')
    expect(assignmentDueAt('2026-09-30').toISOString()).toBe('2026-10-01T03:00:00.000Z')
    expect(assignmentDueAt('2026-12-31').toISOString()).toBe('2027-01-01T03:00:00.000Z')
    expect(assignmentDueAt('2028-02-28').toISOString()).toBe('2028-02-29T03:00:00.000Z')
    for (const day of ['2026-02-30', '2026-9-14', '', '2026-09-14T00:00:00Z']) {
      expect(() => assignmentDueAt(day)).toThrow(RangeError)
      expect(() => assignmentDayStart(day)).toThrow(RangeError)
    }
  })

  test('a virada da meia-noite de São Paulo: o prazo vale o dia inteiro', () => {
    const due = assignmentDueAt('2026-09-14')
    expect(saoPauloDayKey(new Date(due.getTime() - 1))).toBe('2026-09-14')
    expect(saoPauloDayKey(due)).toBe('2026-09-15')
    expect(assignmentDueDay(due)).toBe('2026-09-14')
    expect(assignmentDueDay(due.toISOString())).toBe('2026-09-14')
    expect(() => assignmentDueDay('ontem')).toThrow(RangeError)
  })

  test('o horário de verão de São Paulo, pela base de fusos (UTC-2 em dezembro de 2018)', () => {
    expect(assignmentDueAt('2018-11-30').toISOString()).toBe('2018-12-01T02:00:00.000Z')
    expect(assignmentDayStart('2019-01-15').toISOString()).toBe('2019-01-15T02:00:00.000Z')
    for (const day of ['2018-12-10', '2019-02-01', '2026-09-14', '2027-06-30'])
      expect(assignmentDueDay(assignmentDueAt(day))).toBe(day)
    expect(assignmentWeekStart(new Date('2018-12-05T15:00:00.000Z')).toISOString()).toBe(
      '2018-12-03T02:00:00.000Z',
    )
  })

  test('a segunda-feira da semana, no dia de São Paulo', () => {
    const monday = '2026-08-31T03:00:00.000Z'
    expect(assignmentWeekStart(NOW).toISOString()).toBe(monday)
    expect(assignmentWeekStart(new Date('2026-08-31T03:00:00.000Z')).toISOString()).toBe(monday)
    // Domingo 23:59 em São Paulo ainda é a semana que começou na segunda anterior.
    expect(assignmentWeekStart(new Date('2026-09-07T02:59:59.999Z')).toISOString()).toBe(monday)
    expect(assignmentWeekStart(new Date('2026-09-07T03:00:00.000Z')).toISOString()).toBe(
      '2026-09-07T03:00:00.000Z',
    )
    // Segunda 00:30 em UTC ainda é domingo em São Paulo.
    expect(assignmentWeekStart(new Date('2026-08-31T00:30:00.000Z')).toISOString()).toBe(
      '2026-08-24T03:00:00.000Z',
    )
  })

  test('"Rever o plano em" vencido a partir do dia', () => {
    expect(assignmentReviewDue(null, NOW)).toBe(false)
    expect(assignmentReviewDue('2026-09-04', NOW)).toBe(false)
    expect(assignmentReviewDue('2026-09-03', NOW)).toBe(true)
    expect(assignmentReviewDue('2026-09-01', NOW)).toBe(true)
    expect(assignmentReviewDue('torto', NOW)).toBe(false)
  })

  test('a fase', () => {
    const startsAt = '2026-09-07T03:00:00.000Z'
    const dueAt = '2026-09-15T03:00:00.000Z'
    const at = (iso: string) => new Date(iso)
    const phase = (status: AssignmentStatus, now: string, s = startsAt, d: string | null = dueAt) =>
      assignmentPhase({ status, startsAt: s, dueAt: d }, at(now))
    expect(phase('rascunho', '2026-09-20T00:00:00.000Z')).toBe('rascunho')
    expect(phase('encerrada', '2026-09-01T00:00:00.000Z')).toBe('encerrada')
    expect(phase('ativa', '2026-09-07T02:59:59.999Z')).toBe('agendada')
    expect(phase('ativa', startsAt)).toBe('em_andamento')
    expect(phase('ativa', '2026-09-15T02:59:59.999Z')).toBe('em_andamento')
    expect(phase('ativa', dueAt)).toBe('prazo_encerrado')
    expect(phase('ativa', '2027-01-01T00:00:00.000Z', startsAt, null)).toBe('em_andamento')
  })
})

describe('parseAssignmentInput (12.3)', () => {
  const school = { kind: 'tarefa' as AssignmentKind, gradingAllowed: true, now: NOW }
  const clinic = { kind: 'plano' as AssignmentKind, gradingAllowed: false, now: NOW }
  const task = {
    lessonSetId: SET,
    profileIds: [P1, P2],
    pass: true,
    startsOn: TODAY,
    dueOn: '2026-09-14',
  }
  const plan = { lessonSetId: SET, profileIds: [P1], pass: true, objective: 'Começar sem adiar' }
  const fails = (input: unknown, ctx: typeof school, issue: string) =>
    expect(parseAssignmentInput(input, ctx)).toEqual({ ok: false, issue })

  test('a tarefa passada hoje começa agora e vale até o fim do dia da entrega', () => {
    expect(parseAssignmentInput({ ...task, requestId: uuid(7).toUpperCase() }, school)).toEqual({
      ok: true,
      value: {
        requestId: uuid(7),
        lessonSetId: SET,
        profileIds: [P1, P2],
        pass: true,
        startsAt: NOW,
        dueAt: new Date('2026-09-15T03:00:00.000Z'),
        acceptLate: true,
        grading: false,
        objective: null,
        weeklyLessons: null,
        reviewOn: null,
        focusSkills: [],
      },
    })
  })

  test('o começo: dia futuro na 00:00; sem dia, agora ao passar e nulo no rascunho', () => {
    const future = parseAssignmentInput({ ...task, startsOn: '2026-09-07' }, school)
    expect(future.ok && future.value.startsAt?.toISOString()).toBe('2026-09-07T03:00:00.000Z')
    const noDay = parseAssignmentInput({ ...task, startsOn: null }, school)
    expect(noDay.ok && noDay.value.startsAt?.toISOString()).toBe(NOW.toISOString())
    const draft = parseAssignmentInput({ ...task, pass: false, startsOn: undefined }, school)
    expect(draft.ok && draft.value.startsAt).toBeNull()
    // No rascunho o dia de hoje fica na 00:00; quem passa leva para agora (assignmentPassCheck).
    const draftToday = parseAssignmentInput({ ...task, pass: false }, school)
    expect(draftToday.ok && draftToday.value.startsAt?.toISOString()).toBe(
      '2026-09-03T03:00:00.000Z',
    )
  })

  test('as datas vão de hoje a hoje + 366, e a entrega não vem antes do começo', () => {
    fails({ ...task, startsOn: '2026-09-02' }, school, ASSIGNMENT_INPUT_ISSUES.date)
    fails({ ...task, dueOn: '2026-09-02', startsOn: null }, school, ASSIGNMENT_INPUT_ISSUES.date)
    expect(parseAssignmentInput({ ...task, dueOn: '2027-09-04' }, school).ok).toBe(true)
    fails({ ...task, dueOn: '2027-09-05' }, school, ASSIGNMENT_INPUT_ISSUES.date)
    fails({ ...task, dueOn: '14/09/2026' }, school, ASSIGNMENT_INPUT_ISSUES.date)
    fails({ ...task, dueOn: '2026-02-30' }, school, ASSIGNMENT_INPUT_ISSUES.date)
    fails(
      { ...task, startsOn: '2026-09-10', dueOn: '2026-09-09' },
      school,
      ASSIGNMENT_INPUT_ISSUES.dueBeforeStart,
    )
    const sameDay = parseAssignmentInput(
      { ...task, startsOn: '2026-09-10', dueOn: '2026-09-10' },
      school,
    )
    expect(sameDay.ok && sameDay.value.dueAt?.toISOString()).toBe('2026-09-11T03:00:00.000Z')
    const noDue = parseAssignmentInput({ ...task, dueOn: null }, school)
    expect(noDue.ok && noDue.value.dueAt).toBeNull()
  })

  test('cada frase da 12.3', () => {
    expect(Object.values(ASSIGNMENT_INPUT_ISSUES).slice(0, 11)).toEqual([
      'Escolha um conjunto de aulas.',
      'Escolha pelo menos uma criança.',
      'Uma tarefa vai para no máximo 60 crianças.',
      'O plano combinado é de uma criança só.',
      'A data precisa estar entre hoje e daqui a um ano.',
      'A entrega precisa ser no dia do começo ou depois.',
      'O plano combinado não tem prazo de entrega nem nota.',
      'Escreva o objetivo nas palavras da família, com 3 a 120 caracteres.',
      'O ritmo vai de 1 a 7 aulas por semana.',
      'Escolha até três habilidades.',
      'Esta criança não está entre as que você acompanha aqui.',
    ])
    const sixtyOne = Array.from({ length: 61 }, (_, i) => uuid(200 + i))
    fails({ ...task, lessonSetId: 'nave' }, school, ASSIGNMENT_INPUT_ISSUES.lessonSet)
    fails({ ...task, lessonSetId: undefined }, school, ASSIGNMENT_INPUT_ISSUES.lessonSet)
    fails({ ...task, profileIds: [] }, school, ASSIGNMENT_INPUT_ISSUES.children)
    fails({ ...task, profileIds: sixtyOne }, school, ASSIGNMENT_INPUT_ISSUES.maxChildren)
    expect(parseAssignmentInput({ ...task, profileIds: sixtyOne.slice(1) }, school).ok).toBe(true)
    fails({ ...plan, profileIds: [P1, P2] }, clinic, ASSIGNMENT_INPUT_ISSUES.planOneChild)
    fails({ ...plan, dueOn: '2026-09-14' }, clinic, ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    fails({ ...plan, grading: true }, clinic, ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    fails({ ...plan, acceptLate: true }, clinic, ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade)
    fails({ ...plan, objective: undefined }, clinic, ASSIGNMENT_INPUT_ISSUES.objective)
    fails({ ...plan, objective: '  ab ' }, clinic, ASSIGNMENT_INPUT_ISSUES.objective)
    fails({ ...plan, objective: 'a'.repeat(121) }, clinic, ASSIGNMENT_INPUT_ISSUES.objective)
    fails({ ...plan, objective: 'Começar\u0000já' }, clinic, ASSIGNMENT_INPUT_ISSUES.objective)
    for (const weeklyLessons of [0, 8, 2.5, '2'])
      fails({ ...plan, weeklyLessons }, clinic, ASSIGNMENT_INPUT_ISSUES.weeklyLessons)
    fails(
      { ...plan, focusSkills: ['planejar', 'dividir', 'passos', 'testar'] },
      clinic,
      ASSIGNMENT_INPUT_ISSUES.focusSkills,
    )
    fails({ ...plan, focusSkills: ['voar'] }, clinic, ASSIGNMENT_INPUT_ISSUES.focusSkills)
    fails({ ...plan, reviewOn: '2026-09-01' }, clinic, ASSIGNMENT_INPUT_ISSUES.date)
    fails({ ...task, profileIds: [P1, 'davi'] }, school, ASSIGNMENT_INPUT_ISSUES.childOutOfReach)
  })

  test('o plano: de uma criança, sem prazo e sem nota, com objetivo, ritmo, revisão e foco', () => {
    const result = parseAssignmentInput(
      {
        ...plan,
        objective: '  Começar   sem adiar ',
        weeklyLessons: 2,
        reviewOn: '2026-10-08',
        focusSkills: ['passos', 'persistir', 'passos'],
        acceptLate: false,
        grading: false,
      },
      clinic,
    )
    expect(result).toEqual({
      ok: true,
      value: {
        requestId: null,
        lessonSetId: SET,
        profileIds: [P1],
        pass: true,
        startsAt: NOW,
        dueAt: null,
        acceptLate: false,
        grading: false,
        objective: 'Começar sem adiar',
        weeklyLessons: 2,
        reviewOn: '2026-10-08',
        focusSkills: ['passos', 'persistir'],
      },
    })
    // O rascunho do plano ainda não precisa do objetivo, mas já é de uma criança.
    const draft = parseAssignmentInput({ ...plan, pass: false, objective: null }, clinic)
    expect(draft.ok && draft.value.objective).toBeNull()
    fails({ ...plan, pass: false, profileIds: [] }, clinic, ASSIGNMENT_INPUT_ISSUES.children)
  })

  test('a tarefa não tem objetivo: os campos do plano são ignorados', () => {
    const result = parseAssignmentInput(
      {
        ...task,
        objective: 'Algo',
        weeklyLessons: 3,
        reviewOn: '2026-10-01',
        focusSkills: ['criar'],
      },
      school,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.objective).toBeNull()
    expect(result.value.weeklyLessons).toBeNull()
    expect(result.value.reviewOn).toBeNull()
    expect(result.value.focusSkills).toEqual([])
  })

  test('o rascunho sem crianças passa; passar sem crianças, não', () => {
    const draft = parseAssignmentInput({ ...task, pass: false, profileIds: [] }, school)
    expect(draft.ok && draft.value.profileIds).toEqual([])
    const absent = parseAssignmentInput({ ...task, pass: false, profileIds: undefined }, school)
    expect(absent.ok && absent.value.profileIds).toEqual([])
    fails({ ...task, pass: true, profileIds: [] }, school, ASSIGNMENT_INPUT_ISSUES.children)
  })

  test('a nota só onde a grade deixa; o atraso nasce ligado', () => {
    fails(
      { ...task, grading: true },
      { ...school, gradingAllowed: false },
      ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE,
    )
    expect(ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE).toBe(
      'A nota só existe nas tarefas da escola na grade.',
    )
    const graded = parseAssignmentInput({ ...task, grading: true, acceptLate: false }, school)
    expect(graded.ok && [graded.value.grading, graded.value.acceptLate]).toEqual([true, false])
    fails({ ...task, acceptLate: 'sim' }, school, ASSIGNMENT_INPUT_ISSUES.invalid)
  })

  test('crianças repetidas entram uma vez; corpo fora da forma recusa', () => {
    const result = parseAssignmentInput({ ...task, profileIds: [P1, P1.toUpperCase(), P2] }, school)
    expect(result.ok && result.value.profileIds).toEqual([P1, P2])
    fails(null, school, ASSIGNMENT_INPUT_ISSUES.invalid)
    fails({ ...task, pass: 'true' }, school, ASSIGNMENT_INPUT_ISSUES.invalid)
    fails({ ...task, requestId: 'r1' }, school, ASSIGNMENT_INPUT_ISSUES.invalid)
    fails({ ...task, profileIds: P1 }, school, ASSIGNMENT_INPUT_ISSUES.children)
  })
})

describe('parseAssignmentPatch (a tabela da 4.6)', () => {
  const ctx = (
    kind: AssignmentKind,
    status: AssignmentStatus,
    extra: Partial<Parameters<typeof parseAssignmentPatch>[1]> = {},
  ): Parameters<typeof parseAssignmentPatch>[1] => ({
    kind,
    status,
    resultsRecorded: false,
    currentDueAt: assignmentDueAt('2026-09-14'),
    gradingAllowed: true,
    now: NOW,
    ...extra,
  })

  test('rascunho: tudo, com o crivo de criar', () => {
    expect(
      parseAssignmentPatch(
        {
          lessonSetId: SET.toUpperCase(),
          profileIds: [],
          startsOn: '2026-09-07',
          dueOn: '2026-09-18',
          grading: true,
          acceptLate: false,
          objective: 'ignorado na tarefa',
        },
        ctx('tarefa', 'rascunho'),
      ),
    ).toEqual({
      ok: true,
      value: {
        lessonSetId: SET,
        profileIds: [],
        startsAt: new Date('2026-09-07T03:00:00.000Z'),
        dueAt: new Date('2026-09-19T03:00:00.000Z'),
        grading: true,
        acceptLate: false,
      },
    })
    expect(parseAssignmentPatch({}, ctx('tarefa', 'rascunho'))).toEqual({ ok: true, value: {} })
    expect(parseAssignmentPatch({ dueOn: null }, ctx('tarefa', 'rascunho'))).toEqual({
      ok: true,
      value: { dueAt: null },
    })
    expect(
      parseAssignmentPatch({ grading: true }, ctx('tarefa', 'rascunho', { gradingAllowed: false })),
    ).toEqual({ ok: false, issue: ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE })
  })

  test('rascunho: a entrega e o começo comparados também com o que está guardado', () => {
    const stored = ctx('tarefa', 'rascunho', {
      currentStartsAt: assignmentDayStart('2026-09-10'),
      currentDueAt: assignmentDueAt('2026-09-14'),
    })
    expect(parseAssignmentPatch({ dueOn: '2026-09-09' }, stored)).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.dueBeforeStart,
    })
    expect(parseAssignmentPatch({ startsOn: '2026-09-15' }, stored)).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.dueBeforeStart,
    })
    expect(parseAssignmentPatch({ startsOn: '2026-09-14' }, stored).ok).toBe(true)
    expect(parseAssignmentPatch({ startsOn: null, dueOn: '2026-09-09' }, stored).ok).toBe(true)
  })

  test('rascunho do plano: sem prazo, sempre de uma criança', () => {
    expect(parseAssignmentPatch({ dueOn: '2026-09-14' }, ctx('plano', 'rascunho'))).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.planNoDueNoGrade,
    })
    expect(parseAssignmentPatch({ profileIds: [] }, ctx('plano', 'rascunho'))).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.children,
    })
    expect(
      parseAssignmentPatch(
        { objective: 'Terminar o jogo', weeklyLessons: 3 },
        ctx('plano', 'rascunho'),
      ),
    ).toEqual({ ok: true, value: { objective: 'Terminar o jogo', weeklyLessons: 3 } })
  })

  test('tarefa passada: só estender o prazo e mudar o atraso', () => {
    const active = ctx('tarefa', 'ativa')
    expect(parseAssignmentPatch({ dueOn: '2026-09-18', acceptLate: false }, active)).toEqual({
      ok: true,
      value: { dueAt: new Date('2026-09-19T03:00:00.000Z'), acceptLate: false },
    })
    const state = { ok: false, issue: ASSIGNMENT_STATE_ISSUES.afterPass, state: true } as const
    expect(parseAssignmentPatch({ dueOn: '2026-09-14' }, active)).toEqual(state)
    expect(parseAssignmentPatch({ dueOn: '2026-09-10' }, active)).toEqual(state)
    expect(parseAssignmentPatch({ dueOn: null }, active)).toEqual(state)
    expect(
      parseAssignmentPatch({ dueOn: '2026-09-18' }, ctx('tarefa', 'ativa', { currentDueAt: null })),
    ).toEqual(state)
    for (const body of [
      { lessonSetId: SET },
      { profileIds: [P1] },
      { startsOn: '2026-09-10' },
      { grading: true },
      { objective: 'Outro' },
    ])
      expect(parseAssignmentPatch(body, active)).toEqual(state)
    expect(
      parseAssignmentPatch(
        { dueOn: '2026-09-18' },
        ctx('tarefa', 'ativa', { resultsRecorded: true }),
      ),
    ).toEqual({ ok: false, issue: ASSIGNMENT_STATE_ISSUES.resultsRecorded, state: true })
    expect(parseAssignmentPatch({ dueOn: '2027-09-05' }, active)).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.date,
    })
    expect(
      parseAssignmentPatch({ acceptLate: true }, ctx('tarefa', 'ativa', { resultsRecorded: true })),
    ).toEqual({
      ok: true,
      value: { acceptLate: true },
    })
  })

  test('plano em andamento: objetivo, ritmo, revisão e habilidades', () => {
    const active = ctx('plano', 'ativa', { currentDueAt: null })
    expect(
      parseAssignmentPatch(
        {
          objective: ' Persistir ',
          weeklyLessons: null,
          reviewOn: '2026-10-01',
          focusSkills: ['criar'],
        },
        active,
      ),
    ).toEqual({
      ok: true,
      value: {
        objective: 'Persistir',
        weeklyLessons: null,
        reviewOn: '2026-10-01',
        focusSkills: ['criar'],
      },
    })
    expect(parseAssignmentPatch({ objective: null }, active)).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.objective,
    })
    for (const body of [
      { dueOn: '2026-09-20' },
      { profileIds: [P2] },
      { lessonSetId: SET },
      { acceptLate: false },
    ])
      expect(parseAssignmentPatch(body, active)).toEqual({
        ok: false,
        issue: ASSIGNMENT_STATE_ISSUES.planAfterAgree,
        state: true,
      })
  })

  test('encerrada: nada', () => {
    expect(parseAssignmentPatch({ acceptLate: true }, ctx('tarefa', 'encerrada'))).toEqual({
      ok: false,
      issue: 'Esta tarefa já foi encerrada.',
      state: true,
    })
    expect(parseAssignmentPatch({ objective: 'Outro' }, ctx('plano', 'encerrada'))).toEqual({
      ok: false,
      issue: ASSIGNMENT_STATE_ISSUES.planEnded,
      state: true,
    })
    expect(ASSIGNMENT_STATE_ISSUES.afterPass).toBe(
      'Depois de passar, só dá para estender o prazo e mudar o atraso.',
    )
    expect(ASSIGNMENT_STATE_ISSUES.resultsRecorded).toBe(
      'O resultado já foi gravado: o prazo não muda mais.',
    )
    expect(parseAssignmentPatch('{}', ctx('tarefa', 'rascunho'))).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.invalid,
    })
  })
})

describe('assignmentPassCheck (passar o rascunho)', () => {
  test('sem criança, plano sem objetivo e entrega vencida recusam; o começo nunca antes de agora', () => {
    const draft = {
      kind: 'tarefa' as AssignmentKind,
      profileIds: [P1],
      startsAt: assignmentDayStart('2026-09-01'),
      dueAt: assignmentDueAt('2026-09-14'),
      objective: null,
    }
    expect(assignmentPassCheck(draft, NOW)).toEqual({ ok: true, startsAt: NOW })
    const future = assignmentDayStart('2026-09-07')
    expect(assignmentPassCheck({ ...draft, startsAt: future }, NOW)).toEqual({
      ok: true,
      startsAt: future,
    })
    expect(assignmentPassCheck({ ...draft, startsAt: null }, NOW)).toEqual({
      ok: true,
      startsAt: NOW,
    })
    expect(assignmentPassCheck({ ...draft, profileIds: [] }, NOW)).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.children,
    })
    expect(assignmentPassCheck({ ...draft, dueAt: assignmentDueAt('2026-09-02') }, NOW)).toEqual({
      ok: false,
      issue: ASSIGNMENT_INPUT_ISSUES.date,
    })
    // A entrega de hoje ainda vale até o fim do dia.
    expect(assignmentPassCheck({ ...draft, dueAt: assignmentDueAt(TODAY) }, NOW).ok).toBe(true)
    expect(
      assignmentPassCheck({ ...draft, kind: 'plano', dueAt: null, objective: null }, NOW),
    ).toEqual({ ok: false, issue: ASSIGNMENT_INPUT_ISSUES.objective })
  })
})

// ── Os fatos ────────────────────────────────────────────────────────────────────────────────

const LESSONS: AssignmentLessonRef[] = [
  { id: L1, number: 1, title: 'A nave se move' },
  { id: L2, number: 2, title: 'A nave atira' },
  { id: L3, number: 3, title: 'Os asteroides' },
]

const evLesson = (
  id: string,
  opts: { objectives?: [string, boolean][]; quizzes?: number; available?: boolean } = {},
): LessonEvidenceLesson => ({
  lessonId: id,
  title: 'Aula',
  available: opts.available ?? true,
  objectives: (opts.objectives ?? []).map(([checkId, optional]) => ({
    sectionId: 'parte-1',
    checkId,
    label: `Objetivo ${checkId}`,
    optional,
  })),
  quizzes: opts.quizzes ?? 0,
})

const progress = (id: string, p: Partial<ProfileLessonEvidence> = {}): ProfileLessonEvidence => ({
  lessonId: id,
  opened: false,
  completedAt: null,
  verifications: 0,
  lastVerificationAt: null,
  objectives: [],
  quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
  ...p,
})

const passed = (checkId: string, passedAt: string | null, tries = 1) => ({
  sectionId: 'parte-1',
  checkId,
  passedAt,
  tries,
})

/** Três aulas: a 1 sem objetivo, a 2 com dois obrigatórios e um extra, a 3 com um e um quiz. */
const STRUCTURE = [
  evLesson(L1),
  evLesson(L2, {
    objectives: [
      ['a', false],
      ['b', false],
      ['extra', true],
    ],
  }),
  evLesson(L3, { objectives: [['c', false]], quizzes: 1 }),
]

const STARTS_AT = assignmentDayStart(TODAY)
const DUE_AT = assignmentDueAt('2026-09-14')

function facts(
  lessons: ProfileLessonEvidence[],
  opts: {
    structure?: LessonEvidenceLesson[]
    until?: Date
    dueAt?: Date | null
    startsAt?: Date
    profileId?: string
  } = {},
): AssignmentRecipientFacts {
  const until = opts.until ?? NOW
  const evidence: LessonEvidenceResponse = {
    until: until.toISOString(),
    lessons: opts.structure ?? STRUCTURE,
    profiles: [{ profileId: P1, lessons }],
  }
  return assignmentRecipientFacts({
    lessons: LESSONS,
    evidence,
    profileId: opts.profileId ?? P1,
    startsAt: opts.startsAt ?? STARTS_AT,
    dueAt: opts.dueAt === undefined ? DUE_AT : opts.dueAt,
    until,
    weekStart: assignmentWeekStart(until),
  })
}

/** Tudo feito, cada coisa no instante dado. */
const allDone = (at: string, extra: Partial<ProfileLessonEvidence> = {}) => [
  progress(L1, { opened: true, completedAt: at, ...extra }),
  progress(L2, {
    opened: true,
    completedAt: at,
    verifications: 4,
    objectives: [passed('a', at, 1), passed('b', at, 3)],
    ...extra,
  }),
  progress(L3, {
    opened: true,
    completedAt: at,
    verifications: 2,
    objectives: [passed('c', at, 2)],
    quiz: { passed: 1, scoreSum: 90, attempts: 2, passedAt: at },
    ...extra,
  }),
]

describe('assignmentRecipientFacts (5.1 e 5.2)', () => {
  test('nada feito: zerado, a aula da vez é a primeira', () => {
    const f = facts([progress(L1), progress(L2), progress(L3)])
    expect(f).toEqual({
      lessonsTotal: 3,
      lessonsDone: 0,
      lessonsDoneAt: null,
      objectivesTotal: 3,
      objectivesPassed: 0,
      objectivesMetAt: null,
      quizzesTotal: 1,
      quizzesPassed: 0,
      quizBestScore: 0,
      verifications: 0,
      didLessons: false,
      metObjectives: false,
      onTime: false,
      doneBeforeStart: false,
      currentLessonId: L1,
      opened: false,
      lessonsThisWeek: 0,
    })
    expect(assignmentSituation(f, { dueAt: DUE_AT.toISOString() })).toBe('nao_comecou')
    // Perfil que não veio na evidência sai igual.
    expect(facts([], { profileId: P2 })).toEqual(f)
  })

  test('feito antes do começo conta, sem refazer (regra adotada 77)', () => {
    const f = facts(allDone('2026-08-20T15:00:00.000Z'))
    expect(f.didLessons).toBe(true)
    expect(f.metObjectives).toBe(true)
    expect(f.doneBeforeStart).toBe(true)
    expect(f.onTime).toBe(true)
    expect(f.lessonsDoneAt).toBe('2026-08-20T15:00:00.000Z')
    expect(f.objectivesMetAt).toBe('2026-08-20T15:00:00.000Z')
    expect(f.currentLessonId).toBeNull()
    expect(f.verifications).toBe(6)
    const situation = assignmentSituation(f, { dueAt: DUE_AT.toISOString() })
    expect(situation).toBe('ja_tinha_feito')
    expect(assignmentSituationText(situation, f, LESSONS)).toBe('Já tinha feito, em agosto')
  })

  test('aula fora do ar sai da conta (regra adotada 76): despublicada ou apagada', () => {
    const at = '2026-09-02T15:00:00.000Z'
    const done = allDone(at)
    // A aula 2 saiu do ar: os objetivos dela não contam, e o que foi feito nela também não.
    const structure = [STRUCTURE[0]!, evLesson(L2, { available: false }), STRUCTURE[2]!]
    const f = facts([done[0]!, progress(L2), done[2]!], { structure })
    expect([f.lessonsTotal, f.lessonsDone, f.objectivesTotal, f.objectivesPassed]).toEqual([
      2, 2, 1, 1,
    ])
    expect(f.didLessons).toBe(true)
    expect(f.metObjectives).toBe(true)
    // A aula apagada (ausente da evidência) também sai.
    const deleted = facts([done[0]!, done[2]!], { structure: [STRUCTURE[0]!, STRUCTURE[2]!] })
    expect(deleted.lessonsTotal).toBe(2)
    expect(deleted.didLessons).toBe(true)
    expect(assignmentProgressSentence(deleted, { kind: 'tarefa', weeklyLessons: null })).toBe(
      '2 de 2 aulas feitas.',
    )
  })

  test('todas fora do ar: nada a contar', () => {
    const structure = STRUCTURE.map((lesson) => ({ ...lesson, available: false }))
    const f = facts(allDone('2026-09-02T15:00:00.000Z'), { structure })
    expect([f.lessonsTotal, f.objectivesTotal, f.quizzesTotal]).toEqual([0, 0, 0])
    expect(f.didLessons).toBe(false)
    expect(f.metObjectives).toBeNull()
    expect(f.quizBestScore).toBeNull()
    expect(f.currentLessonId).toBeNull()
    const situation = assignmentSituation(f, { dueAt: DUE_AT.toISOString() })
    expect(situation).toBe('fora_do_ar')
    expect(assignmentSituationText(situation, f, LESSONS)).toBe('Fora do ar')
    expect(assignmentProgressSentence(f, { kind: 'tarefa', weeklyLessons: null })).toBe(
      'As aulas desta tarefa saíram do ar.',
    )
    expect(assignmentProgressSentence(f, { kind: 'plano', weeklyLessons: 2 })).toBe(
      'As aulas deste plano combinado saíram do ar.',
    )
  })

  test('sem objetivos obrigatórios, "cumpriu" não se aplica (null)', () => {
    const structure = [evLesson(L1), evLesson(L2, { objectives: [['extra', true]] }), evLesson(L3)]
    const at = '2026-09-04T15:00:00.000Z'
    const f = facts(
      [
        progress(L1, { completedAt: at }),
        progress(L2, { completedAt: at }),
        progress(L3, { completedAt: at }),
      ],
      { structure, dueAt: null, until: new Date('2026-09-05T00:00:00.000Z') },
    )
    expect(f.metObjectives).toBeNull()
    expect(f.objectivesMetAt).toBeNull()
    expect(f.didLessons).toBe(true)
    expect(f.onTime).toBeNull()
    expect(assignmentDone(f)).toBe(true)
    const situation = assignmentSituation(f, { dueAt: null })
    expect(situation).toBe('concluiu')
    expect(assignmentSituationText(situation, f, LESSONS)).toBe('Concluiu')
  })

  test('no prazo e com atraso, na virada da meia-noite de São Paulo', () => {
    const after = new Date('2026-09-20T12:00:00.000Z')
    // 23:59:59,999 de 14 de setembro em São Paulo: no prazo.
    const lastMoment = facts(allDone('2026-09-15T02:59:59.999Z'), { until: after })
    expect(lastMoment.onTime).toBe(true)
    expect(assignmentSituation(lastMoment, { dueAt: DUE_AT.toISOString() })).toBe(
      'concluiu_no_prazo',
    )
    // 00:00 de 15 de setembro: com atraso.
    const late = facts(allDone('2026-09-15T03:00:00.000Z'), { until: after })
    expect(late.onTime).toBe(false)
    expect(late.didLessons).toBe(true)
    const situation = assignmentSituation(late, { dueAt: DUE_AT.toISOString() })
    expect(situation).toBe('concluiu_com_atraso')
    expect(assignmentSituationText(situation, late, LESSONS)).toBe('Concluiu com atraso')
    expect(assignmentSituationText('concluiu_no_prazo', lastMoment, LESSONS)).toBe(
      'Concluiu no prazo',
    )
    // As aulas no prazo e o último objetivo depois: não foi no prazo.
    const objectiveLate = allDone('2026-09-10T12:00:00.000Z')
    objectiveLate[2] = {
      ...objectiveLate[2]!,
      objectives: [passed('c', '2026-09-16T12:00:00.000Z', 5)],
    }
    expect(facts(objectiveLate, { until: after }).onTime).toBe(false)
  })

  test('evidência depois do corte é ignorada (o resultado do prazo usa until = dueAt)', () => {
    const f = facts(allDone('2026-09-15T03:00:00.001Z'), { until: DUE_AT })
    expect(f.lessonsDone).toBe(0)
    expect(f.objectivesPassed).toBe(0)
    expect(f.didLessons).toBe(false)
    expect(f.onTime).toBe(false)
    // No instante exato do corte ainda entra (o members lê até o corte, inclusive).
    const atCut = facts(allDone(DUE_AT.toISOString()), { until: DUE_AT })
    expect(atCut.lessonsDone).toBe(3)
    expect(atCut.onTime).toBe(false)
  })

  test('a semana: de segunda 00:00 de São Paulo até o corte', () => {
    const f = facts([
      progress(L1, { completedAt: '2026-08-31T02:59:59.999Z' }), // domingo 23:59 em São Paulo
      progress(L2, { completedAt: '2026-08-31T03:00:00.000Z' }), // segunda 00:00
      progress(L3, { completedAt: '2026-09-02T18:00:00.000Z' }),
    ])
    expect(f.lessonsDone).toBe(3)
    expect(f.lessonsThisWeek).toBe(2)
    expect(assignmentProgressSentence(f, { kind: 'plano', weeklyLessons: 2 })).toBe(
      '2 de 2 aulas feitas nesta semana.',
    )
    expect(assignmentProgressSentence(f, { kind: 'plano', weeklyLessons: 1 })).toBe(
      '2 de 1 aula feita nesta semana.',
    )
    expect(assignmentProgressSentence(f, { kind: 'plano', weeklyLessons: null })).toBe(
      '3 de 3 aulas feitas.',
    )
    expect(assignmentProgressSentence(f, { kind: 'tarefa', weeklyLessons: 2 })).toBe(
      '3 de 3 aulas feitas.',
    )
  })

  test('a aula da vez: a primeira sem conclusão ou com objetivo por cumprir', () => {
    const at = '2026-09-02T15:00:00.000Z'
    const done = allDone(at)
    const f = facts([done[0]!, progress(L2, { opened: true, verifications: 2 }), progress(L3)])
    expect(f.currentLessonId).toBe(L2)
    expect(f.opened).toBe(true)
    const situation = assignmentSituation(f, { dueAt: DUE_AT.toISOString() })
    expect(situation).toBe('fazendo')
    expect(assignmentSituationText(situation, f, LESSONS)).toBe('Fazendo a aula 2')
    expect(assignmentProgressSentence(f, { kind: 'tarefa', weeklyLessons: null })).toBe(
      '1 de 3 aulas feitas.',
    )
    // A aula 2 concluída, mas com um objetivo novo por cumprir: ela continua sendo a da vez.
    const missing = facts([done[0]!, { ...done[1]!, objectives: [passed('a', at)] }, progress(L3)])
    expect(missing.currentLessonId).toBe(L2)
    // Sem número no retrato, o título.
    expect(
      assignmentSituationText('fazendo', f, [
        LESSONS[0]!,
        { id: L2, number: null, title: ' A  nave ' },
      ]),
    ).toBe('Fazendo “A nave”')
  })

  test('objetivo cumprido continua cumprido; o que saiu da estrutura não conta', () => {
    const f = facts([
      progress(L1),
      progress(L2, {
        verifications: 9,
        lastVerificationAt: '2026-09-02T20:00:00.000Z',
        objectives: [
          passed('a', '2026-09-01T10:00:00.000Z', 5),
          passed('removido', '2026-09-01T10:00:00.000Z', 1),
          passed('b', null, 4),
        ],
      }),
      progress(L3),
    ])
    expect(f.objectivesPassed).toBe(1)
    expect(f.objectivesTotal).toBe(3)
    expect(f.metObjectives).toBe(false)
    expect(f.opened).toBe(true)
    expect(f.currentLessonId).toBe(L1)
  })

  test('o quiz: a média da melhor tentativa, o sem tentativa vale 0', () => {
    const structure = [evLesson(L1, { quizzes: 2 }), evLesson(L2, { quizzes: 1 }), evLesson(L3)]
    const f = facts(
      [
        progress(L1, { quiz: { passed: 2, scoreSum: 175, attempts: 3, passedAt: null } }),
        progress(L2, { quiz: { passed: 5, scoreSum: 400, attempts: 1, passedAt: null } }),
        progress(L3),
      ],
      { structure },
    )
    expect(f.quizzesTotal).toBe(3)
    // O que passa do teto de cada aula é cortado: 2 + 1 aprovados, 175 + 100.
    expect(f.quizzesPassed).toBe(3)
    expect(f.quizBestScore).toBe(92) // 275 / 3 = 91,67
    const half = facts(
      [
        progress(L1, { quiz: { passed: 1, scoreSum: 175, attempts: 1, passedAt: null } }),
        progress(L2),
        progress(L3),
      ],
      { structure: [evLesson(L1, { quizzes: 2 }), evLesson(L2), evLesson(L3)] },
    )
    expect(half.quizBestScore).toBe(88) // 87,5 sobe
  })
})

describe('assignmentGrade (regra adotada 85)', () => {
  const grade = (
    objectivesPassed: number,
    objectivesTotal: number,
    quizBestScore: number | null,
    quizzesTotal = quizBestScore === null ? 0 : 1,
  ) => assignmentGrade({ objectivesPassed, objectivesTotal, quizBestScore, quizzesTotal }, true)

  test('7 pelos objetivos e 3 pelo quiz', () => {
    expect(grade(7, 7, 100)).toBe(10)
    expect(grade(5, 7, 80)).toBe(7.4)
    expect(grade(0, 7, 0)).toBe(0)
    expect(grade(7, 7, 0)).toBe(7)
    expect(grade(0, 4, 100)).toBe(3)
  })

  test('sem quiz, os objetivos valem 10; sem objetivo, o quiz vale 10', () => {
    expect(grade(3, 4, null)).toBe(7.5)
    expect(grade(4, 4, null)).toBe(10)
    expect(grade(0, 0, 88)).toBe(8.8)
    expect(grade(0, 0, 0)).toBe(0)
  })

  test('sem nenhum dos dois, ou sem nota, null', () => {
    expect(grade(0, 0, null)).toBeNull()
    expect(
      assignmentGrade(
        { objectivesPassed: 7, objectivesTotal: 7, quizBestScore: 100, quizzesTotal: 1 },
        false,
      ),
    ).toBeNull()
  })

  test('uma casa decimal, para cima no meio, sem erro de ponto flutuante', () => {
    expect(grade(1, 2, 45)).toBe(4.9) // 3,5 + 1,35 = 4,85
    expect(grade(1, 8, null)).toBe(1.3) // 1,25
    expect(grade(2, 3, null)).toBe(6.7) // 6,666…
    expect(grade(1, 3, null)).toBe(3.3) // 3,333…
    expect(grade(0, 0, 45)).toBe(4.5)
    expect(grade(2, 3, 35)).toBe(5.7) // 4,666… + 1,05 = 5,716…
  })

  test('a nota dos fatos: o que a plataforma confere', () => {
    const f = facts(allDone('2026-09-02T15:00:00.000Z'))
    expect(assignmentGrade(f, true)).toBe(9.7) // 7 + 3 × 0,9
  })

  test('lessonSetGradable: objetivo obrigatório ou quiz numa aula no ar', () => {
    expect(lessonSetGradable(STRUCTURE)).toBe(true)
    expect(lessonSetGradable([evLesson(L1), evLesson(L2, { objectives: [['x', true]] })])).toBe(
      false,
    )
    expect(lessonSetGradable([evLesson(L1, { quizzes: 1, available: false })])).toBe(false)
    expect(lessonSetGradable([evLesson(L1, { quizzes: 1 })])).toBe(true)
    expect(lessonSetGradable([])).toBe(false)
  })
})

describe('o resultado e o atraso (5.4, regra adotada 83)', () => {
  test('o atraso dentro e fora dos 30 dias', () => {
    // Entrega até 14 de setembro: o prazo é 15/09 00:00; a janela vai até 15/10 00:00 (exclusivo).
    expect(assignmentLateUntil(DUE_AT).toISOString()).toBe('2026-10-15T03:00:00.000Z')
    const open = (now: string, acceptLate = true, dueAt: Date | string | null = DUE_AT) =>
      assignmentLateWindowOpen({ acceptLate, dueAt }, new Date(now))
    expect(open('2026-09-15T02:59:59.999Z')).toBe(false) // ainda no prazo
    expect(open('2026-09-15T03:00:00.000Z')).toBe(true)
    expect(open('2026-10-14T12:00:00.000Z')).toBe(true) // 29 dias e meio depois
    expect(open('2026-10-15T02:59:59.999Z')).toBe(true) // 23:59 do 30º dia em São Paulo
    expect(open('2026-10-15T03:00:00.000Z')).toBe(false)
    expect(open('2026-11-30T12:00:00.000Z')).toBe(false)
    expect(open('2026-09-20T12:00:00.000Z', false)).toBe(false) // atraso desligado
    expect(open('2026-09-20T12:00:00.000Z', true, null)).toBe(false) // sem prazo
    expect(open('2026-09-20T12:00:00.000Z', true, DUE_AT.toISOString())).toBe(true)
  })

  test('gravado no prazo; o atraso muda "fez" e "cumpriu", e nunca "no prazo" nem a nota', () => {
    const half = allDone('2026-09-10T12:00:00.000Z')
    half[2] = progress(L3, { opened: true })
    const atDue = facts(half, { until: DUE_AT })
    const result = assignmentResultFromFacts(atDue, {
      cutoffAt: DUE_AT,
      recordedAt: new Date('2026-09-15T03:05:00.000Z'),
      grading: true,
    })
    expect(result).toEqual({
      recordedAt: '2026-09-15T03:05:00.000Z',
      cutoffAt: '2026-09-15T03:00:00.000Z',
      updatedAt: '2026-09-15T03:05:00.000Z',
      lessonsTotal: 3,
      lessonsDone: 2,
      lessonsDoneAt: null,
      objectivesTotal: 3,
      objectivesPassed: 2,
      objectivesMetAt: null,
      quizzesTotal: 1,
      quizzesPassed: 0,
      quizBestScore: 0,
      verifications: 4,
      didLessons: false,
      metObjectives: false,
      onTime: false,
      doneBeforeStart: false,
      grade: 4.7, // 7 × 2/3
    })
    const later = new Date('2026-09-20T12:00:00.000Z')
    const fresh = facts(
      allDone('2026-09-10T12:00:00.000Z')
        .slice(0, 2)
        .concat(allDone('2026-09-18T12:00:00.000Z')[2]!),
      {
        until: later,
      },
    )
    const updated = assignmentLateResult(result, fresh, later)
    expect(updated.didLessons).toBe(true)
    expect(updated.metObjectives).toBe(true)
    expect(updated.lessonsDoneAt).toBe('2026-09-18T12:00:00.000Z')
    expect(updated.quizBestScore).toBe(90)
    expect(updated.updatedAt).toBe(later.toISOString())
    expect([updated.onTime, updated.grade, updated.doneBeforeStart]).toEqual([false, 4.7, false])
    expect([updated.recordedAt, updated.cutoffAt]).toEqual([result.recordedAt, result.cutoffAt])
    expect(
      assignmentResultFromFacts(atDue, { cutoffAt: DUE_AT, recordedAt: DUE_AT, grading: false })
        .grade,
    ).toBeNull()
  })
})

describe('as frases (12.2 e 12.4)', () => {
  test('as situações na ordem do contrato', () => {
    expect(ASSIGNMENT_SITUATIONS).toEqual([
      'concluiu_no_prazo',
      'concluiu_com_atraso',
      'concluiu',
      'ja_tinha_feito',
      'fazendo',
      'nao_comecou',
      'fora_do_ar',
    ])
    const nothing = facts([progress(L1), progress(L2), progress(L3)])
    expect(assignmentSituationText('nao_comecou', nothing, LESSONS)).toBe('Ainda não começou')
    expect(assignmentSituationText('ja_tinha_feito', nothing, LESSONS)).toBe('Já tinha feito')
    expect(assignmentSituationText('fazendo', nothing, [])).toBe('Fazendo as aulas')
    expect(ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE).toBe('Não foi possível ler o andamento agora.')
  })

  test('a linha do Admin, sem nome de criança', () => {
    const base = {
      id: uuid(70),
      lessonSetTitle: 'Nave Contra Asteroides, aulas 1 a 3',
      resultsRecordedAt: null,
      createdByRole: 'professor' as const,
    }
    expect(
      assignmentAdminRowText({
        ...base,
        kind: 'tarefa',
        recipients: 28,
        phase: 'em_andamento',
        startsAt: '2026-09-03T03:00:00.000Z',
        dueAt: assignmentDueAt('2026-09-14').toISOString(),
      }),
    ).toBe(
      'Tarefa · Nave Contra Asteroides, aulas 1 a 3 · 28 crianças · de 3 a 14 de setembro · Em andamento',
    )
    expect(
      assignmentAdminRowText({
        ...base,
        kind: 'plano',
        lessonSetTitle: 'A Chave do Farol, aulas 1 a 3',
        recipients: 1,
        phase: 'em_andamento',
        startsAt: '2026-09-03T15:00:00.000Z',
        dueAt: null,
        createdByRole: 'profissional',
      }),
    ).toBe('Plano combinado · A Chave do Farol, aulas 1 a 3 · 1 criança · Em andamento')
    const row = (startsAt: string | null, dueAt: string | null) =>
      assignmentAdminRowText({
        ...base,
        kind: 'tarefa',
        recipients: 2,
        phase: 'rascunho',
        startsAt,
        dueAt,
      })
    expect(row('2026-08-28T03:00:00.000Z', assignmentDueAt('2026-09-05').toISOString())).toBe(
      'Tarefa · Nave Contra Asteroides, aulas 1 a 3 · 2 crianças · de 28 de agosto a 5 de setembro · Rascunho',
    )
    expect(row('2026-12-20T03:00:00.000Z', assignmentDueAt('2027-01-10').toISOString())).toContain(
      '· de 20 de dezembro de 2026 a 10 de janeiro de 2027 ·',
    )
    expect(row('2026-09-01T03:00:00.000Z', assignmentDueAt('2026-09-14').toISOString())).toContain(
      '· de 1º a 14 de setembro ·',
    )
    expect(row(null, assignmentDueAt('2026-09-14').toISOString())).toContain(
      '· até 14 de setembro ·',
    )
    expect(row('2026-09-01T03:00:00.000Z', null)).toContain('· sem prazo ·')
    expect(ASSIGNMENT_ADMIN_FOOTNOTE).toBe(
      'A equipe vê só a lista. O andamento de cada criança fica com quem passou a tarefa e com a família.',
    )
    expect(ASSIGNMENT_ADMIN_EMPTY_MESSAGE).toBe('Nenhuma tarefa ou plano combinado ainda.')
  })

  test('nenhuma frase usa artigo ou pronome para a criança, travessão ou a palavra Kids', () => {
    const at = '2026-09-02T15:00:00.000Z'
    const samples: AssignmentRecipientFacts[] = [
      facts([progress(L1), progress(L2), progress(L3)]),
      facts(allDone('2026-08-20T15:00:00.000Z')),
      facts(allDone(at)),
      facts([allDone(at)[0]!, progress(L2), progress(L3)]),
      facts(allDone(at), { structure: STRUCTURE.map((l) => ({ ...l, available: false })) }),
    ]
    const texts: string[] = [
      ...Object.values(ASSIGNMENT_INPUT_ISSUES),
      ...Object.values(ASSIGNMENT_STATE_ISSUES),
      ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE,
      ASSIGNMENT_PROGRESS_UNAVAILABLE_MESSAGE,
      ASSIGNMENT_ADMIN_FOOTNOTE,
      ASSIGNMENT_ADMIN_EMPTY_MESSAGE,
      ...Object.values(ASSIGNMENT_KIND_LABELS),
      ...Object.values(ASSIGNMENT_PHASE_LABELS),
    ]
    for (const f of samples) {
      for (const situation of ASSIGNMENT_SITUATIONS)
        texts.push(assignmentSituationText(situation, f, LESSONS))
      for (const kind of ASSIGNMENT_KINDS)
        for (const weeklyLessons of [null, 1, 2])
          texts.push(assignmentProgressSentence(f, { kind, weeklyLessons }))
    }
    for (const text of texts) {
      const padded = ` ${text.toLowerCase().replace(/[.,:;]/g, ' ')} `
      for (const word of [
        ' ele ',
        ' ela ',
        ' dele ',
        ' dela ',
        ' nele ',
        ' nela ',
        ' lhe ',
        ' seu ',
        ' sua ',
      ])
        expect(padded.includes(word)).toBe(false)
      for (const article of [' o aluno', ' a aluna', ' o menino', ' a menina'])
        expect(padded.includes(article)).toBe(false)
      expect(/[—–]/.test(text)).toBe(false)
      expect(/kids/i.test(text)).toBe(false)
      expect(/etapa/i.test(text)).toBe(false)
    }
  })
})

describe('restrictAssignmentSummary (a coordenação da clínica e da parceira)', () => {
  test('tira conjunto, aulas, objetivo, ritmo, habilidades e fatos', () => {
    const full: AssignmentSummaryView = {
      id: uuid(80),
      kind: 'plano',
      status: 'ativa',
      phase: 'em_andamento',
      lessonSet: { id: SET, title: 'A Chave do Farol, aulas 1 a 3' },
      course: { id: uuid(81), title: 'A Chave do Farol' },
      lessons: LESSONS,
      startsAt: '2026-09-03T15:00:00.000Z',
      dueAt: null,
      acceptLate: false,
      grading: false,
      objective: 'Começar sem adiar',
      weeklyLessons: 2,
      reviewOn: '2026-10-08',
      reviewDue: false,
      focusSkills: ['passos', 'persistir'],
      createdBy: { name: 'Camila L.', role: 'profissional' },
      createdAt: '2026-09-03T15:00:00.000Z',
      passedAt: '2026-09-03T15:00:00.000Z',
      endedAt: null,
      resultsRecordedAt: '2026-09-03T15:00:00.000Z',
      closedAt: '2026-09-03T15:00:00.000Z',
      recipientsCount: 1,
      restricted: false,
      recipients: [{ profileId: P1, childName: 'Davi P.', active: true }],
      done: 1,
    }
    const before = JSON.stringify(full)
    const restricted = restrictAssignmentSummary(full)
    expect(JSON.stringify(full)).toBe(before)
    expect(restricted).toEqual({
      id: uuid(80),
      kind: 'plano',
      status: 'ativa',
      phase: 'em_andamento',
      lessonSet: { id: '', title: '' },
      course: { id: '', title: '' },
      lessons: [],
      startsAt: '2026-09-03T15:00:00.000Z',
      dueAt: null,
      acceptLate: false,
      grading: false,
      objective: null,
      weeklyLessons: null,
      reviewOn: null,
      reviewDue: false,
      focusSkills: [],
      createdBy: { name: 'Camila L.', role: 'profissional' },
      createdAt: '2026-09-03T15:00:00.000Z',
      passedAt: '2026-09-03T15:00:00.000Z',
      endedAt: null,
      resultsRecordedAt: null,
      closedAt: null,
      recipientsCount: 1,
      restricted: true,
      recipients: [{ profileId: P1, childName: 'Davi P.', active: true }],
      done: null,
    })
    const json = JSON.stringify(restricted)
    for (const leaked of ['Chave', 'Começar', 'passos', 'persistir', '2026-10-08', SET])
      expect(json.includes(leaked)).toBe(false)
  })
})
