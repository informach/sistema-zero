import 'server-only'
import type {
  InstitutionCodeView,
  InstitutionDetailView,
  InstitutionPersonView,
  InstitutionStaffEntryView,
  InstitutionView,
} from '@sistemazero/core/institutions'
import { type GatewayResponse, gatewayFetch } from './gateway'

/**
 * Instituições pelo gateway (Admin, grupo Instituições; Famílias e Escolas, lote 11). Leitura da
 * equipe, escrita de Admin (o gateway e o serviço `institutions` conferem o papel; a entrada no
 * espaço é da equipe inteira). Contrato: `docs/familias-e-escolas/contratos/lote-11-api.md`.
 *
 * Os corpos são remontados aqui só com os campos do contrato: lixo do navegador não chega ao
 * serviço. Ids fora do formato uuid param no BFF (404), sem ida ao gateway.
 */
const BASE = '/institutions/admin/institutions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID.test(value)
}

/** O 404 do BFF para um id fora do formato (o mesmo envelope do serviço). */
export function notFoundResponse(): GatewayResponse<{ error: { code: string; message: string } }> {
  return {
    status: 404,
    body: { error: { code: 'INSTITUTION_NOT_FOUND', message: 'Instituição não encontrada.' } },
  }
}

type Json = Record<string, unknown>

function asObject(body: unknown): Json {
  return body && typeof body === 'object' && !Array.isArray(body) ? (body as Json) : {}
}

/** Copia só as chaves pedidas que vieram (as ausentes ficam ausentes; o serviço valida o resto). */
function pick(body: unknown, keys: readonly string[]): Json {
  const source = asObject(body)
  const out: Json = {}
  for (const key of keys) if (key in source) out[key] = source[key]
  return out
}

const path = (id: string, suffix = '') => `${BASE}/${encodeURIComponent(id)}${suffix}`

export function listInstitutions(
  kind?: string,
): Promise<GatewayResponse<{ items: InstitutionView[] }>> {
  return gatewayFetch(BASE, { query: { kind } })
}

export function createInstitution(
  body: unknown,
): Promise<GatewayResponse<{ institution: InstitutionView }>> {
  return gatewayFetch(BASE, {
    method: 'POST',
    body: pick(body, ['kind', 'name', 'contractModes', 'document']),
  })
}

export function getInstitution(
  id: string,
): Promise<GatewayResponse<{ institution: InstitutionDetailView }>> {
  return gatewayFetch(path(id))
}

export function updateInstitution(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ institution: InstitutionView }>> {
  return gatewayFetch(path(id), {
    method: 'PATCH',
    body: pick(body, ['name', 'status', 'contractModes']),
  })
}

export function createInstitutionCode(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ code: InstitutionCodeView }>> {
  const code = asObject(body).code
  // Vazio = o servidor propõe um código a partir do nome.
  return gatewayFetch(path(id, '/codes'), {
    method: 'POST',
    body: typeof code === 'string' && code.trim() ? { code: code.trim() } : {},
  })
}

export function recordInstitutionEntry(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ entry: InstitutionStaffEntryView }>> {
  return gatewayFetch(path(id, '/entries'), { method: 'POST', body: pick(body, ['reason']) })
}

export function listInstitutionPeople(
  id: string,
): Promise<GatewayResponse<{ people: InstitutionPersonView[] }>> {
  return gatewayFetch(path(id, '/people'))
}

export function inviteInstitutionPerson(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ person: InstitutionPersonView; emailSent: boolean }>> {
  return gatewayFetch(path(id, '/invitations'), {
    method: 'POST',
    body: pick(body, ['email', 'role']),
  })
}

export function resendInstitutionInvitation(
  id: string,
  invitationId: string,
): Promise<GatewayResponse<{ person: InstitutionPersonView; emailSent: boolean }>> {
  return gatewayFetch(path(id, `/invitations/${encodeURIComponent(invitationId)}/resend`), {
    method: 'POST',
  })
}

export function revokeInstitutionInvitation(
  id: string,
  invitationId: string,
): Promise<GatewayResponse<{ person: InstitutionPersonView }>> {
  return gatewayFetch(path(id, `/invitations/${encodeURIComponent(invitationId)}/revoke`), {
    method: 'POST',
  })
}
