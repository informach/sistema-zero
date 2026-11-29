import type {
  AssignmentDetailView,
  AssignmentOptionsView,
  AssignmentSummaryView,
  InstitutionChildFileView,
  InstitutionChildrenView,
  InstitutionCourtesyView,
  InstitutionMuralView,
  InstitutionOverviewView,
  InstitutionProfessionalsView,
  InstitutionSpaceSummaryView,
} from '@sistemazero/core/institutions'
import {
  areaUpstreamError,
  assignmentItemsOf,
  isAssignmentDetailView,
  isAssignmentOptionsView,
  isInstitutionChildFileView,
  isInstitutionChildrenView,
  isInstitutionCourtesyView,
  isInstitutionMuralView,
  isInstitutionOverviewView,
  isInstitutionProfessionalsView,
  isInstitutionSpaceSummaryView,
  isUuid,
  spacesOf,
} from '../lib/institution-space'
import type { MembersAudience } from './clients'
import type { GatewayModule, GatewayResponse } from './gateway'

/**
 * As leituras do SERVIDOR para a área das instituições na comunidade adulta (29/11/2026, Famílias e
 * Escolas, lote 19; contrato em `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 3.3,
 * 3.6 e 14.4). Só leitura (Server Component): nada aqui renova o token nem grava cookie (o proxy já
 * renovou antes do render). Só o app adulto: no Kids nenhuma leitura vai à borda.
 *
 * - 403 vira `forbidden` com a frase do serviço (a página mostra dentro da moldura mínima);
 * - 404 com um código de "não encontrado" do serviço vira `not-found`; o 404 sem código (a rota
 *   que ainda não existe, o serviço antigo da ordem de deploy) vira `unavailable`;
 * - resposta torta, 5xx, 401 e rede viram `unavailable` ("Não foi possível abrir agora.").
 */
export type SpaceRead<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'forbidden'; message: string }
  | { kind: 'not-found' }
  | { kind: 'unavailable' }

export interface InstitutionSpaceReadsDeps {
  gateway: Pick<GatewayModule, 'gatewayFetchReadonly'>
  audience: MembersAudience
}

export type InstitutionSpaceReads = ReturnType<typeof createInstitutionSpaceReads>

/** O prazo da leitura do menu (a mesma régua da entrada do Arquipélago no layout). */
export const INSTITUTION_SPACES_MENU_TIMEOUT_MS = 1500

/** A frase quando o 403 chega sem frase (não deveria: o serviço sempre escreve). */
const FORBIDDEN_FALLBACK = 'Esta parte é da equipe da instituição.'

/** Os "não encontrado" do serviço (o 404 sem eles é a rota ausente). */
const NOT_FOUND_CODES = new Set([
  'CHILD_NOT_FOUND',
  'INSTITUTION_NOT_FOUND',
  'ASSIGNMENT_NOT_FOUND',
  'ENROLLMENT_NOT_FOUND',
])

function readOf<T>(
  response: GatewayResponse<unknown>,
  guard: (value: unknown) => T | null,
): SpaceRead<T> {
  if (response.status === 200) {
    const value = guard(response.body)
    return value === null ? { kind: 'unavailable' } : { kind: 'ok', value }
  }
  const { code, message } = areaUpstreamError(response.body)
  if (response.status === 403)
    return { kind: 'forbidden', message: message?.trim() ? message : FORBIDDEN_FALLBACK }
  if (response.status === 404 && code !== undefined && NOT_FOUND_CODES.has(code))
    return { kind: 'not-found' }
  return { kind: 'unavailable' }
}

const as =
  <T>(is: (value: unknown) => value is T) =>
  (value: unknown): T | null =>
    is(value) ? value : null

export function createInstitutionSpaceReads(deps: InstitutionSpaceReadsDeps) {
  const adult = deps.audience === 'adult'

  async function get<T>(
    path: string,
    guard: (value: unknown) => T | null,
    query?: Record<string, string>,
  ): Promise<SpaceRead<T>> {
    if (!adult) return { kind: 'unavailable' }
    try {
      return readOf(await deps.gateway.gatewayFetchReadonly<unknown>(path, { query }), guard)
    } catch {
      return { kind: 'unavailable' }
    }
  }

  const base = (id: string) => `/institutions/space/${encodeURIComponent(id.toLowerCase())}`

  /**
   * As áreas de quem vê, para o item do menu do aluno. `null` no Kids, na falha, na resposta torta
   * ou depois de 1,5 s (o menu cai em "Área da instituição"). Quem chama só pede com vínculo de
   * área na sessão (`shouldReadInstitutionSpaces` da comunidade): sem ele, nem chama.
   */
  async function listSpaces(): Promise<InstitutionSpaceSummaryView[] | null> {
    if (!adult) return null
    try {
      const response = await deps.gateway.gatewayFetchReadonly<unknown>('/institutions/space', {
        signal: AbortSignal.timeout(INSTITUTION_SPACES_MENU_TIMEOUT_MS),
      })
      return response.status === 200 ? spacesOf(response.body) : null
    } catch {
      return null
    }
  }

  /** Id que não é uuid nem vai à borda (`not-found`). */
  function invalid(...ids: string[]): boolean {
    return !ids.every(isUuid)
  }

  async function readSpace(id: string): Promise<SpaceRead<InstitutionSpaceSummaryView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(base(id), as(isInstitutionSpaceSummaryView))
  }

  async function readOverview(id: string): Promise<SpaceRead<InstitutionOverviewView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/overview`, as(isInstitutionOverviewView))
  }

  async function readChildren(id: string): Promise<SpaceRead<InstitutionChildrenView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/children`, as(isInstitutionChildrenView))
  }

  async function readChildFile(
    id: string,
    profileId: string,
  ): Promise<SpaceRead<InstitutionChildFileView>> {
    if (invalid(id, profileId)) return { kind: 'not-found' }
    return get(
      `${base(id)}/children/${encodeURIComponent(profileId.toLowerCase())}`,
      as(isInstitutionChildFileView),
    )
  }

  async function readProfessionals(id: string): Promise<SpaceRead<InstitutionProfessionalsView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/professionals`, as(isInstitutionProfessionalsView))
  }

  /** Os conjuntos usáveis e as crianças do lote 18 (`GET …/assignments/options`). */
  async function readPlanOptions(id: string): Promise<SpaceRead<AssignmentOptionsView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/assignments/options`, as(isAssignmentOptionsView))
  }

  /** Os planos do profissional (lote 18, `?state=abertas|encerradas`). */
  async function readPlans(
    id: string,
    state: 'abertas' | 'encerradas',
  ): Promise<SpaceRead<{ items: AssignmentSummaryView[] }>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/assignments`, assignmentItemsOf, {
      state: state === 'encerradas' ? 'encerradas' : 'abertas',
    })
  }

  async function readPlan(
    id: string,
    assignmentId: string,
  ): Promise<SpaceRead<AssignmentDetailView>> {
    if (invalid(id, assignmentId)) return { kind: 'not-found' }
    return get(
      `${base(id)}/assignments/${encodeURIComponent(assignmentId.toLowerCase())}`,
      as(isAssignmentDetailView),
    )
  }

  /** O plano de cortesia (lote 16): só a coordenação; a visita recebe 403. */
  async function readCourtesy(id: string): Promise<SpaceRead<InstitutionCourtesyView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/courtesy`, as(isInstitutionCourtesyView))
  }

  /** O mural (lote 17): só a coordenação da clínica; a visita recebe 403. */
  async function readMural(id: string): Promise<SpaceRead<InstitutionMuralView>> {
    if (invalid(id)) return { kind: 'not-found' }
    return get(`${base(id)}/mural`, as(isInstitutionMuralView))
  }

  return {
    listSpaces,
    readSpace,
    readOverview,
    readChildren,
    readChildFile,
    readProfessionals,
    readPlanOptions,
    readPlans,
    readPlan,
    readCourtesy,
    readMural,
  }
}
