import 'server-only'
import {
  isSchoolWallDecision,
  SCHOOL_WALL_REASON_MAX,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import { SchoolRoomActionReasonSchema } from '@sistemazero/core/multiplayer/school-rooms'
import { GuidePlanningSchema } from '@sistemazero/core/pedagogical-planning'
import {
  errorResponse,
  escolaCaller,
  gatewayCall,
  isRecord,
  isUuid,
  readBody,
  relay,
  schoolPath,
} from './space-bff'

/**
 * As mutações das telas da gestão (A2) e do professor (A3) pelo BFF `/api/escola/*`, numa tabela
 * só. Cada entrada diz o método, o caminho do app (com `:id` para os uuids), o caminho no espaço da
 * escola, quem a tela deixa chamar e os campos que o corpo pode levar (o resto é jogado fora). O
 * serviço das escolas repete a conferência da função, das réguas, da escola e da turma.
 */

type Method = 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type Body = Record<string, unknown>

const GESTAO: readonly SchoolStaffRole[] = ['gestao']
const ORGANIZAR: readonly SchoolStaffRole[] = ['gestao', 'coordenacao']
/** Quem dá aula (A3): o professor (só nas turmas dele, o serviço confere), a gestão e a coordenação. */
const EQUIPE: readonly SchoolStaffRole[] = ['gestao', 'coordenacao', 'professor']
/** Multiplayer na escola: quem cuida das salas de jogo da turma (a gestão só vê a unidade). */
const SALAS_DE_JOGO: readonly SchoolStaffRole[] = ['coordenacao', 'professor']

export interface SpaceRoute {
  method: Method
  /** Os pedaços depois de `/api/escola/`; `:x` casa um uuid. */
  pattern: readonly string[]
  /** O caminho depois de `/institutions/space/:id/school`, com os uuids do pedido. */
  upstream: (ids: Record<string, string>) => string
  roles: readonly SchoolStaffRole[]
  /** Os campos que vão ao serviço; `null` é corpo inválido (400). Sem ela, vai sem corpo. */
  body?: (raw: unknown) => Body | null
  /** O teto do corpo (16 KB; a planilha, 512 KB). */
  maxBytes?: number
  /** O prazo da chamada ao serviço (A3: a atividade lê o conteúdo no Members antes de gravar). */
  timeoutMs?: number
}

/** O campo que vai ao serviço como `null` de propósito (tirar o prazo). */
const SEND_NULL = Symbol('null')

function text(raw: Body, key: string, max: number, required = true): string | null | undefined {
  const value = raw[key]
  if (value === undefined || value === null) return required ? null : undefined
  if (typeof value !== 'string' || value.length > max) return null
  return value
}

/** Monta o corpo só com os campos da régua; qualquer campo torto anula o pedido. */
function pick(raw: unknown, fields: Record<string, (raw: Body) => unknown>): Body | null {
  if (!isRecord(raw)) return null
  const out: Body = {}
  for (const [key, read] of Object.entries(fields)) {
    const value = read(raw)
    if (value === null) return null
    if (value === SEND_NULL) out[key] = null
    else if (value !== undefined) out[key] = value
  }
  return out
}

const optionalUuid = (key: string) => (raw: Body) => {
  const value = raw[key]
  if (value === undefined || value === null || value === '') return undefined
  return isUuid(value) ? value.toLowerCase() : null
}

const requiredUuid = (key: string) => (raw: Body) => {
  const value = raw[key]
  return isUuid(value) ? value.toLowerCase() : null
}

const optionalFlag = (key: string) => (raw: Body) => {
  const value = raw[key]
  if (value === undefined) return undefined
  return typeof value === 'boolean' ? value : null
}

/**
 * Multiplayer na escola: o motivo de encerrar e de tirar, pela régua do Core (as três opções; "Outro
 * motivo" com o texto de até 200 caracteres). Sem motivo: corpo inválido (400).
 */
function gameRoomReason(raw: unknown): Body | null {
  if (!isRecord(raw)) return null
  // Só os dois campos da régua vão adiante (o resto do corpo é jogado fora, como nas outras rotas).
  const parsed = SchoolRoomActionReasonSchema.safeParse({
    reason: raw.reason,
    ...(raw.text === undefined ? {} : { text: raw.text }),
  })
  if (!parsed.success) return null
  return parsed.data.text === null
    ? { reason: parsed.data.reason }
    : { reason: parsed.data.reason, text: parsed.data.text }
}

/** A lista de matrículas (até 40, a turma cheia), em minúsculas. */
const uuidList = (key: string, required: boolean) => (raw: Body) => {
  const value = raw[key]
  if (value === undefined) return required ? null : undefined
  if (!Array.isArray(value) || value.length > 40 || !value.every(isUuid)) return null
  return value.map((id: string) => id.toLowerCase())
}

/** O prazo: um dia `AAAA-MM-DD`, ou `null` para tirar o prazo. */
const dueOn = (raw: Body) => {
  const value = raw.dueOn
  if (value === undefined) return undefined
  if (value === null) return SEND_NULL
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

/** O conteúdo da atividade: a aula do curso ou a atividade da Biblioteca Escolar. */
const activityContent = (raw: Body) => {
  const value = raw.content
  if (!isRecord(value)) return null
  if (value.kind === 'jornada_aula' && isUuid(value.lessonId))
    return { kind: 'jornada_aula', lessonId: value.lessonId.toLowerCase() }
  if (value.kind === 'biblioteca_atividade' && isUuid(value.activityId))
    return { kind: 'biblioteca_atividade', activityId: value.activityId.toLowerCase() }
  return null
}

const audience = (raw: Body) => {
  const value = raw.audience
  if (value === undefined) return undefined
  return value === 'turma' || value === 'alunos' ? value : null
}

/** A duração da aula em sala, em minutos inteiros (o serviço confere de 10 ao teto do env). */
const minutes = (raw: Body) => {
  const value = raw.durationMinutes
  if (value === undefined) return undefined
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 240
    ? value
    : null
}

/** C4: a decisão do mural leva a versão que a pessoa viu (a revisão e a impressão do envio). */
const wallDecision = (raw: Body) => (isSchoolWallDecision(raw.decision) ? raw.decision : null)
const wallRevision = (raw: Body) =>
  typeof raw.revision === 'number' && Number.isSafeInteger(raw.revision) && raw.revision > 0
    ? raw.revision
    : null
const wallFingerprint = (raw: Body) =>
  typeof raw.contentFingerprint === 'string' && /^v[12]:[a-f0-9]{64}$/.test(raw.contentFingerprint)
    ? raw.contentFingerprint
    : null

/** Oficinas (E-9): uma lista de textos curtos (ações, formatos), sem repetir. */
const textList = (key: string, max: number) => (raw: Body) => {
  const value = raw[key]
  if (
    !Array.isArray(value) ||
    value.length > max ||
    !value.every((item) => typeof item === 'string' && item.length <= 40)
  )
    return null
  return value
}
const integerField = (key: string) => (raw: Body) =>
  typeof raw[key] === 'number' && Number.isSafeInteger(raw[key]) ? raw[key] : null
/** O fim da delegação: um dia, ou ausente/nulo (vale até o fim das oficinas). */
const optionalDay = (key: string) => (raw: Body) => {
  const value = raw[key]
  if (value === undefined || value === null || value === '') return SEND_NULL
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}
/** E-8: os dias de gravação pedidos (ausente ou vazio = não grava; a régua é do serviço). */
const recordingDays = (raw: Body) => {
  const value = raw.recordingRetentionDays
  if (value === undefined || value === null || value === '') return undefined
  return typeof value === 'number' && Number.isInteger(value) ? value : null
}
/** Os encontros da agenda (até 24): a aula e os dois instantes. */
const encounters = (raw: Body) => {
  const value = raw.encounters
  if (!Array.isArray(value) || value.length < 1 || value.length > 24) return null
  const out = []
  for (const item of value) {
    if (!isRecord(item) || !isUuid(item.lessonId)) return null
    if (typeof item.startsAt !== 'string' || item.startsAt.length > 40) return null
    if (typeof item.endsAt !== 'string' || item.endsAt.length > 40) return null
    out.push({
      lessonId: item.lessonId.toLowerCase(),
      startsAt: item.startsAt,
      endsAt: item.endsAt,
    })
  }
  return out
}
/** A agenda leva a mensagem do Members na resposta: o prazo do gateway (20 s) mais a folga. */
const SCHEDULE_TIMEOUT_MS = 25_000

export const SPACE_ROUTES: readonly SpaceRoute[] = [
  // G6 Equipe: convidar, reenviar e tirar (só a gestão).
  {
    method: 'POST',
    pattern: ['equipe', 'convites'],
    upstream: () => '/invitations',
    roles: GESTAO,
    body: (raw) =>
      pick(raw, {
        email: (b) => text(b, 'email', 320),
        role: (b) => text(b, 'role', 20),
      }),
  },
  {
    method: 'POST',
    pattern: ['equipe', 'convites', ':id', 'reenviar'],
    upstream: ({ id }) => `/invitations/${id}/resend`,
    roles: GESTAO,
  },
  {
    method: 'POST',
    pattern: ['equipe', 'convites', ':id', 'tirar'],
    upstream: ({ id }) => `/invitations/${id}/revoke`,
    roles: GESTAO,
  },
  // G7 Turmas: o ano letivo, a turma, quem dá aula e encerrar.
  {
    method: 'POST',
    pattern: ['anos'],
    upstream: () => '/years',
    roles: ORGANIZAR,
    body: (raw) =>
      pick(raw, {
        label: (b) => text(b, 'label', 200),
        startsOn: (b) => text(b, 'startsOn', 20),
        endsOn: (b) => text(b, 'endsOn', 20),
        status: (b) => text(b, 'status', 20, false),
      }),
  },
  {
    method: 'POST',
    pattern: ['turmas'],
    upstream: () => '/classes',
    roles: ORGANIZAR,
    body: (raw) =>
      pick(raw, {
        schoolYearId: (b) => (isUuid(b.schoolYearId) ? b.schoolYearId.toLowerCase() : null),
        name: (b) => text(b, 'name', 200),
        grade: (b) => text(b, 'grade', 10),
        shift: (b) => text(b, 'shift', 20),
        capacity: (b) =>
          b.capacity === undefined || b.capacity === null
            ? undefined
            : typeof b.capacity === 'number' && Number.isInteger(b.capacity)
              ? b.capacity
              : null,
        zappyRule: (b) => text(b, 'zappyRule', 20, false),
        ageBand: (b) => text(b, 'ageBand', 20, false),
        rankingEnabled: optionalFlag('rankingEnabled'),
      }),
  },
  {
    // Trilhas por faixa: a faixa da turma e o ranking da turma nos tablets. Nada mais da turma muda
    // por aqui (o serviço das escolas valida a faixa).
    method: 'PATCH',
    pattern: ['turmas', ':id'],
    upstream: ({ id }) => `/classes/${id}`,
    roles: ORGANIZAR,
    body: (raw) =>
      pick(raw, {
        ageBand: (b) => text(b, 'ageBand', 20, false),
        rankingEnabled: optionalFlag('rankingEnabled'),
      }),
  },
  {
    // Trilhas por faixa (U3, aba Combinados): o ranking da turma nos tablets. Quem dá aula na turma
    // também decide (o serviço das escolas confere a turma da professora).
    method: 'PUT',
    pattern: ['turmas', ':id', 'ranking'],
    upstream: ({ id }) => `/classes/${id}/ranking`,
    roles: EQUIPE,
    body: (raw) =>
      pick(raw, { enabled: (b) => (typeof b.enabled === 'boolean' ? b.enabled : null) }),
  },
  // Multiplayer na escola (23/12/2026): o combinado "Os alunos jogam juntos online", encerrar a sala
  // e tirar o aluno (motivo obrigatório; "Outro motivo" com o texto). O professor só nas turmas dele
  // e a coordenação; a gestão não age (o serviço das escolas confere de novo).
  {
    method: 'PUT',
    pattern: ['turmas', ':id', 'salas-de-jogo'],
    upstream: ({ id }) => `/classes/${id}/game-rooms/switch`,
    roles: SALAS_DE_JOGO,
    body: (raw) =>
      pick(raw, { enabled: (b) => (typeof b.enabled === 'boolean' ? b.enabled : null) }),
  },
  {
    method: 'POST',
    pattern: ['turmas', ':id', 'salas-de-jogo', ':sala', 'encerrar'],
    upstream: ({ id, sala }) => `/classes/${id}/game-rooms/${sala}/close`,
    roles: SALAS_DE_JOGO,
    body: gameRoomReason,
  },
  {
    method: 'POST',
    pattern: ['turmas', ':id', 'salas-de-jogo', ':sala', 'alunos', ':aluno', 'tirar'],
    upstream: ({ id, sala, aluno }) => `/classes/${id}/game-rooms/${sala}/players/${aluno}/remove`,
    roles: SALAS_DE_JOGO,
    body: gameRoomReason,
  },
  {
    method: 'POST',
    pattern: ['turmas', ':id', 'encerrar'],
    upstream: ({ id }) => `/classes/${id}/close`,
    roles: ORGANIZAR,
  },
  {
    method: 'PUT',
    pattern: ['turmas', ':id', 'professores', ':pessoa'],
    upstream: ({ id, pessoa }) => `/classes/${id}/teachers/${pessoa}`,
    roles: ORGANIZAR,
  },
  {
    method: 'DELETE',
    pattern: ['turmas', ':id', 'professores', ':pessoa'],
    upstream: ({ id, pessoa }) => `/classes/${id}/teachers/${pessoa}`,
    roles: ORGANIZAR,
  },
  // G8 Importar alunos: a prévia da planilha, salvar e descartar.
  {
    method: 'POST',
    pattern: ['planilhas'],
    upstream: () => '/imports',
    roles: ORGANIZAR,
    maxBytes: 512 * 1024,
    body: (raw) =>
      pick(raw, {
        fileName: (b) => text(b, 'fileName', 200, false),
        csv: (b) => text(b, 'csv', 400_000),
        schoolYearId: optionalUuid('schoolYearId'),
      }),
  },
  {
    method: 'POST',
    pattern: ['planilhas', ':id', 'salvar'],
    upstream: ({ id }) => `/imports/${id}/apply`,
    roles: ORGANIZAR,
  },
  {
    method: 'POST',
    pattern: ['planilhas', ':id', 'descartar'],
    upstream: ({ id }) => `/imports/${id}/discard`,
    roles: ORGANIZAR,
  },
  // G9 Alunos e famílias: abrir o acesso, encerrar e mudar de turma.
  {
    method: 'POST',
    pattern: ['matriculas', ':id', 'ativar'],
    upstream: ({ id }) => `/enrollments/${id}/activate`,
    roles: ORGANIZAR,
  },
  {
    method: 'POST',
    pattern: ['matriculas', ':id', 'encerrar'],
    upstream: ({ id }) => `/enrollments/${id}/end`,
    roles: ORGANIZAR,
  },
  {
    method: 'POST',
    pattern: ['matriculas', ':id', 'mudar'],
    upstream: ({ id }) => `/enrollments/${id}/move`,
    roles: ORGANIZAR,
    body: (raw) =>
      pick(raw, { classId: (b) => (isUuid(b.classId) ? b.classId.toLowerCase() : null) }),
  },
  // G11 Tablets: o código de 10 minutos e desligar o tablet.
  {
    method: 'POST',
    pattern: ['tablets', 'codigo'],
    upstream: () => '/devices/codes',
    roles: ORGANIZAR,
    body: (raw) =>
      pick(raw, {
        label: (b) => text(b, 'label', 80),
        location: (b) => text(b, 'location', 120, false),
      }),
  },
  {
    method: 'POST',
    pattern: ['tablets', ':id', 'desligar'],
    upstream: ({ id }) => `/devices/${id}/revoke`,
    roles: ORGANIZAR,
  },
  // A3, P5 Atribuir atividade: o rascunho ou a atividade já atribuída (`open: true`). O mesmo
  // `requestId` devolve a mesma (o duplo clique não cria duas).
  {
    method: 'POST',
    pattern: ['atividades'],
    maxBytes: 64 * 1024,
    upstream: () => '/activities',
    roles: EQUIPE,
    timeoutMs: 25_000,
    body: (raw) =>
      pick(raw, {
        pedagogicalPlan: (b) => {
          if (b.pedagogicalPlan === undefined) return undefined
          const result = GuidePlanningSchema.safeParse(b.pedagogicalPlan)
          return result.success ? result.data : null
        },
        requestId: optionalUuid('requestId'),
        classId: requiredUuid('classId'),
        content: activityContent,
        instruction: (b) => text(b, 'instruction', 4000, false),
        dueOn,
        mayContinueAtHome: optionalFlag('mayContinueAtHome'),
        audience,
        enrollmentIds: uuidList('enrollmentIds', false),
        open: optionalFlag('open'),
      }),
  },
  // P7: mudar o prazo, a instrução ou "pode continuar em casa"; atribuir o rascunho; encerrar (ou
  // descartar o rascunho); enviar para quem entrou depois na turma.
  {
    method: 'PATCH',
    pattern: ['atividades', ':id'],
    upstream: ({ id }) => `/activities/${id}`,
    roles: EQUIPE,
    timeoutMs: 25_000,
    body: (raw) =>
      pick(raw, {
        instruction: (b) => text(b, 'instruction', 4000, false),
        dueOn,
        mayContinueAtHome: optionalFlag('mayContinueAtHome'),
      }),
  },
  {
    method: 'POST',
    pattern: ['atividades', ':id', 'atribuir'],
    upstream: ({ id }) => `/activities/${id}/open`,
    roles: EQUIPE,
    timeoutMs: 25_000,
  },
  {
    method: 'POST',
    pattern: ['atividades', ':id', 'encerrar'],
    upstream: ({ id }) => `/activities/${id}/close`,
    roles: EQUIPE,
  },
  {
    method: 'POST',
    pattern: ['atividades', ':id', 'quem-entrou'],
    upstream: ({ id }) => `/activities/${id}/students`,
    roles: EQUIPE,
    body: (raw) => pick(raw, { enrollmentIds: uuidList('enrollmentIds', true) }),
  },
  // P8: o recado para o aluno e marcar os recados dele como lidos.
  {
    method: 'POST',
    pattern: ['atividades', ':id', 'recados', ':matricula'],
    upstream: ({ id, matricula }) => `/activities/${id}/threads/${matricula}/messages`,
    roles: EQUIPE,
    body: (raw) => pick(raw, { body: (b) => text(b, 'body', 4000) }),
  },
  {
    method: 'POST',
    pattern: ['atividades', ':id', 'recados', ':matricula', 'lidos'],
    upstream: ({ id, matricula }) => `/activities/${id}/threads/${matricula}/read`,
    roles: EQUIPE,
  },
  // P6 Em sala: começar a aula, ligar e desligar o Zappy e encerrar.
  {
    method: 'POST',
    pattern: ['turmas', ':id', 'aula'],
    upstream: ({ id }) => `/classes/${id}/session`,
    roles: EQUIPE,
    body: (raw) =>
      pick(raw, {
        durationMinutes: minutes,
        zappyWindow: optionalFlag('zappyWindow'),
        assignmentId: optionalUuid('assignmentId'),
      }),
  },
  {
    method: 'PATCH',
    pattern: ['aulas', ':id'],
    upstream: ({ id }) => `/sessions/${id}`,
    roles: EQUIPE,
    body: (raw) =>
      pick(raw, {
        zappyWindow: (b) => (typeof b.zappyWindow === 'boolean' ? b.zappyWindow : null),
      }),
  },
  {
    method: 'POST',
    pattern: ['aulas', ':id', 'encerrar'],
    upstream: ({ id }) => `/sessions/${id}/close`,
    roles: EQUIPE,
  },
  // C4, P2 Mural da turma: aprovar, não aprovar ou tirar do mural um jogo de um aluno. O professor
  // só nas turmas dele; o serviço confere o vínculo no Auth e a versão contra a fonte de agora.
  // Oficinas da escola (E-9): a delegação de quem conduz, a oferta e a agenda.
  {
    method: 'POST',
    pattern: ['oficinas', 'delegacoes'],
    upstream: () => '/educator-delegations',
    roles: ORGANIZAR,
    body: (raw) =>
      pick(raw, {
        userId: requiredUuid('userId'),
        label: (b) => text(b, 'label', 20),
        actions: textList('actions', 5),
        allClasses: (b) => (typeof b.allClasses === 'boolean' ? b.allClasses : null),
        classIds: uuidList('classIds', true),
        formats: textList('formats', 3),
        startsOn: (b) => text(b, 'startsOn', 10),
        endsOn: optionalDay('endsOn'),
      }),
  },
  {
    method: 'POST',
    pattern: ['oficinas', 'delegacoes', ':id', 'revogar'],
    upstream: ({ id }) => `/educator-delegations/${id}/revoke`,
    roles: ORGANIZAR,
  },
  {
    method: 'POST',
    pattern: ['oficinas', 'ofertas'],
    upstream: () => '/workshop-offerings',
    roles: EQUIPE,
    timeoutMs: SCHEDULE_TIMEOUT_MS,
    body: (raw) =>
      pick(raw, {
        courseId: requiredUuid('courseId'),
        format: (b) => text(b, 'format', 20),
        title: (b) => text(b, 'title', 120),
        logistics: (b) => text(b, 'logistics', 1000),
        lessonIds: uuidList('lessonIds', true),
      }),
  },
  {
    method: 'POST',
    pattern: ['oficinas', 'ofertas', ':id', 'arquivar'],
    upstream: ({ id }) => `/workshop-offerings/${id}/archive`,
    roles: EQUIPE,
    body: (raw) => pick(raw, { version: integerField('version') }),
  },
  {
    method: 'POST',
    pattern: ['oficinas', 'agendas'],
    upstream: () => '/workshop-schedules',
    roles: EQUIPE,
    timeoutMs: SCHEDULE_TIMEOUT_MS,
    body: (raw) =>
      pick(raw, {
        offeringId: requiredUuid('offeringId'),
        offeringVersion: integerField('offeringVersion'),
        classId: requiredUuid('classId'),
        conductorUserIds: uuidList('conductorUserIds', true),
        encounters,
        recordingRetentionDays: recordingDays,
      }),
  },
  {
    method: 'POST',
    pattern: ['oficinas', 'agendas', ':id', 'cancelar'],
    upstream: ({ id }) => `/workshop-schedules/${id}/cancel`,
    roles: EQUIPE,
    timeoutMs: SCHEDULE_TIMEOUT_MS,
    body: (raw) => pick(raw, { version: integerField('version') }),
  },
  {
    method: 'POST',
    pattern: ['oficinas', 'agendas', ':id', 'sincronizar'],
    upstream: ({ id }) => `/workshop-schedules/${id}/sync`,
    roles: EQUIPE,
    timeoutMs: SCHEDULE_TIMEOUT_MS,
  },
  {
    method: 'POST',
    pattern: ['mural', ':id', 'decisao'],
    upstream: ({ id }) => `/wall/posts/${id}/decision`,
    roles: EQUIPE,
    timeoutMs: 20_000,
    body: (raw) =>
      pick(raw, {
        decision: wallDecision,
        revision: wallRevision,
        contentFingerprint: wallFingerprint,
        reason: (b) => text(b, 'reason', SCHOOL_WALL_REASON_MAX, false),
      }),
  },
]

/** A entrada da tabela que casa o pedido, com os uuids. Puro (o teste usa direto). */
export function matchSpaceRoute(
  method: string,
  segments: readonly string[],
): { route: SpaceRoute; ids: Record<string, string> } | null {
  for (const route of SPACE_ROUTES) {
    if (route.method !== method || route.pattern.length !== segments.length) continue
    const ids: Record<string, string> = {}
    const ok = route.pattern.every((part, i) => {
      const segment = segments[i] ?? ''
      if (!part.startsWith(':')) return part === segment
      if (!isUuid(segment)) return false
      ids[part.slice(1)] = segment.toLowerCase()
      return true
    })
    if (ok) return { route, ids }
  }
  return null
}

/** O despachante do `route.ts` de `/api/escola/[...caminho]`. */
export async function dispatchSpaceRoute(
  request: Request,
  segments: readonly string[],
): Promise<Response> {
  const matched = matchSpaceRoute(request.method, segments)
  if (!matched) return errorResponse('NOT_FOUND', 'Página não encontrada.', 404)
  const { route, ids } = matched
  const caller = await escolaCaller(route.roles)
  if (caller instanceof Response) return caller
  let body: Body | undefined
  if (route.body) {
    const read = await readBody(request, route.maxBytes)
    if (!read.ok) return read.response
    const shaped = route.body(read.body)
    if (!shaped) return errorResponse('INVALID_INPUT', 'Confira os campos e tente de novo.', 400)
    body = shaped
  }
  const result = await gatewayCall(schoolPath(caller, route.upstream(ids)), {
    method: route.method,
    ...(body ? { body } : route.method === 'DELETE' ? {} : { body: {} }),
    // A planilha leva até 500 alunos numa transação (a borda dá 30 s para salvar).
    ...(route.pattern[0] === 'planilhas' ? { timeoutMs: 35_000 } : {}),
    ...(route.timeoutMs ? { timeoutMs: route.timeoutMs } : {}),
  })
  return relay(result)
}
