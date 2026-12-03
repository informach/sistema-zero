import { type CommerceCatalogOffer, CommerceCatalogOfferSchema } from '@sistemazero/core/commerce'
import {
  type ActiveFamilyPlan,
  activeFamilyPlan,
  CODE_PLAN_DEFAULT_OFFER_SLUG,
  COMMUNITY_KIDS_PRODUCT_SKU,
} from '@sistemazero/core/family-tier'
import type { GatewayModule } from './gateway'

/**
 * As leituras do SERVIDOR que a Conta e a tela Planos do Kids fazem direto nos serviços: o plano da
 * família da conta (pelas matrículas do members e as ofertas do catálogo), as ofertas do plano pelo
 * código e a oferta principal da Comunidade Kids. Só leitura (Server Component): nada aqui renova o
 * token nem grava cookie. Falha de leitura nunca vira "sem plano": quem chama mostra "não
 * conseguimos agora".
 */
export interface FamilyPlanAccountReadsDeps {
  gateway: Pick<GatewayModule, 'gatewayFetchReadonly'>
}

/** As duas ofertas do plano pelo código (preço, garantia e meios vêm daqui, nunca escritos à mão). */
export interface CodePlanOffers {
  monthly: CommerceCatalogOffer
  sixMonths: CommerceCatalogOffer | null
}

export type FamilyPlanAccountReads = ReturnType<typeof createFamilyPlanAccountReads>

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

export function createFamilyPlanAccountReads(deps: FamilyPlanAccountReadsDeps) {
  const read = deps.gateway.gatewayFetchReadonly

  async function offer(ref: string): Promise<CommerceCatalogOffer | null | 'unavailable'> {
    const found = await read(`/catalog/offers/${encodeURIComponent(ref)}`)
    if (found.status === 404) return null
    const parsed = CommerceCatalogOfferSchema.safeParse(found.body)
    return found.status === 200 && parsed.success ? parsed.data : 'unavailable'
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

  return { readFamilyPlan, readCodePlanOffers, readCommunityOffer }
}
