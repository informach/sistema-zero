import 'server-only'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  isWeekStart,
  TEAM_QUEUE_KEYS,
  teamAbsenceViewSchema,
  teamAssignmentViewSchema,
  teamHoursViewSchema,
  teamMemberViewSchema,
  teamOwnHoursViewSchema,
  teamQueueViewSchema,
  teamSettingsViewSchema,
} from '@sistemazero/core/team-operations'
import {
  type TeamOwnerResolutions,
  TeamOwnerResolutionsSchema,
} from '@sistemazero/core/team-operations/authority'
import { z } from 'zod'
import type { Paginated, UserView } from '@/lib/types'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { listUsers } from './users'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } },
} as const
const OFF_CONTRACT = {
  status: 502,
  body: {
    error: {
      code: 'UPSTREAM_CONTRACT',
      message: 'A resposta da equipe e das filas veio fora do contrato.',
    },
  },
} as const

const Members = z.strictObject({ members: z.array(teamMemberViewSchema) })
const Queues = z.strictObject({ queues: z.array(teamQueueViewSchema) })
const Absences = z.strictObject({ absences: z.array(teamAbsenceViewSchema) })
const Assignments = z.strictObject({ assignments: z.array(teamAssignmentViewSchema) })

/**
 * O BFF remonta cada resposta pelo contrato do core (objetos estritos): campo a mais ou a menos
 * vira erro em vez de chegar à tela. Erro do Helpdesk passa adiante como veio (normalizado no
 * `forwardUpstream`).
 */
async function project(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType,
): Promise<GatewayResponse<unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success ? { status: result.status, body: parsed.data } : OFF_CONTRACT
}

export function listTeamMembers() {
  return project(gatewayFetch('/helpdesk/team/members'), Members)
}
/** Resolução atual por item no Helpdesk; BFF não substitui ACL por papel salvo ou ausência global. */
export async function resolveTeamOwners(
  items: readonly { itemKey: string; openedAt: string | null }[],
): Promise<GatewayResponse<TeamOwnerResolutions | unknown>> {
  return project(
    gatewayFetch('/helpdesk/team/owners/resolve', { method: 'POST', body: { items } }),
    TeamOwnerResolutionsSchema,
  )
}

export function saveTeamMember(userId: string, body: unknown) {
  if (!UUID.test(userId)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/members/${userId}`, { method: 'PUT', body }),
    teamMemberViewSchema,
  )
}

export function listTeamQueues() {
  return project(gatewayFetch('/helpdesk/team/queues'), Queues)
}

export function saveTeamQueue(key: string, body: unknown) {
  if (!(TEAM_QUEUE_KEYS as readonly string[]).includes(key)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/queues/${key}`, { method: 'PUT', body }),
    teamQueueViewSchema,
  )
}

/** A cotação do dólar dos custos (Lote 13): a equipe lê, a administração muda. */
export function getTeamSettings() {
  return project(gatewayFetch('/helpdesk/team/settings'), teamSettingsViewSchema)
}

export function saveTeamSettings(body: unknown) {
  return project(
    gatewayFetch('/helpdesk/team/settings', { method: 'PUT', body }),
    teamSettingsViewSchema,
  )
}

/** As horas da equipe (Lote 15): a semana pedida (ou a atual) e as anteriores. */
export function getTeamHours(week?: string) {
  if (week !== undefined && !isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch('/helpdesk/team/hours', { query: week ? { week } : {} }),
    teamHoursViewSchema,
  )
}

/** Somente o próprio ator autenticado; sem lista operacional da equipe. */
export function getOwnTeamHours(week?: string) {
  if (week !== undefined && !isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch('/helpdesk/team/hours/mine', { query: week ? { week } : {} }),
    teamOwnHoursViewSchema,
  )
}

export function saveOwnTeamHours(week: string, body: unknown) {
  if (!isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/hours/mine/${week}`, { method: 'PUT', body }),
    teamOwnHoursViewSchema,
  )
}

/** As horas da própria pessoa na semana (o Helpdesk grava só as de quem está na sessão). */
export function saveMyTeamHours(week: string, body: unknown) {
  if (!isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/hours/${week}`, { method: 'PUT', body }),
    teamHoursViewSchema,
  )
}

export function listTeamAbsences() {
  return project(gatewayFetch('/helpdesk/team/absences'), Absences)
}

export function addTeamAbsence(body: unknown) {
  return project(
    gatewayFetch('/helpdesk/team/absences', { method: 'POST', body }),
    teamAbsenceViewSchema,
  )
}

export function removeTeamAbsence(id: string) {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/absences/${id}`, { method: 'DELETE' }),
    z.strictObject({ removed: z.literal(true) }),
  )
}

export function lookupTeamAssignments(body: unknown) {
  return project(
    gatewayFetch('/helpdesk/team/assignments/lookup', { method: 'POST', body }),
    Assignments,
  )
}

export function saveTeamAssignment(body: unknown) {
  return project(
    gatewayFetch('/helpdesk/team/assignments', { method: 'PUT', body }),
    teamAssignmentViewSchema,
  )
}

export function clearTeamAssignment(body: unknown) {
  return project(
    gatewayFetch('/helpdesk/team/assignments/clear', { method: 'POST', body }),
    z.strictObject({ cleared: z.boolean() }),
  )
}

export interface TeamCandidate {
  userId: string
  name: string
  role: string
}

const TEAM_ACCOUNT_ROLES = ['superadmin', 'admin', 'staff', 'professor'] as const
const PAGE = 100
/** Teto de segurança: 10 páginas por papel (1.000 contas) bastam para a equipe de hoje. */
const MAX_PAGES = 10

function displayName(user: UserView): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email
}

/** Todas as contas ativas de um papel, página por página, até o `total` do Auth. */
async function allActiveOfRole(
  role: string,
): Promise<{ ok: true; users: UserView[] } | { ok: false; failure: GatewayResponse<unknown> }> {
  const users: UserView[] = []
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await listUsers({ role, status: 'active', limit: PAGE, offset: page * PAGE })
    if (response.status >= 400) return { ok: false, failure: response }
    const body = response.body as Paginated<UserView>
    users.push(...(body.items ?? []))
    if (users.length >= body.total || (body.items ?? []).length < PAGE) return { ok: true, users }
  }
  return {
    ok: false,
    failure: {
      status: 502,
      body: {
        error: {
          code: 'TEAM_LIST_TOO_LONG',
          message: 'A lista de contas da equipe é longa demais para mostrar aqui.',
        },
      },
    },
  }
}

/**
 * Quem pode entrar no cadastro da equipe: as contas ativas com papel da equipe no Auth. Lê as
 * quatro listas (uma por papel, página por página) e junta; qualquer uma que falhe derruba a
 * resposta inteira, para a tela não oferecer uma lista pela metade como se fosse completa.
 */
export async function listTeamCandidates(): Promise<
  GatewayResponse<{ candidates: TeamCandidate[] } | unknown>
> {
  const lists = await Promise.all(TEAM_ACCOUNT_ROLES.map((role) => allActiveOfRole(role)))
  const users: UserView[] = []
  for (const list of lists) {
    if (!list.ok) return list.failure
    users.push(...list.users)
  }
  const candidates = users
    .map((user) => ({ userId: user.id, name: displayName(user), role: user.role }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return { status: 200, body: { candidates } }
}
