import 'server-only'
import type { SchoolStaffRole } from '@sistemazero/core/institutions'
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
 * As mutações das telas da gestão (A2) pelo BFF `/api/escola/*`, numa tabela só. Cada entrada diz
 * o método, o caminho do app (com `:id` para os uuids), o caminho no espaço da escola, quem a tela
 * deixa chamar e os campos que o corpo pode levar (o resto é jogado fora). O serviço das escolas
 * repete a conferência da função, das réguas e da escola.
 */

type Method = 'POST' | 'PUT' | 'DELETE'
type Body = Record<string, unknown>

const GESTAO: readonly SchoolStaffRole[] = ['gestao']
const ORGANIZAR: readonly SchoolStaffRole[] = ['gestao', 'coordenacao']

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
}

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
    if (value !== undefined) out[key] = value
  }
  return out
}

const optionalUuid = (key: string) => (raw: Body) => {
  const value = raw[key]
  if (value === undefined || value === null || value === '') return undefined
  return isUuid(value) ? value.toLowerCase() : null
}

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
      }),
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
  })
  return relay(result)
}
