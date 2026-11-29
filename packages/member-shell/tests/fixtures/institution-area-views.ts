import type {
  AssignmentView,
  InstitutionChildFileView,
  InstitutionChildrenView,
  InstitutionOverviewView,
  InstitutionProfessionalsView,
  InstitutionSpaceSummaryView,
} from '@sistemazero/core/institutions'

/**
 * Respostas falsas no formato das vistas do core (lote 19, seção 14.4), para o BFF e as leituras
 * da área das instituições. O serviço de verdade é do agente A.
 */

export const INSTITUTION_ID = '11111111-1111-4111-8111-111111111111'
export const PROFILE_ID = '22222222-2222-4222-8222-222222222222'
export const ENROLLMENT_ID = '33333333-3333-4333-8333-333333333333'
export const INVITATION_ID = '44444444-4444-4444-8444-444444444444'
export const ASSIGNMENT_ID = '55555555-5555-4555-8555-555555555555'
export const LESSON_SET_ID = '66666666-6666-4666-8666-666666666666'
export const COURTESY_ID = '77777777-7777-4777-8777-777777777777'
export const LESSON_ID = '88888888-8888-4888-8888-888888888888'

export function summaryView(over: Partial<InstitutionSpaceSummaryView> = {}) {
  return {
    id: INSTITUTION_ID,
    name: 'Clínica Girassol',
    kind: 'clinica',
    status: 'em_uso',
    role: 'coordenacao',
    visit: null,
    viewerName: 'Sílvia Rocha',
    ...over,
  } satisfies InstitutionSpaceSummaryView
}

export function professionalsView(): InstitutionProfessionalsView {
  return {
    canInvite: true,
    professionals: [
      {
        invitationId: INVITATION_ID,
        status: 'active',
        name: 'Camila L.',
        email: null,
        invitedAt: '2026-10-01T12:00:00.000Z',
        expiresAt: '2026-10-15T12:00:00.000Z',
        acceptedAt: '2026-10-03T12:00:00.000Z',
        children: 2,
        plansActive: 1,
      },
    ],
  }
}

export function childRow() {
  return {
    enrollmentId: ENROLLMENT_ID,
    profileId: PROFILE_ID,
    name: 'Davi Pereira',
    age: 13,
    confirmedAt: '2026-11-23T12:00:00.000Z',
    professional: { ref: INVITATION_ID, shortName: 'Camila L.', active: true },
    planPhase: 'em_andamento' as const,
  }
}

export function coordinationChildren(): InstitutionChildrenView {
  return {
    role: 'coordenacao',
    visit: false,
    children: [childRow()],
    professionals: [{ ref: INVITATION_ID, shortName: 'Camila L.' }],
    truncated: false,
  }
}

export function overviewView(): InstitutionOverviewView {
  return {
    institution: {
      id: INSTITUTION_ID,
      name: 'Clínica Girassol',
      kind: 'clinica',
      status: 'em_uso',
      since: '2029-03',
    },
    counts: { children: 1, plansActive: 1, waitingPlan: 0, professionals: 1 },
    professionals: professionalsView().professionals,
    children: [childRow()],
    attention: [{ kind: 'sem-profissional', count: 2 }],
    code: 'GIRASSOL-CRIAR',
    payingFamilies: { count: 7, countedOn: '2026-11-28' },
  }
}

export function assignmentView(over: Partial<AssignmentView> = {}): AssignmentView {
  return {
    id: ASSIGNMENT_ID,
    kind: 'plano',
    status: 'ativa',
    phase: 'em_andamento',
    lessonSet: { id: LESSON_SET_ID, title: 'Nave Contra Asteroides, aulas 1 a 6' },
    course: { id: '99999999-9999-4999-8999-999999999999', title: 'Nave Contra Asteroides' },
    lessons: [{ id: LESSON_ID, number: 1, title: 'A nave se move' }],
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

export function factsView() {
  return {
    lessonsTotal: 1,
    lessonsDone: 1,
    lessonsDoneAt: '2026-11-23T15:00:00.000Z',
    objectivesTotal: 1,
    objectivesPassed: 1,
    objectivesMetAt: '2026-11-23T15:00:00.000Z',
    quizzesTotal: 0,
    quizzesPassed: 0,
    quizBestScore: null,
    verifications: 1,
    didLessons: true,
    metObjectives: true,
    onTime: null,
    doneBeforeStart: false,
    currentLessonId: null,
    opened: true,
    lessonsThisWeek: 1,
  }
}

export function childFileView(
  over: Partial<InstitutionChildFileView> = {},
): InstitutionChildFileView {
  return {
    institution: { id: INSTITUTION_ID, name: 'Clínica Girassol', kind: 'clinica' },
    child: {
      profileId: PROFILE_ID,
      enrollmentId: ENROLLMENT_ID,
      name: 'Theo Martins',
      age: 11,
      level: 'coder',
      authorizedAt: '2026-08-20T12:00:00.000Z',
      confirmedAt: '2026-08-20T12:00:00.000Z',
    },
    plan: {
      assignment: assignmentView(),
      facts: factsView(),
      lessons: [
        {
          lesson: { id: LESSON_ID, number: 1, title: 'A nave se move' },
          available: true,
          completedAt: '2026-11-23T15:00:00.000Z',
          verifications: 1,
          lastVerificationAt: '2026-11-23T14:59:00.000Z',
          objectives: [],
          quiz: { total: 0, passed: 0, passedAt: null },
        },
      ],
    },
    week: {
      since: '2026-11-23T03:00:00.000Z',
      events: [
        { at: '2026-11-23T14:59:00.000Z', lessonId: LESSON_ID, kind: 'verificou', passed: true },
        { at: '2026-11-23T15:00:00.000Z', lessonId: LESSON_ID, kind: 'concluiu', passed: true },
      ],
      truncated: false,
    },
    skills: { month: '2026-11', counts: [{ skill: 'passos', times: 6 }] },
    progressUnavailable: false,
    ...over,
  }
}

export function personView(over: Record<string, unknown> = {}) {
  return {
    invitationId: INVITATION_ID,
    email: 'camila@girassol.com.br',
    role: 'profissional',
    status: 'pending',
    userId: null,
    name: null,
    invitedAt: '2026-11-29T12:00:00.000Z',
    expiresAt: '2026-12-13T12:00:00.000Z',
    acceptedAt: null,
    endedAt: null,
    ...over,
  }
}

export function courtesyItem(over: Record<string, unknown> = {}) {
  return {
    id: COURTESY_ID,
    status: 'indicada',
    childName: 'Ana',
    email: 'familia@exemplo.com',
    indicatedVia: 'instituicao',
    indicatedAt: '2026-11-29T12:00:00.000Z',
    acceptedAt: null,
    lastDay: null,
    renews: false,
    renewalStopped: false,
    endedAt: null,
    endedReason: null,
    rank: null,
    ...over,
  }
}
