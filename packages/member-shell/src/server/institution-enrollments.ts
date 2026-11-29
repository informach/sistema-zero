import { type CommerceCatalogOffer, CommerceCatalogOfferSchema } from '@sistemazero/core/commerce'
import {
  type ActiveFamilyPlan,
  activeFamilyPlan,
  CODE_PLAN_DEFAULT_OFFER_SLUG,
  COMMUNITY_KIDS_PRODUCT_SKU,
} from '@sistemazero/core/family-tier'
import {
  type ChildPlanCardView,
  type EnrollmentFollowUpView,
  type InstitutionCodePublicView,
  type InstitutionEnrollmentOptionsView,
  type InstitutionEnrollmentView,
  normalizeInstitutionCode,
} from '@sistemazero/core/institutions'
import {
  isChildPlanCardView,
  isEnrollmentFollowUpView,
  isInstitutionCodePublicView,
  isInstitutionEnrollmentOptionsView,
  isInstitutionEnrollmentView,
  isUuid,
  upstreamError,
} from '../lib/institution-enrollment'
import type { GatewayModule, GatewayResponse } from './gateway'

/**
 * As leituras do SERVIDOR para as páginas da inscrição pelo código no Kids (29/11/2026, Famílias e
 * Escolas, lote 14): a página pública do código, a da inscrição na área dos pais e a da situação
 * da inscrição. Só leitura (Server Component): nada aqui renova o token nem grava cookie. Falha de
 * leitura nunca vira "não existe": quem chama mostra "não conseguimos agora". Lote 19: o
 * acompanhamento da família (B10, "Quem acompanha", aba Progresso) e o cartão do plano no Início da
 * criança (`readEnrollmentFollowUp`, `readChildPlans`).
 */
export interface InstitutionEnrollmentReadsDeps {
  gateway: Pick<GatewayModule, 'gatewayFetchReadonly'>
  /** POST público ao gateway, sem Bearer (repassa o IP de quem pediu). */
  publicPost: <T>(path: string, body: unknown) => Promise<GatewayResponse<T>>
}

export type InstitutionCodeRead =
  | { kind: 'ok'; code: InstitutionCodePublicView }
  | { kind: 'not-found' }
  | { kind: 'rate-limited' }
  | { kind: 'unavailable' }

export type ServiceRead<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'not-found' }
  | { kind: 'unavailable' }

/** As duas ofertas do plano pelo código (preço, garantia e meios vêm daqui, nunca escritos à mão). */
export interface CodePlanOffers {
  monthly: CommerceCatalogOffer
  sixMonths: CommerceCatalogOffer | null
}

export type InstitutionEnrollmentReads = ReturnType<typeof createInstitutionEnrollmentReads>

/**
 * Lote 19: prazos próprios das duas leituras novas. O cartão do plano entra no Início da criança, a
 * página mais aberta do Kids: sem resposta em 2,5 s, a página segue sem ele (o serviço guarda as
 * evidências por 60 s, então a visita seguinte costuma achar pronto). O acompanhamento da família
 * mora em páginas da área dos pais e espera um pouco mais.
 */
const CHILD_PLANS_TIMEOUT_MS = 2500
const FOLLOW_UP_TIMEOUT_MS = 5000

/** Uma matrícula do `/members/commerce/access`, como o `activeFamilyPlan` do core a lê. */
type AccessItem = {
  offerId: string | null
  kind: string
  accessType: string | null
  origin: string | null
}

/**
 * A matrícula lida do members. O `accessType` (a chave-mestra, `all_kids_courses`) vai junto: a
 * Comunidade concedida à mão pela equipe vem SEM oferta, e o core a reconhece por ele (revisão do
 * lote 14). Lote 16: a `origin` de instituição também (`institution-courtesy` ou `institution`;
 * ausente no members antigo = `null`): a matrícula da instituição sem oferta nunca é a Comunidade.
 */
const accessItem = (value: unknown): AccessItem | null => {
  if (typeof value !== 'object' || value === null) return null
  const item = value as {
    offerId?: unknown
    kind?: unknown
    accessType?: unknown
    origin?: unknown
  }
  if (typeof item.kind !== 'string') return null
  return {
    offerId: typeof item.offerId === 'string' ? item.offerId : null,
    kind: item.kind,
    accessType: typeof item.accessType === 'string' ? item.accessType : null,
    origin: typeof item.origin === 'string' ? item.origin : null,
  }
}

export function createInstitutionEnrollmentReads(deps: InstitutionEnrollmentReadsDeps) {
  const read = deps.gateway.gatewayFetchReadonly

  async function offer(ref: string): Promise<CommerceCatalogOffer | null | 'unavailable'> {
    const found = await read(`/catalog/offers/${encodeURIComponent(ref)}`)
    if (found.status === 404) return null
    const parsed = CommerceCatalogOfferSchema.safeParse(found.body)
    return found.status === 200 && parsed.success ? parsed.data : 'unavailable'
  }

  /**
   * A consulta pública do código (sem sessão, com o limite por IP da borda). Formato impossível nem
   * vai ao gateway. `kind` desconhecido (o bilhete do lote 28) = "não encontramos".
   */
  async function readInstitutionCode(raw: string): Promise<InstitutionCodeRead> {
    const code = normalizeInstitutionCode(raw)
    if (!code) return { kind: 'not-found' }
    const response = await deps.publicPost<{ code?: unknown }>('/institutions/codes/lookup', {
      code,
    })
    const view = response.body?.code
    if (response.status === 200)
      return isInstitutionCodePublicView(view) ? { kind: 'ok', code: view } : { kind: 'not-found' }
    if (
      response.status === 404 &&
      upstreamError(response.body).code === 'INSTITUTION_CODE_NOT_FOUND'
    )
      return { kind: 'not-found' }
    if (response.status === 429) return { kind: 'rate-limited' }
    return { kind: 'unavailable' }
  }

  /** O que a página da inscrição precisa (com o JWT do responsável). */
  async function readEnrollmentOptions(
    raw: string,
  ): Promise<ServiceRead<InstitutionEnrollmentOptionsView>> {
    const code = normalizeInstitutionCode(raw)
    if (!code) return { kind: 'not-found' }
    const response = await read<unknown>('/institutions/enrollments/options', { query: { code } })
    if (response.status === 200 && isInstitutionEnrollmentOptionsView(response.body))
      return { kind: 'ok', value: response.body }
    if (
      response.status === 404 &&
      upstreamError(response.body).code === 'INSTITUTION_CODE_NOT_FOUND'
    )
      return { kind: 'not-found' }
    return { kind: 'unavailable' }
  }

  async function readEnrollment(id: string): Promise<ServiceRead<InstitutionEnrollmentView>> {
    if (!isUuid(id)) return { kind: 'not-found' }
    const response = await read<{ enrollment?: unknown }>(
      `/institutions/enrollments/${encodeURIComponent(id)}`,
    )
    const enrollment = response.body?.enrollment
    if (response.status === 200 && isInstitutionEnrollmentView(enrollment))
      return { kind: 'ok', value: enrollment }
    if (response.status === 404 && upstreamError(response.body).code === 'ENROLLMENT_NOT_FOUND')
      return { kind: 'not-found' }
    return { kind: 'unavailable' }
  }

  /**
   * Lote 19 (B10, "Quem acompanha" e a aba Progresso): o acompanhamento de uma inscrição
   * confirmada de clínica ou projeto, com o JWT do responsável (o serviço filtra pela conta). Id
   * fora do uuid nem vai à borda. 404 `ENROLLMENT_NOT_FOUND` = de outra conta ou inexistente; 409
   * (não confirmada, ou de escola) e o resto (serviço antigo, rota ausente, resposta torta) =
   * `unavailable`: quem chama mostra a B10 sem as pessoas e sem o plano.
   */
  async function readEnrollmentFollowUp(id: string): Promise<ServiceRead<EnrollmentFollowUpView>> {
    if (!isUuid(id)) return { kind: 'not-found' }
    const response = await read<unknown>(
      `/institutions/enrollments/${encodeURIComponent(id)}/follow-up`,
      { timeoutMs: FOLLOW_UP_TIMEOUT_MS },
    )
    if (response.status === 200 && isEnrollmentFollowUpView(response.body))
      return { kind: 'ok', value: response.body }
    if (response.status === 404 && upstreamError(response.body).code === 'ENROLLMENT_NOT_FOUND')
      return { kind: 'not-found' }
    return { kind: 'unavailable' }
  }

  /**
   * Lote 19 (regra adotada 106): os planos combinados da criança para o cartão do Início. Só faz
   * sentido na sessão de PERFIL: quem chama decide (esta fábrica não lê a sessão), e a borda e o
   * serviço recusam a sessão da conta. Qualquer falha, ou um cartão fora do formato, = `null`, e o
   * Início segue sem o cartão.
   */
  async function readChildPlans(): Promise<ChildPlanCardView[] | null> {
    const response = await read<{ plans?: unknown }>('/institutions/me/plans', {
      timeoutMs: CHILD_PLANS_TIMEOUT_MS,
    })
    const plans = response.body?.plans
    return response.status === 200 && Array.isArray(plans) && plans.every(isChildPlanCardView)
      ? plans
      : null
  }

  /** As inscrições da conta (mais novas primeiro); `null` = a leitura falhou. */
  async function listEnrollments(): Promise<InstitutionEnrollmentView[] | null> {
    const response = await read<{ enrollments?: unknown }>('/institutions/enrollments')
    const list = response.body?.enrollments
    return response.status === 200 && Array.isArray(list) && list.every(isInstitutionEnrollmentView)
      ? list
      : null
  }

  /**
   * O plano da família da conta (seção 2.4): as matrículas ativas do `/members/commerce/access` e o
   * SKU do produto da oferta de cada uma (a matrícula leva o produto do componente do combo). Sem a
   * leitura, `unknown`: a tela não promete "sem pagar" no escuro (quem decide é o funil).
   */
  async function readFamilyPlan(): Promise<ActiveFamilyPlan> {
    const access = await read<{ items?: unknown }>('/members/commerce/access')
    const raw = access.body?.items
    if (access.status !== 200 || !Array.isArray(raw)) return { state: 'unknown' }
    const parsed = raw.map(accessItem)
    const items = parsed.filter((item): item is AccessItem => item !== null)
    if (items.length !== parsed.length) return { state: 'unknown' }
    // Todas as matrículas vão ao core (ele ignora o presente e reconhece a Comunidade sem oferta
    // pelo `accessType`); só as que têm oferta precisam do SKU do catálogo.
    const offerIds = [
      ...new Set(
        items.flatMap((item) =>
          item.kind !== 'gift' && item.offerId !== null && item.offerId !== ''
            ? [item.offerId]
            : [],
        ),
      ),
    ]
    const skus = new Map<string, string | null>()
    await Promise.all(
      offerIds.map(async (offerId) => {
        const found = await offer(offerId)
        // Sem resposta, o id fica de fora do mapa e o core diz `unknown`.
        if (found === 'unavailable') return
        skus.set(offerId, found?.product.sku ?? null)
      }),
    )
    return activeFamilyPlan(items, skus)
  }

  /** A oferta mensal do plano pelo código e a irmã de 6 meses (pelo alternador). */
  async function readCodePlanOffers(): Promise<CodePlanOffers | null> {
    const monthly = await offer(CODE_PLAN_DEFAULT_OFFER_SLUG)
    if (!monthly || monthly === 'unavailable' || !monthly.isAvailable) return null
    const otherSlug = monthly.content?.altOffer?.slug
    const other = otherSlug && otherSlug !== monthly.slug ? await offer(otherSlug) : null
    const sixMonths =
      other &&
      other !== 'unavailable' &&
      other.isAvailable &&
      other.product.id === monthly.product.id
        ? other
        : null
    return { monthly, sixMonths }
  }

  /**
   * A oferta principal da Comunidade Kids (o "R$ 97" das frases sai dela). Sem ela, `null`, e a
   * frase diz "o plano completo".
   */
  async function readCommunityOffer(): Promise<CommerceCatalogOffer | null> {
    const product = await read<{ primaryOfferSlug?: unknown }>(
      `/catalog/products/by-sku/${encodeURIComponent(COMMUNITY_KIDS_PRODUCT_SKU)}`,
    )
    const slug = product.body?.primaryOfferSlug
    if (product.status !== 200 || typeof slug !== 'string' || !slug) return null
    const found = await offer(slug)
    return found && found !== 'unavailable' ? found : null
  }

  return {
    readInstitutionCode,
    readEnrollmentOptions,
    readEnrollment,
    readEnrollmentFollowUp,
    readChildPlans,
    listEnrollments,
    readFamilyPlan,
    readCodePlanOffers,
    readCommunityOffer,
  }
}
