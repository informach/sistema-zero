import 'server-only'
import type {
  IndicateCourtesyResult,
  InstitutionAssignmentsAdminView,
  InstitutionCodeView,
  InstitutionCourtesyAdminView,
  InstitutionCourtesyItemView,
  InstitutionDetailView,
  InstitutionMuralView,
  InstitutionPersonView,
  InstitutionStaffEntryView,
  InstitutionView,
} from '@sistemazero/core/institutions'
import { institutionAssignmentsAdminViewOf } from '@/lib/institutions'
import { normalizeUpstreamError } from '@/lib/upstream'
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

/** O 404 do BFF para o id de uma cortesia fora do formato (lote 16, a frase do serviço). */
export function courtesyNotFoundResponse(): GatewayResponse<{
  error: { code: string; message: string }
}> {
  return {
    status: 404,
    body: { error: { code: 'COURTESY_NOT_FOUND', message: 'Não encontramos esta cortesia.' } },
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

// ── O plano de cortesia (lote 16) ───────────────────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seções 6.8 e 12.3: a leitura é
// da equipe; indicar, cancelar, parar e contar de novo são de Admin (o gateway e o serviço conferem).

/** A contagem do dia, as vagas e cada cortesia, com quem indicou e os meses liberados. */
export function getInstitutionCourtesy(
  id: string,
): Promise<GatewayResponse<InstitutionCourtesyAdminView>> {
  return gatewayFetch(path(id, '/courtesy'))
}

/** "Contar de novo agora": a contagem roda na hora e a resposta é a vista nova. */
export function recountInstitutionCourtesy(
  id: string,
): Promise<GatewayResponse<InstitutionCourtesyAdminView>> {
  return gatewayFetch(path(id, '/courtesy/recount'), { method: 'POST', body: {} })
}

/** A equipe indica o bolsista a pedido da instituição, com o motivo (vira entrada da equipe). */
export function indicateInstitutionCourtesy(
  id: string,
  body: unknown,
): Promise<GatewayResponse<IndicateCourtesyResult>> {
  return gatewayFetch(path(id, '/courtesies'), {
    method: 'POST',
    body: pick(body, ['email', 'childName', 'reason']),
  })
}

/** Cancela a indicação que a família ainda não aceitou. */
export function cancelInstitutionCourtesy(
  id: string,
  courtesyId: string,
): Promise<GatewayResponse<{ courtesy: InstitutionCourtesyItemView }>> {
  return gatewayFetch(path(id, `/courtesies/${encodeURIComponent(courtesyId)}/cancel`), {
    method: 'POST',
    body: {},
  })
}

/** Para a renovação da cortesia em uso: ela vale até o fim do mês liberado. */
export function stopInstitutionCourtesy(
  id: string,
  courtesyId: string,
): Promise<GatewayResponse<{ courtesy: InstitutionCourtesyItemView }>> {
  return gatewayFetch(path(id, `/courtesies/${encodeURIComponent(courtesyId)}/stop`), {
    method: 'POST',
    body: {},
  })
}

// ── O mural da instituição (lote 17) ────────────────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 10.3, 12.4 e 13.5: a
// leitura é da equipe; ligar e desligar o mural da clínica é de Admin, sempre com o motivo, que o
// serviço grava como entrada da equipe (o gateway e o serviço conferem o papel).

/** O interruptor do mural, quantas famílias autorizaram (clínica) e se a sincronização está pendente. */
export function getInstitutionMural(id: string): Promise<GatewayResponse<InstitutionMuralView>> {
  return gatewayFetch(path(id, '/mural'))
}

/** Liga ou desliga o mural da clínica, com o motivo (só `on` e `reason` seguem). */
export function setInstitutionMural(
  id: string,
  body: unknown,
): Promise<GatewayResponse<InstitutionMuralView>> {
  return gatewayFetch(path(id, '/mural'), { method: 'POST', body: pick(body, ['on', 'reason']) })
}

// ── Tarefas e planos (lote 18) ──────────────────────────────────────────────────────────────
// Contrato `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 4.7, 10 e 12.2: só a
// leitura da equipe. Sem nomes de crianças, sem o objetivo do plano e sem fatos (regra adotada 86).

/**
 * A contagem por fase e as 50 tarefas e planos mais novos da instituição. Em sucesso a vista é
 * remontada campo a campo (`institutionAssignmentsAdminViewOf`): campo a mais nunca chega à tela, e
 * resposta fora da forma vira 502 `UPSTREAM_ERROR`.
 */
export async function getInstitutionAssignments(
  id: string,
): Promise<
  GatewayResponse<InstitutionAssignmentsAdminView | { error: { code: string; message: string } }>
> {
  const result = await gatewayFetch<unknown>(path(id, '/assignments'))
  if (result.status >= 400)
    return { status: result.status, body: normalizeUpstreamError(result.body) }
  const view = institutionAssignmentsAdminViewOf(result.body)
  if (view) return { status: result.status, body: view }
  return {
    status: 502,
    body: {
      error: {
        code: 'UPSTREAM_ERROR',
        message: 'A lista de tarefas e planos chegou fora do formato.',
      },
    },
  }
}
