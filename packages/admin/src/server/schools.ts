import 'server-only'
import {
  type InstitutionDetailView,
  type InstitutionPersonView,
  type InstitutionView,
  type SchoolAdminListItemView,
  type SchoolAdminView,
  type SchoolChargeView,
  type SchoolContractModuleView,
  type SchoolContractView,
  type SchoolImplantationStepView,
  schoolInvoiceKeyRefusal,
} from '@sistemazero/core/institutions'
import { SCHOOLS_PAGE_SIZE, type SchoolListItem, type SchoolListPage } from '@/lib/schools'
import { normalizeUpstreamError } from '@/lib/upstream'
import { type GatewayResponse, gatewayFetch } from './gateway'

/**
 * Escolas no Admin (Sistema Zero Escola, lote G, 05/12/2026): a equipe do Sistema Zero cria a
 * escola, o contrato, as bibliotecas, as cobranças e a implantação, e convida a gestão. Tudo pelo
 * gateway, nas rotas da equipe do serviço das escolas (`/institutions/admin/institutions/*`):
 * leitura da equipe (`TEAM_ROLES`), escrita só admin (`TEAM_ADMIN_ROLES`), com trilha. O gateway e
 * o serviço conferem o papel; o professor do Admin é recusado na borda.
 *
 * Os corpos são remontados aqui só com os campos do contrato: lixo do navegador não chega ao
 * serviço. Ids fora do formato uuid param no BFF (404), sem ida ao gateway.
 */
const BASE = '/institutions/admin/institutions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID.test(value)
}

type ErrorBody = { error: { code: string; message: string } }

/** O 404 do BFF para um id fora do formato (o mesmo envelope do serviço). */
export function notFoundResponse(
  code = 'INSTITUTION_NOT_FOUND',
  message = 'Escola não encontrada.',
): GatewayResponse<ErrorBody> {
  return { status: 404, body: { error: { code, message } } }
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

// ── A lista ─────────────────────────────────────────────────────────────────────────────────

/**
 * A lista das escolas (só `escola`, a clínica e a parceira antigas ficam de fora), por nome, numa
 * página de 20. O resumo de cada escola (o contrato, as vagas e as cobranças em aberto) vem na
 * própria lista, calculado pelo serviço para todas de uma vez: a página custa UM pedido à borda
 * (revisão do G: um pedido por escola esgotava o teto de leituras da equipe). A linha sem resumo
 * vira `summary: null` ("Não carregou").
 */
export async function listSchools(
  page: number,
): Promise<GatewayResponse<SchoolListPage | ErrorBody>> {
  const listed = await gatewayFetch<{ items?: SchoolAdminListItemView[] }>(BASE, {
    query: { kind: 'escola' },
  })
  if (listed.status >= 400)
    return { status: listed.status, body: normalizeUpstreamError(listed.body) }
  const all = Array.isArray(listed.body?.items) ? listed.body.items : []
  const pages = Math.max(1, Math.ceil(all.length / SCHOOLS_PAGE_SIZE))
  const current = Math.min(Math.max(1, page), pages)
  const items: SchoolListItem[] = all
    .slice((current - 1) * SCHOOLS_PAGE_SIZE, current * SCHOOLS_PAGE_SIZE)
    .map(({ school, ...institution }) => ({ institution, summary: school ?? null }))
  return {
    status: 200,
    body: { items, total: all.length, page: current, pageSize: SCHOOLS_PAGE_SIZE },
  }
}

/** O recado quando o `PATCH` da unidade não volta (rede ou tempo esgotado): a escola já existe. */
const UNIT_NAME_NO_ANSWER = {
  code: 'UPSTREAM_ERROR',
  message: 'O serviço não respondeu a tempo.',
} as const

/**
 * Cria a escola (só `escola`, contratando pela grade) e grava o nome da unidade, que o serviço
 * muda pelo `PATCH` de sempre. Se a escola nasce e o nome da unidade não entra (recusado, ou o
 * `PATCH` cai na rede ou no tempo), a resposta é 201 com `unitNameError`: a tela abre a escola e
 * avisa para escrever de novo. Nunca 500 depois de a escola nascer (a equipe tentaria de novo e
 * criaria outra).
 */
export async function createSchool(
  body: unknown,
): Promise<
  GatewayResponse<
    { institution: InstitutionView; unitNameError?: { code: string; message: string } } | ErrorBody
  >
> {
  const input = pick(body, ['name', 'unitName', 'document'])
  const created = await gatewayFetch<{ institution: InstitutionView }>(BASE, {
    method: 'POST',
    body: {
      kind: 'escola',
      name: input.name,
      contractModes: ['grade'],
      ...('document' in input ? { document: input.document } : {}),
    },
  })
  if (created.status >= 400)
    return { status: created.status, body: normalizeUpstreamError(created.body) }
  const institution = created.body.institution
  const unitName = typeof input.unitName === 'string' ? input.unitName.trim() : ''
  if (!unitName) return { status: 201, body: { institution } }
  let named: GatewayResponse<{ institution: InstitutionView }>
  try {
    named = await gatewayFetch<{ institution: InstitutionView }>(path(institution.id), {
      method: 'PATCH',
      body: { unitName },
    })
  } catch {
    return { status: 201, body: { institution, unitNameError: { ...UNIT_NAME_NO_ANSWER } } }
  }
  if (named.status >= 400)
    return {
      status: 201,
      body: { institution, unitNameError: normalizeUpstreamError(named.body).error },
    }
  return { status: 201, body: { institution: named.body.institution } }
}

/** A escola (o cadastro) e o bloco da escola (contratos, cobranças, passos, vagas e turmas). */
export async function getSchool(
  id: string,
): Promise<
  GatewayResponse<{ institution: InstitutionDetailView; school: SchoolAdminView } | ErrorBody>
> {
  const [institution, school] = await Promise.all([
    gatewayFetch<{ institution: InstitutionDetailView }>(path(id)),
    gatewayFetch<{ school: SchoolAdminView }>(path(id, '/school')),
  ])
  if (institution.status >= 400)
    return { status: institution.status, body: normalizeUpstreamError(institution.body) }
  if (school.status >= 400)
    return { status: school.status, body: normalizeUpstreamError(school.body) }
  return {
    status: 200,
    body: { institution: institution.body.institution, school: school.body.school },
  }
}

/** O nome, o nome da unidade (vazio apaga) ou a situação da escola (Admin). */
export function updateSchool(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ institution: InstitutionView }>> {
  return gatewayFetch(path(id), {
    method: 'PATCH',
    body: pick(body, ['name', 'unitName', 'status']),
  })
}

// ── A gestão (pessoas e convites) ───────────────────────────────────────────────────────────

export function listSchoolPeople(
  id: string,
): Promise<GatewayResponse<{ people: InstitutionPersonView[] }>> {
  return gatewayFetch(path(id, '/people'))
}

/** Convida a gestão da escola por e-mail: o papel é sempre `gestao` (a equipe convida a gestão). */
export function inviteSchoolManager(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ person: InstitutionPersonView; emailSent: boolean }>> {
  return gatewayFetch(path(id, '/invitations'), {
    method: 'POST',
    body: { ...pick(body, ['email']), role: 'gestao' },
  })
}

export function resendSchoolInvitation(
  id: string,
  invitationId: string,
): Promise<GatewayResponse<{ person: InstitutionPersonView; emailSent: boolean }>> {
  return gatewayFetch(path(id, `/invitations/${encodeURIComponent(invitationId)}/resend`), {
    method: 'POST',
  })
}

export function revokeSchoolInvitation(
  id: string,
  invitationId: string,
): Promise<GatewayResponse<{ person: InstitutionPersonView }>> {
  return gatewayFetch(path(id, `/invitations/${encodeURIComponent(invitationId)}/revoke`), {
    method: 'POST',
  })
}

// ── O contrato e as bibliotecas ─────────────────────────────────────────────────────────────

const CONTRACT_FIELDS = [
  'seats',
  'maxTeachers',
  'implantationCents',
  'startsOn',
  'endsOn',
  'priceBands',
] as const

export function createSchoolContract(
  id: string,
  body: unknown,
): Promise<GatewayResponse<{ contract: SchoolContractView }>> {
  return gatewayFetch(path(id, '/contracts'), {
    method: 'POST',
    body: pick(body, CONTRACT_FIELDS),
  })
}

export function updateSchoolContract(
  id: string,
  contractId: string,
  body: unknown,
): Promise<GatewayResponse<{ contract: SchoolContractView }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}`), {
    method: 'PATCH',
    body: pick(body, CONTRACT_FIELDS),
  })
}

/** Descarta o rascunho (o que já entrou em vigor se encerra). */
export function discardSchoolContract(
  id: string,
  contractId: string,
): Promise<GatewayResponse<{ deleted: boolean }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}`), {
    method: 'DELETE',
  })
}

export function activateSchoolContract(
  id: string,
  contractId: string,
): Promise<GatewayResponse<{ contract: SchoolContractView }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}/activate`), {
    method: 'POST',
    body: {},
  })
}

/** O aviso para sair (o fim fica 90 dias depois); sem a data, o aviso é de hoje. */
export function noticeSchoolContract(
  id: string,
  contractId: string,
  body: unknown,
): Promise<GatewayResponse<{ contract: SchoolContractView }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}/notice`), {
    method: 'POST',
    body: pick(body, ['noticeOn']),
  })
}

export function endSchoolContract(
  id: string,
  contractId: string,
): Promise<GatewayResponse<{ contract: SchoolContractView }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}/end`), {
    method: 'POST',
    body: {},
  })
}

/** A Biblioteca Escolar e as turmas cobertas: cada item só com `module`, `allClasses` e `classIds`. */
export function setSchoolContractModules(
  id: string,
  contractId: string,
  body: unknown,
): Promise<GatewayResponse<{ modules: SchoolContractModuleView[] }>> {
  const raw = asObject(body).modules
  const modules = Array.isArray(raw)
    ? raw.map((item) => pick(item, ['module', 'allClasses', 'classIds']))
    : raw
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}/modules`), {
    method: 'PUT',
    body: { modules },
  })
}

// ── As cobranças ────────────────────────────────────────────────────────────────────────────

/** A cobrança do mês ou a implantação: o valor sai do contrato no serviço, nunca do navegador. */
export function createSchoolCharge(
  id: string,
  contractId: string,
  body: unknown,
): Promise<GatewayResponse<{ charge: SchoolChargeView }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}/charges`), {
    method: 'POST',
    body: pick(body, ['kind', 'month', 'dueOn', 'pixText']),
  })
}

/**
 * O texto do Pix, o vencimento e a chave do arquivo da nota. A nota é um PDF: a chave que não
 * termina em `.pdf` (ou fora do formato) para aqui com 400, sem ir ao gateway; o serviço confere de
 * novo. `null` ou vazio apaga a chave.
 */
export async function updateSchoolCharge(
  id: string,
  chargeId: string,
  body: unknown,
): Promise<GatewayResponse<{ charge: SchoolChargeView } | ErrorBody>> {
  const input = pick(body, ['pixText', 'invoiceStorageKey', 'dueOn'])
  const key = typeof input.invoiceStorageKey === 'string' ? input.invoiceStorageKey.trim() : ''
  const refusal = key ? schoolInvoiceKeyRefusal(key) : null
  if (refusal) return { status: 400, body: { error: { code: 'SCHOOL_INVALID', message: refusal } } }
  return gatewayFetch(path(id, `/charges/${encodeURIComponent(chargeId)}`), {
    method: 'PATCH',
    body: input,
  })
}

export function markSchoolChargePaid(
  id: string,
  chargeId: string,
  body: unknown,
): Promise<GatewayResponse<{ charge: SchoolChargeView }>> {
  return gatewayFetch(path(id, `/charges/${encodeURIComponent(chargeId)}/paid`), {
    method: 'POST',
    body: pick(body, ['paidAt']),
  })
}

export function cancelSchoolCharge(
  id: string,
  chargeId: string,
): Promise<GatewayResponse<{ charge: SchoolChargeView }>> {
  return gatewayFetch(path(id, `/charges/${encodeURIComponent(chargeId)}/cancel`), {
    method: 'POST',
    body: {},
  })
}

// ── A implantação ───────────────────────────────────────────────────────────────────────────

const STEP_FIELDS = ['kind', 'title', 'detail', 'scheduledAt', 'sort'] as const

export function createSchoolStep(
  id: string,
  contractId: string,
  body: unknown,
): Promise<GatewayResponse<{ step: SchoolImplantationStepView }>> {
  return gatewayFetch(path(id, `/contracts/${encodeURIComponent(contractId)}/steps`), {
    method: 'POST',
    body: pick(body, STEP_FIELDS),
  })
}

export function updateSchoolStep(
  id: string,
  stepId: string,
  body: unknown,
): Promise<GatewayResponse<{ step: SchoolImplantationStepView }>> {
  return gatewayFetch(path(id, `/steps/${encodeURIComponent(stepId)}`), {
    method: 'PATCH',
    body: pick(body, [...STEP_FIELDS, 'done']),
  })
}

export function deleteSchoolStep(
  id: string,
  stepId: string,
): Promise<GatewayResponse<{ deleted: boolean }>> {
  return gatewayFetch(path(id, `/steps/${encodeURIComponent(stepId)}`), { method: 'DELETE' })
}
