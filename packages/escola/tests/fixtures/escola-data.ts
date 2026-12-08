import type {
  InstitutionPersonView,
  SchoolActivityView,
  SchoolChargeSpaceView,
  SchoolClassView,
  SchoolContractSummaryView,
  SchoolDeviceView,
  SchoolImplantationView,
  SchoolImportBatchView,
  SchoolStudentView,
  SchoolYearView,
} from '@sistemazero/core/institutions'
import { schoolImportSummary, suggestedSchoolClassAgeBand } from '@sistemazero/core/institutions'
import { SCHOOL_PRICE_BANDS, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'

/**
 * Os dados de exemplo das telas da gestão (A2), no espírito do canvas (Escola Ipê Amarelo, 88 vagas).
 * Servem aos testes de componente e às provas no navegador. Dado de mentira: não qualifica o serviço.
 */
export const NOW = '2027-03-10T13:00:00.000Z'
export const ESCOLA = '11111111-1111-4111-8111-111111111111'
export const RENATA = '22222222-2222-4222-8222-000000000001'
export const CARLA = '22222222-2222-4222-8222-000000000002'
export const PAULA = '22222222-2222-4222-8222-000000000003'
export const JULIA = '22222222-2222-4222-8222-000000000004'
export const MARCOS = '22222222-2222-4222-8222-000000000005'
export const ANO = '33333333-3333-4333-8333-333333333333'
export const T4A = '44444444-4444-4444-8444-000000000001'
export const T5A = '44444444-4444-4444-8444-000000000002'
export const T5B = '44444444-4444-4444-8444-000000000003'
export const T6A = '44444444-4444-4444-8444-000000000004'

const at = '2027-01-10T12:00:00.000Z'

export const year: SchoolYearView = {
  id: ANO,
  label: '2027',
  startsOn: '2027-02-01',
  endsOn: '2027-12-17',
  status: 'ativo',
  createdAt: at,
  updatedAt: at,
}

function klass(
  id: string,
  name: string,
  grade: SchoolClassView['grade'],
  shift: SchoolClassView['shift'],
  students: number,
  teacher: { userId: string; name: string } | null,
  libraryCovered = false,
): SchoolClassView {
  return {
    id,
    schoolYearId: ANO,
    name,
    grade,
    shift,
    capacity: 40,
    status: 'ativa',
    zappyRule: null,
    zappy: grade === 'ef6' ? 'em_aula' : 'desligado',
    ageBand: suggestedSchoolClassAgeBand(grade),
    rankingEnabled: false,
    teachers: teacher ? [{ ...teacher, role: 'professor', active: true }] : [],
    students,
    libraryCovered,
    endedAt: null,
    createdAt: at,
    updatedAt: at,
  }
}

export const classes: SchoolClassView[] = [
  klass(T4A, '4º A', 'ef4', 'manha', 24, { userId: JULIA, name: 'Júlia Martins' }),
  klass(T5A, '5º A', 'ef5', 'manha', 22, { userId: PAULA, name: 'Paula Ribeiro' }, true),
  klass(T5B, '5º B', 'ef5', 'tarde', 22, { userId: PAULA, name: 'Paula Ribeiro' }, true),
  klass(T6A, '6º A', 'ef6', 'tarde', 20, { userId: MARCOS, name: 'Marcos Lima' }),
]

function person(
  n: number,
  role: InstitutionPersonView['role'],
  status: InstitutionPersonView['status'],
  name: string | null,
  email: string,
  userId: string | null,
): InstitutionPersonView {
  return {
    invitationId: `55555555-5555-4555-8555-${String(n).padStart(12, '0')}`,
    email,
    role,
    status,
    userId,
    name,
    invitedAt: '2027-03-02T12:00:00.000Z',
    expiresAt: '2027-03-16T12:00:00.000Z',
    acceptedAt: status === 'active' ? '2027-01-20T12:00:00.000Z' : null,
    endedAt: null,
  }
}

export const people: InstitutionPersonView[] = [
  person(1, 'gestao', 'active', 'Renata Souza', 'renata.souza@ipeamarelo.edu.br', RENATA),
  person(2, 'coordenacao', 'active', 'Carla Mendes', 'carla.mendes@ipeamarelo.edu.br', CARLA),
  person(3, 'professor', 'active', 'Paula Ribeiro', 'paula.ribeiro@ipeamarelo.edu.br', PAULA),
  person(4, 'professor', 'active', 'Júlia Martins', 'julia.martins@ipeamarelo.edu.br', JULIA),
  person(5, 'professor', 'active', 'Marcos Lima', 'marcos.lima@ipeamarelo.edu.br', MARCOS),
  person(6, 'professor', 'pending', null, 'beatriz.alves@ipeamarelo.edu.br', null),
]

const monthly = schoolMonthlyPrice(88, SCHOOL_PRICE_BANDS)

export const contract: SchoolContractSummaryView = {
  id: '66666666-6666-4666-8666-666666666666',
  status: 'ativo',
  seats: 88,
  seatsUsed: 86,
  seatsReserved: 2,
  seatsFree: 0,
  maxTeachers: 4,
  teachersActive: 3,
  teachersInvited: 1,
  teachersFree: 0,
  priceBands: SCHOOL_PRICE_BANDS.map((band) => ({ ...band })),
  monthly,
  implantationCents: 149_000,
  startsOn: '2027-02-01',
  endsOn: '2027-12-31',
  noticeOn: null,
  noticeDays: 90,
  modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [T5A, T5B] }],
}

export const charges: SchoolChargeSpaceView[] = [
  {
    id: '77777777-7777-4777-8777-000000000001',
    kind: 'mensal',
    month: '2027-03',
    seats: 88,
    amountCents: monthly.totalCents,
    dueOn: '2027-03-10',
    status: 'aberta',
    pixText: '00020126580014br.gov.bcb.pix0136ipe-amarelo-marco',
    invoiceAvailable: false,
    paidAt: null,
  },
  {
    id: '77777777-7777-4777-8777-000000000002',
    kind: 'mensal',
    month: '2027-02',
    seats: 86,
    amountCents: 1_077_400,
    dueOn: '2027-02-10',
    status: 'paga',
    pixText: null,
    invoiceAvailable: true,
    paidAt: '2027-02-09T15:00:00.000Z',
  },
  {
    id: '77777777-7777-4777-8777-000000000003',
    kind: 'implantacao',
    month: '2026-12',
    seats: null,
    amountCents: 149_000,
    dueOn: '2026-12-10',
    status: 'paga',
    pixText: null,
    invoiceAvailable: true,
    paidAt: '2026-12-01T15:00:00.000Z',
  },
]

export const implantation: SchoolImplantationView = {
  steps: [
    {
      id: '88888888-8888-4888-8888-000000000001',
      contractId: contract.id,
      kind: 'encontro',
      title: 'Formação da equipe',
      detail: 'Duas horas, online, com os professores e a gestão.',
      scheduledAt: '2027-01-27T17:00:00.000Z',
      doneAt: null,
      sort: 1,
    },
    {
      id: '88888888-8888-4888-8888-000000000002',
      contractId: contract.id,
      kind: 'passo',
      title: 'Entregar bilhetes e crachás',
      detail: 'Os bilhetes saem duas semanas antes das aulas.',
      scheduledAt: '2027-01-19T12:00:00.000Z',
      doneAt: null,
      sort: 2,
    },
    {
      id: '88888888-8888-4888-8888-000000000003',
      contractId: contract.id,
      kind: 'encontro',
      title: 'Revisão do primeiro mês',
      detail: 'Uma hora, para ajustar turmas, tarefas e o uso dos tablets.',
      scheduledAt: '2027-03-16T18:00:00.000Z',
      doneAt: null,
      sort: 3,
    },
  ],
  done: 0,
  total: 3,
}

function device(
  n: number,
  label: string,
  location: string,
  status: SchoolDeviceView['status'],
  lastEntryAt: string | null,
  lastClassName: string | null,
): SchoolDeviceView {
  return {
    id: `99999999-9999-4999-8999-${String(n).padStart(12, '0')}`,
    label,
    location,
    status,
    statusLabel:
      status === 'pronto'
        ? 'Pronto'
        : status === 'sem_uso'
          ? 'Sem uso'
          : status === 'vencido'
            ? 'Precisa preparar de novo'
            : 'Desligado',
    lastEntryAt,
    lastClassName,
    revokedAt: status === 'desligado' ? '2027-03-01T12:20:00.000Z' : null,
    createdAt: '2027-01-15T12:00:00.000Z',
  }
}

export const devices: SchoolDeviceView[] = [
  device(1, 'Tablet 01', 'Sala de informática', 'pronto', '2027-03-10T13:42:00.000Z', '5º B'),
  device(2, 'Tablet 02', 'Sala de informática', 'pronto', '2027-03-10T13:40:00.000Z', '5º B'),
  device(8, 'Tablet 08', 'Sala de informática', 'sem_uso', '2027-02-25T18:10:00.000Z', '6º A'),
  device(11, 'Tablet 11', 'Biblioteca', 'pronto', '2027-03-09T17:05:00.000Z', '4º A'),
  device(12, 'Tablet 12', 'Biblioteca', 'desligado', '2027-03-01T12:20:00.000Z', '5º A'),
]

export const activities: SchoolActivityView[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001',
    classId: T4A,
    className: '4º A',
    grade: 'ef4',
    status: 'ativa',
    content: {
      kind: 'jornada_aula',
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001',
      revisionId: 'cccccccc-cccc-4ccc-8ccc-000000000001',
      title: 'A porta do farol',
      parentId: 'dddddddd-dddd-4ddd-8ddd-000000000001',
      parentTitle: 'A Chave do Farol',
      number: 1,
    },
    audience: 'turma',
    instruction: null,
    dueAt: null,
    dueOn: null,
    mayContinueAtHome: true,
    createdBy: { userId: JULIA, name: 'Júlia Martins', role: 'professor' },
    createdAt: at,
    openedAt: '2027-03-08T12:00:00.000Z',
    endedAt: null,
    students: 24,
  },
]

function student(
  n: number,
  fullName: string,
  classId: string,
  className: string,
  status: SchoolStudentView['status'],
  enrollment: 'ativa' | 'solicitada' | 'encerrada',
): SchoolStudentView {
  const id = `eeeeeeee-eeee-4eee-8eee-${String(n).padStart(12, '0')}`
  return {
    registrationId: `ffffffff-ffff-4fff-8fff-${String(n).padStart(12, '0')}`,
    fullName,
    birthDate: '2016-03-14',
    guardianEmail: n % 3 === 0 ? null : `familia${n}@email.com`,
    status,
    createdAt: at,
    enrollment: {
      id,
      registrationId: `ffffffff-ffff-4fff-8fff-${String(n).padStart(12, '0')}`,
      classId,
      className,
      schoolYearId: ANO,
      status: enrollment,
      profileId:
        enrollment === 'ativa' ? `12121212-1212-4121-8121-${String(n).padStart(12, '0')}` : null,
      startedAt: '2027-02-01T12:00:00.000Z',
      activatedAt: enrollment === 'ativa' ? '2027-02-02T12:00:00.000Z' : null,
      endedAt: enrollment === 'encerrada' ? '2027-03-01T12:00:00.000Z' : null,
      endedReason: enrollment === 'encerrada' ? 'saiu_da_escola' : null,
      deleteAfter: enrollment === 'encerrada' ? '2027-05-30' : null,
    },
  }
}

export const students: SchoolStudentView[] = [
  student(1, 'Ana Clara Ferreira', T5B, '5º B', 'matriculada', 'ativa'),
  student(2, 'Bruno Tavares', T5B, '5º B', 'matriculada', 'solicitada'),
  student(3, 'Caio Nunes', T5B, '5º B', 'matriculada', 'ativa'),
  student(4, 'Duda Prado', T5B, '5º B', 'arquivada', 'encerrada'),
  student(5, 'Theo Almeida Costa', T5B, '5º B', 'matriculada', 'ativa'),
]

export const importBatch: SchoolImportBatchView = ((): SchoolImportBatchView => {
  const rows: SchoolImportBatchView['rows'] = [
    {
      line: 2,
      outcome: 'ok',
      message: null,
      fullName: 'Theo Almeida Costa',
      className: '5º B',
      birthDate: '2016-03-14',
      birthDateText: '14/03/2016',
      guardianEmail: 'mariana.costa@email.com',
      classId: T5B,
      registrationId: null,
    },
    {
      line: 3,
      outcome: 'ok',
      message: null,
      fullName: 'Bruno Tavares',
      className: '5º B',
      birthDate: '2016-08-21',
      birthDateText: '21/08/2016',
      guardianEmail: null,
      classId: T5B,
      registrationId: null,
    },
    {
      line: 4,
      outcome: 'erro',
      message: 'A data de nascimento não existe. Corrija na planilha.',
      fullName: 'Caio Nunes',
      className: '5º B',
      birthDate: null,
      birthDateText: '31/02/2016',
      guardianEmail: 'renato.nunes@email.com',
      classId: T5B,
      registrationId: null,
    },
    {
      line: 5,
      outcome: 'turma_nao_existe',
      message: 'A turma 7º C não existe no ano letivo.',
      fullName: 'Lia Souza',
      className: '7º C',
      birthDate: '2014-05-02',
      birthDateText: '02/05/2014',
      guardianEmail: 'lia@email.com',
      classId: null,
      registrationId: null,
    },
  ]
  return {
    id: 'abababab-abab-4bab-8bab-ababababab01',
    schoolYearId: ANO,
    status: 'previa',
    fileName: 'alunos-2027.csv',
    rowCount: rows.length,
    createdBy: RENATA,
    createdAt: NOW,
    appliedAt: null,
    summary: schoolImportSummary(rows),
    seats: { contracted: 88, used: 86, reserved: 2, free: 0 },
    rows,
  }
})()
