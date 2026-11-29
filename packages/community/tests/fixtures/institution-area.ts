import type {
  AssignmentSummaryView,
  AssignmentView,
  InstitutionAttendedChildView,
  InstitutionChildFileView,
  InstitutionChildRowView,
  InstitutionCourtesyView,
  InstitutionMuralView,
  InstitutionOverviewView,
  InstitutionProfessionalRowView,
  InstitutionSpaceSummaryView,
} from '@sistemazero/core/institutions'
import type { LessonSetOption } from '@sistemazero/core/lesson-sets'

/**
 * Respostas falsas no formato das vistas do core (lote 19, seção 14.4) para as telas da área. O
 * serviço de verdade é de outro agente; as telas leem só o que o contrato promete.
 */

export const INST = '11111111-1111-4111-8111-111111111111'
export const DAVI = '22222222-2222-4222-8222-222222222222'
export const THEO = '23232323-2323-4232-8232-232323232323'
export const BIA = '24242424-2424-4242-8242-242424242424'
export const ENROLLMENT = '33333333-3333-4333-8333-333333333333'
export const CAMILA = '44444444-4444-4444-8444-444444444444'
export const TANIA = '45454545-4545-4454-8454-454545454545'
export const INVITE = '46464646-4646-4464-8464-464646464646'
export const PLAN = '55555555-5555-4555-8555-555555555555'
export const SET = '66666666-6666-4666-8666-666666666666'
export const COURTESY = '77777777-7777-4777-8777-777777777777'
export const LESSON_1 = '88888888-8888-4888-8888-888888888888'
export const LESSON_2 = '89898989-8989-4898-8898-898989898989'

/** Uma segunda-feira, 30/11/2026, às 14h05 de São Paulo. */
export const NOW = new Date('2026-11-30T17:05:00.000Z')

export function space(
  over: Partial<InstitutionSpaceSummaryView> = {},
): InstitutionSpaceSummaryView {
  return {
    id: INST,
    name: 'Clínica Girassol',
    kind: 'clinica',
    status: 'em_uso',
    role: 'coordenacao',
    visit: null,
    viewerName: 'Sílvia Rocha',
    ...over,
  }
}

export function childRow(over: Partial<InstitutionChildRowView> = {}): InstitutionChildRowView {
  return {
    enrollmentId: ENROLLMENT,
    profileId: DAVI,
    name: 'Davi Pereira',
    age: 13,
    confirmedAt: '2026-11-30T12:00:00.000Z',
    professional: { ref: CAMILA, shortName: 'Camila L.', active: true },
    planPhase: 'em_andamento',
    ...over,
  }
}

export function professionalRows(): InstitutionProfessionalRowView[] {
  return [
    {
      invitationId: CAMILA,
      status: 'active',
      name: 'Camila Lima',
      email: null,
      invitedAt: '2026-10-01T12:00:00.000Z',
      expiresAt: '2026-10-15T12:00:00.000Z',
      acceptedAt: '2026-10-03T12:00:00.000Z',
      children: 2,
      plansActive: 1,
    },
    {
      invitationId: INVITE,
      status: 'pending',
      name: null,
      email: 'tania@girassol.com.br',
      invitedAt: '2026-11-25T12:00:00.000Z',
      expiresAt: '2026-12-09T12:00:00.000Z',
      acceptedAt: null,
      children: 0,
      plansActive: 0,
    },
  ]
}

export function overview(over: Partial<InstitutionOverviewView> = {}): InstitutionOverviewView {
  return {
    institution: {
      id: INST,
      name: 'Clínica Girassol',
      kind: 'clinica',
      status: 'em_uso',
      since: '2029-03',
    },
    counts: { children: 4, plansActive: 1, waitingPlan: 3, professionals: 1 },
    professionals: professionalRows(),
    children: [
      childRow(),
      childRow({
        enrollmentId: '34343434-3434-4343-8343-343434343434',
        profileId: BIA,
        name: 'Bia Lopes',
        age: null,
        professional: null,
        planPhase: null,
      }),
    ],
    attention: [
      { kind: 'sem-profissional', count: 2 },
      { kind: 'convite-vencido', count: 1 },
    ],
    code: 'GIRASSOL-CRIAR',
    payingFamilies: { count: 7, countedOn: '2026-11-29' },
    ...over,
  }
}

export function assignment(over: Partial<AssignmentView> = {}): AssignmentView {
  return {
    id: PLAN,
    kind: 'plano',
    status: 'ativa',
    phase: 'em_andamento',
    lessonSet: { id: SET, title: 'Nave Contra Asteroides, aulas 1 a 6' },
    course: { id: '99999999-9999-4999-8999-999999999999', title: 'Nave Contra Asteroides' },
    lessons: [
      { id: LESSON_1, number: 1, title: 'A nave se move' },
      { id: LESSON_2, number: 2, title: 'A nave atira' },
    ],
    startsAt: '2026-11-20T03:00:00.000Z',
    dueAt: null,
    acceptLate: false,
    grading: false,
    objective: 'Terminar o que começa',
    weeklyLessons: 2,
    reviewOn: null,
    reviewDue: false,
    focusSkills: ['passos'],
    createdBy: { name: 'Camila L.', role: 'profissional' },
    createdAt: '2026-11-20T12:00:00.000Z',
    passedAt: '2026-11-20T12:00:00.000Z',
    endedAt: null,
    resultsRecordedAt: null,
    closedAt: null,
    recipientsCount: 1,
    ...over,
  }
}

export function facts() {
  return {
    lessonsTotal: 2,
    lessonsDone: 1,
    lessonsDoneAt: null,
    objectivesTotal: 1,
    objectivesPassed: 1,
    objectivesMetAt: null,
    quizzesTotal: 0,
    quizzesPassed: 0,
    quizBestScore: null,
    verifications: 1,
    didLessons: false,
    metObjectives: true,
    onTime: null,
    doneBeforeStart: false,
    currentLessonId: LESSON_2,
    opened: true,
    lessonsThisWeek: 1,
  }
}

export function childFile(over: Partial<InstitutionChildFileView> = {}): InstitutionChildFileView {
  return {
    institution: { id: INST, name: 'Clínica Girassol', kind: 'clinica' },
    child: {
      profileId: THEO,
      enrollmentId: ENROLLMENT,
      name: 'Theo Martins',
      age: 11,
      level: 'coder',
      authorizedAt: '2026-08-20T12:00:00.000Z',
      confirmedAt: '2026-08-20T12:00:00.000Z',
    },
    plan: {
      assignment: assignment(),
      facts: facts(),
      lessons: [
        {
          lesson: { id: LESSON_1, number: 1, title: 'A nave se move' },
          available: true,
          completedAt: '2026-11-30T13:30:00.000Z',
          verifications: 1,
          lastVerificationAt: '2026-11-30T13:29:00.000Z',
          objectives: [],
          quiz: { total: 0, passed: 0, passedAt: null },
        },
      ],
    },
    week: {
      since: '2026-11-30T03:00:00.000Z',
      events: [
        { at: '2026-11-30T13:29:00.000Z', lessonId: LESSON_1, kind: 'verificou', passed: true },
        { at: '2026-11-30T13:30:00.000Z', lessonId: LESSON_1, kind: 'concluiu', passed: true },
      ],
      truncated: false,
    },
    skills: { month: '2026-11', counts: [{ skill: 'passos', times: 6 }] },
    progressUnavailable: false,
    ...over,
  }
}

export function attended(): InstitutionAttendedChildView[] {
  return [
    {
      profileId: THEO,
      name: 'Theo Martins',
      age: 11,
      confirmedAt: '2026-08-20T12:00:00.000Z',
      plan: {
        id: PLAN,
        status: 'ativa',
        objective: 'Terminar o que começa',
        weeklyLessons: 2,
        createdAt: '2026-11-20T12:00:00.000Z',
        passedAt: '2026-11-20T12:00:00.000Z',
        reviewOn: '2026-11-30',
        reviewDue: true,
        lessonsTotal: 2,
        lessonsDone: 1,
        lessonsThisWeek: 1,
      },
    },
    {
      profileId: DAVI,
      name: 'Davi Pereira',
      age: 13,
      confirmedAt: '2026-11-23T12:00:00.000Z',
      plan: {
        id: '56565656-5656-4565-8565-565656565656',
        status: 'rascunho',
        objective: 'Ganhar confiança',
        weeklyLessons: 1,
        createdAt: '2026-11-28T12:00:00.000Z',
        passedAt: null,
        reviewOn: null,
        reviewDue: false,
        lessonsTotal: null,
        lessonsDone: null,
        lessonsThisWeek: null,
      },
    },
    {
      profileId: BIA,
      name: 'Bia Lopes',
      age: 9,
      confirmedAt: '2026-11-29T12:00:00.000Z',
      plan: null,
    },
  ]
}

export function lessonSets(): LessonSetOption[] {
  return [
    {
      id: SET,
      title: 'Nave Contra Asteroides, aulas 1 a 6',
      description: null,
      meetings: null,
      course: {
        id: '99999999-9999-4999-8999-999999999999',
        title: 'Nave Contra Asteroides',
        slug: 'nave',
      },
      lessons: [
        { id: LESSON_1, number: 1, title: 'A nave se move' },
        { id: LESSON_2, number: 2, title: 'A nave atira' },
      ],
      skills: ['passos', 'testar'],
    },
  ]
}

export function courtesyView(over: Partial<InstitutionCourtesyView> = {}): InstitutionCourtesyView {
  return {
    institution: { id: INST, name: 'Clínica Girassol', kind: 'clinica' },
    payingFamilies: 7,
    countedOn: '2026-11-29',
    slots: 0,
    open: 0,
    canIndicate: false,
    indicateBlocked: 'sem-vaga',
    courtesies: [],
    ...over,
  }
}

export function muralView(over: Partial<InstitutionMuralView> = {}): InstitutionMuralView {
  return {
    kind: 'clinica',
    toggleable: true,
    on: false,
    consents: null,
    syncedAt: null,
    pendingSync: false,
    ...over,
  }
}

export function planSummary(over: Partial<AssignmentSummaryView> = {}): AssignmentSummaryView {
  return {
    ...assignment(),
    restricted: false,
    recipients: [{ profileId: THEO, childName: 'Theo Martins', active: true }],
    done: 0,
    ...over,
  }
}
