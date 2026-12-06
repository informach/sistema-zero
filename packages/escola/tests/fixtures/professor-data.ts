import {
  emptySchoolProgressCounts,
  type SchoolActivityDetailView,
  type SchoolActivityResultRowView,
  type SchoolActivityResultsView,
  type SchoolActivityRowProgress,
  type SchoolActivityView,
  type SchoolClassSessionView,
  type SchoolClassStudentView,
  type SchoolClassView,
  type SchoolFormationCourseView,
  type SchoolJourneyView,
  type SchoolLessonCardView,
  type SchoolLibraryView,
  type SchoolTeacherAttentionView,
  type SchoolThreadView,
  schoolActivityProgressLabel,
} from '@sistemazero/core/institutions'
import { classes, implantation, NOW, PAULA, T5A, T5B, T6A } from './escola-data'

/**
 * Os dados de exemplo das telas do professor (A3), no espírito do canvas (a Paula, professora do 5º
 * A e do 5º B da Escola Ipê Amarelo). Servem aos testes de componente e às provas no navegador. Dado
 * de mentira: não qualifica o serviço das escolas nem o Members.
 */
export { NOW, PAULA, T5A, T5B, T6A }

const id = (prefix: string, n: number) =>
  `${prefix.repeat(8)}-${prefix.repeat(4)}-4${prefix.repeat(3)}-8${prefix.repeat(3)}-${String(n).padStart(12, '0')}`

export const ATIVIDADE_5A = id('a', 11)
export const ATIVIDADE_5B = id('a', 12)
export const RASCUNHO_5B = id('a', 13)
export const ENCERRADA_5B = id('a', 14)
export const AULA_3 = id('b', 3)
export const AULA_1 = id('b', 1)
export const AULA_2 = id('b', 2)
export const AULA_ILHA = id('b', 4)
export const CHAVE = id('d', 1)
export const ILHA = id('d', 2)
export const GRUPOS = id('c', 1)
export const PIZZARIA = id('c', 2)
export const MERCADINHO = id('c', 3)
export const AULA_EM_SALA = id('e', 1)
export const THEO = id('f', 6)

/** As turmas da Paula (o 5º A e o 5º B, com a Biblioteca Escolar). */
export const myClasses: SchoolClassView[] = classes.filter((c) => c.id === T5A || c.id === T5B)
/** Uma turma do 6º ano (a janela do Zappy), para a aula em sala. */
export const sixth: SchoolClassView = classes.find((c) => c.id === T6A) as SchoolClassView

const at = '2027-03-02T12:00:00.000Z'

function activity(
  activityId: string,
  klass: SchoolClassView,
  status: SchoolActivityView['status'],
  content: SchoolActivityView['content'],
  extra: Partial<SchoolActivityView> = {},
): SchoolActivityView {
  return {
    id: activityId,
    classId: klass.id,
    className: klass.name,
    grade: klass.grade,
    status,
    content,
    audience: 'turma',
    instruction: {
      version: 2,
      text: 'Teste o farol com e sem a chave.\nDepois conte para um colega o que mudou.',
      createdAt: '2027-03-08T12:00:00.000Z',
    },
    dueAt: '2027-03-17T03:00:00.000Z',
    dueOn: '2027-03-16',
    mayContinueAtHome: true,
    createdBy: { userId: PAULA, name: 'Paula Ribeiro', role: 'professor' },
    createdAt: at,
    openedAt: status === 'rascunho' ? null : '2027-03-08T12:00:00.000Z',
    endedAt: status === 'encerrada' ? '2027-02-27T12:00:00.000Z' : null,
    students: status === 'rascunho' ? 0 : 22,
    ...extra,
  }
}

const farol = {
  kind: 'jornada_aula' as const,
  id: AULA_3,
  revisionId: id('9', 1),
  title: 'A luz do farol',
  parentId: CHAVE,
  parentTitle: 'A Chave do Farol',
  number: 3,
}
const grupos = {
  kind: 'biblioteca_atividade' as const,
  id: GRUPOS,
  revisionId: id('9', 2),
  title: 'Grupos que multiplicam',
  parentId: id('9', 3),
  parentTitle: 'Biblioteca Escolar',
  number: null,
}

export const open5B = activity(ATIVIDADE_5B, myClasses[1] as SchoolClassView, 'ativa', farol)
export const open5A = activity(ATIVIDADE_5A, myClasses[0] as SchoolClassView, 'ativa', grupos, {
  dueOn: '2027-03-12',
})
export const draft5B = activity(RASCUNHO_5B, myClasses[1] as SchoolClassView, 'rascunho', {
  ...farol,
  id: AULA_ILHA,
  title: 'A mesma ilha, com profundidade',
  parentId: ILHA,
  parentTitle: 'A Ilha do Farol',
  number: 1,
})
export const ended5B = activity(ENCERRADA_5B, myClasses[1] as SchoolClassView, 'encerrada', {
  ...farol,
  id: AULA_2,
  title: 'A chave muda o curso',
  number: 2,
})

function row(
  n: number,
  name: string,
  progress: SchoolActivityRowProgress,
  extra: Partial<SchoolActivityResultRowView> = {},
): SchoolActivityResultRowView {
  return {
    enrollmentId: id('f', n),
    name,
    active: true,
    progress,
    label: schoolActivityProgressLabel(progress),
    objectives: {
      passed: progress === 'concluiu' ? 3 : progress === 'nao_comecou' ? 0 : 1,
      total: 3,
    },
    completedAt: progress === 'concluiu' ? '2027-03-09T13:30:00.000Z' : null,
    updatedAt: progress === 'nao_comecou' ? null : '2027-03-10T13:20:00.000Z',
    unreadMessages: 0,
    ...extra,
  }
}

const farolRows: SchoolActivityResultRowView[] = [
  row(1, 'Ana Clara Ferreira', 'concluiu'),
  row(2, 'Bruno Tavares', 'em_andamento'),
  row(3, 'Caio Nunes', 'parou'),
  row(4, 'Duda Prado', 'nao_comecou'),
  row(5, 'Enzo Barros', 'feita_antes', { completedAt: '2027-03-01T13:30:00.000Z' }),
  row(6, 'Theo Almeida Costa', 'para_olhar', { unreadMessages: 1 }),
  row(7, 'Yasmin Rocha', 'sem_acesso', { objectives: null, updatedAt: null }),
]

function counts(rows: readonly SchoolActivityResultRowView[]) {
  const out = emptySchoolProgressCounts()
  for (const r of rows) if (r.progress !== 'sem_leitura') out[r.progress]++
  return out
}

export const results5B: SchoolActivityResultsView = {
  activityId: ATIVIDADE_5B,
  content: farol,
  rows: farolRows,
  counts: counts(farolRows),
  total: 22,
  nextCursor: null,
  progressUnavailable: false,
}

const gruposRows: SchoolActivityResultRowView[] = [
  row(11, 'Alice Moreira', 'concluiu_sem_apoio', { objectives: null }),
  row(12, 'Caio Mendes', 'concluiu_com_apoio', { objectives: null }),
  row(13, 'Gabriel Souto', 'para_olhar', { objectives: null }),
  row(14, 'Helena Dias', 'em_andamento', { objectives: null }),
  row(15, 'Tiago Reis', 'nao_comecou', { objectives: null }),
]

export const results5A: SchoolActivityResultsView = {
  activityId: ATIVIDADE_5A,
  content: grupos,
  rows: gruposRows,
  counts: counts(gruposRows),
  total: 21,
  nextCursor: null,
  progressUnavailable: false,
}

/**
 * O que pede a atenção da Paula, como o serviço das escolas conta (revisão da A3): o trabalho para
 * olhar da biblioteca no 5º A, o recado sem ler da aula aberta do 5º B e os dois de uma encerrada.
 */
export const attention: SchoolTeacherAttentionView = {
  items: [
    { activity: open5A, unreadMessages: 0, helpCalls: 0, toLook: 1 },
    { activity: open5B, unreadMessages: 1, helpCalls: 0, toLook: 0 },
    { activity: ended5B, unreadMessages: 2, helpCalls: 0, toLook: 0 },
  ],
  progressUnavailable: false,
}

export const detail5B: SchoolActivityDetailView = {
  ...open5B,
  instructions: [
    {
      version: 2,
      text: open5B.instruction?.text ?? '',
      createdAt: '2027-03-08T12:00:00.000Z',
      createdBy: PAULA,
    },
    { version: 1, text: 'Teste o farol.', createdAt: at, createdBy: PAULA },
  ],
  recipients: farolRows.map((r, index) => ({
    enrollmentId: r.enrollmentId,
    name: r.name,
    active: true,
    hasProfile: r.progress !== 'sem_acesso',
    contentRevisionId: farol.revisionId,
    instructionVersion: 1,
    seenInstructionVersion: index === 5 ? 1 : null,
    firstOpenedAt: index === 5 ? '2027-03-09T13:00:00.000Z' : null,
    lateJoin: false,
    addedAt: '2027-03-08T12:00:00.000Z',
    unreadMessages: r.unreadMessages,
  })),
  joiners: [
    { enrollmentId: id('f', 30), name: 'Lara Pires', activatedAt: '2027-03-09T12:00:00.000Z' },
  ],
  picked: [],
}

export const draftDetail: SchoolActivityDetailView = {
  ...draft5B,
  instructions: [],
  recipients: [],
  joiners: [],
  picked: [],
  instruction: null,
}

export const thread: SchoolThreadView = {
  activityId: ATIVIDADE_5B,
  enrollmentId: THEO,
  studentName: 'Theo Almeida Costa',
  nextCursor: null,
  // Os mais novos primeiro, como o serviço manda.
  messages: [
    {
      id: id('7', 2),
      author: 'professor',
      kind: 'recado',
      authorName: 'Paula Ribeiro',
      body: 'Boa pergunta! O que o jogo precisa esquecer quando recomeça? Testa sem a chave e me conta.',
      createdAt: '2027-03-10T14:02:00.000Z',
      readAt: null,
    },
    {
      id: id('7', 1),
      author: 'aluno',
      kind: 'recado',
      authorName: 'Theo Almeida Costa',
      body: 'Professora, o farol acende, mas não apaga quando eu começo de novo.',
      createdAt: '2027-03-10T13:38:00.000Z',
      readAt: null,
    },
  ],
}

export const roster: SchoolClassStudentView[] = [
  {
    enrollmentId: id('f', 1),
    name: 'Ana Clara Ferreira',
    status: 'ativa',
    hasProfile: true,
    activatedAt: at,
  },
  {
    enrollmentId: id('f', 2),
    name: 'Bruno Tavares',
    status: 'ativa',
    hasProfile: true,
    activatedAt: at,
  },
  {
    enrollmentId: id('f', 7),
    name: 'Yasmin Rocha',
    status: 'ativa',
    hasProfile: false,
    activatedAt: at,
  },
  {
    enrollmentId: id('f', 30),
    name: 'Lara Pires',
    status: 'solicitada',
    hasProfile: false,
    activatedAt: null,
  },
]

export const journey: SchoolJourneyView = {
  stages: [
    { level: 'noob', title: 'Faísca' },
    { level: 'coder', title: 'Construtor' },
    { level: 'hacker', title: 'Inventor' },
  ],
  stage: {
    level: 'noob',
    title: 'Faísca',
    genre: 'Blocos · Jogo 2D e 3D',
    goal: 'Eu faço o jogo lembrar e decidir.',
    courses: [
      {
        role: 'base2d',
        courseId: CHAVE,
        slug: 'a-chave-do-farol',
        title: 'A Chave do Farol',
        lessons: [
          {
            lessonId: AULA_1,
            title: 'O personagem ganha movimento',
            number: 1,
            minutes: 35,
            completedAt: '2027-02-20T12:00:00.000Z',
          },
          {
            lessonId: AULA_2,
            title: 'A chave muda o curso',
            number: 2,
            minutes: 40,
            completedAt: '2027-02-21T12:00:00.000Z',
          },
          { lessonId: AULA_3, title: 'A luz do farol', number: 3, minutes: 40, completedAt: null },
        ],
      },
      {
        role: 'base3d',
        courseId: ILHA,
        slug: 'a-ilha-do-farol',
        title: 'A Ilha do Farol',
        lessons: [
          {
            lessonId: AULA_ILHA,
            title: 'A mesma ilha, com profundidade',
            number: 1,
            minutes: 45,
            completedAt: null,
          },
        ],
      },
    ],
  },
}

export const lessonCard: SchoolLessonCardView = {
  lessonId: AULA_3,
  courseId: CHAVE,
  courseSlug: 'a-chave-do-farol',
  courseTitle: 'A Chave do Farol',
  title: 'A luz do farol',
  number: 3,
  minutes: 40,
  refs: [{ code: 'EF05CO04', text: 'Criar e simular algoritmos com decisões.' }],
  completedAt: null,
  tabletCompletion: false,
  familyProfileTabletCompletion: false,
}

function libraryActivity(
  activityId: string,
  title: string,
  minutes: number,
  devices: string[],
  description: string,
) {
  return {
    activityId,
    revisionId: id('8', Number(activityId.slice(-2))),
    title,
    description,
    minutes,
    devices,
    startingInstructions: `Escolhe o cenário e monta ${title.toLowerCase()}.`,
    playtest: ['Testa com 3 × 4 e 4 × 3.', 'Inventa um caso novo.'],
    supports: title === 'Grupos que multiplicam' ? ['Versão com grupos já desenhados.'] : [],
    curricularCodes: ['EF05MA08'],
  }
}

export const library: SchoolLibraryView = {
  library: { id: id('9', 3), title: 'Biblioteca Escolar', description: null },
  activities: [
    libraryActivity(
      GRUPOS,
      'Grupos que multiplicam',
      40,
      ['tablet'],
      'Monta uma fábrica que separa itens em grupos iguais e confere o total.',
    ),
    libraryActivity(
      MERCADINHO,
      'Mercadinho do troco',
      50,
      ['tablet', 'desktop'],
      'Completa as contas do caixa e decide o troco com moedas e cédulas.',
    ),
    libraryActivity(
      PIZZARIA,
      'Pizzaria das frações',
      25,
      ['desktop'],
      'Corta pizzas em partes iguais e compara porções.',
    ),
  ],
}

export const session: SchoolClassSessionView = {
  id: AULA_EM_SALA,
  classId: T6A,
  assignmentId: null,
  openedBy: PAULA,
  openedAt: '2027-03-10T18:00:00.000Z',
  closesAt: '2027-03-10T18:50:00.000Z',
  closedAt: null,
  open: true,
  zappy: 'em_aula',
  zappyWindowAllowed: true,
  zappyWindow: false,
  zappyOn: false,
}

export const formation: SchoolFormationCourseView[] = [
  {
    courseId: id('6', 1),
    slug: 'mediador-de-criacao',
    title: 'Mediador de criação',
    subtitle: null,
    description: 'Perguntar em vez de resolver, testar junto e olhar o processo.',
    lessons: [
      {
        lessonId: id('6', 11),
        title: 'O que o aluno aprende criando',
        completedAt: '2027-02-10T12:00:00.000Z',
      },
      { lessonId: id('6', 12), title: 'Perguntar em vez de resolver', completedAt: null },
      { lessonId: id('6', 13), title: 'Testar com a turma', completedAt: null },
      { lessonId: id('6', 14), title: 'Olhar o processo, não só o jogo pronto', completedAt: null },
    ],
  },
  {
    courseId: id('6', 2),
    slug: 'tablets-na-sala',
    title: 'Tablets na sala',
    subtitle: null,
    description: 'Preparar a aula, entrar com o crachá e sair sem perder o trabalho de ninguém.',
    lessons: [
      { lessonId: id('6', 21), title: 'Preparar a aula', completedAt: '2027-02-12T12:00:00.000Z' },
    ],
  },
]

export const meetings = implantation.steps
  .filter((step) => step.kind === 'encontro')
  .map((step, index) => (index === 0 ? { ...step, doneAt: '2027-01-27T19:00:00.000Z' } : step))

export const certificates = [
  {
    id: id('5', 1),
    serial: 'SZ-2027-0001',
    studentName: 'Paula Ribeiro',
    courseTitle: 'Tablets na sala',
    courseId: id('6', 2),
    courseRef: 'tablets-na-sala',
    completedAt: '2027-02-12T12:00:00.000Z',
    issuedAt: '2027-02-12T12:05:00.000Z',
    revokedAt: null,
  },
]
