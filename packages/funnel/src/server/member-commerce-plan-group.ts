import type { CommerceOrigin } from '@sistemazero/core/commerce'
import {
  EXTRA_PROFILE_PRODUCT_SKU,
  FAMILY_PLAN_PRODUCT_SKUS,
  familyPlanGroupOf,
  type InstitutionEntitlementOrigin,
} from '@sistemazero/core/family-tier'
import { z } from 'zod'
import type { GatewayClient } from '../lib/gateway-client'

/**
 * A TRAVA DA COMPRA DA CONTA por grupo de planos (29/11/2026, Famílias e Escolas, lote 13; regra 1:
 * "nunca dois planos"). O mini checkout trava uma intenção financeira por conta e PRODUTO
 * (`member_product_claims` + o advisory lock). Para os produtos de um grupo de planos (o plano pelo
 * código e a Comunidade Kids de R$ 97, `FAMILY_PLAN_PRODUCT_SKUS` no core) a chave passa a ser a do
 * GRUPO: a conta não abre a cobrança de um plano enquanto a do outro está em andamento. Produto fora
 * de grupo (curso, ferramenta, perfil extra) segue com a chave do próprio produto, como antes.
 *
 * A coluna `product_id` é uuid: o grupo usa um uuid FIXO, que não colide com id de produto (os do
 * catálogo são v4 aleatórios). Uma reivindicação da Comunidade gravada ANTES deste lote ficou com o
 * id do produto: a loja ainda a enxerga e a apaga na transição (`legacyFamilyPlanClaim`, revisão do
 * lote 13).
 */
export const FAMILY_PLAN_CLAIM_KEY = '00000000-0000-4000-8000-00000000fa01'

/** Os SKUs do grupo, para a loja achar a reivindicação antiga pelo produto da compra. */
export const FAMILY_PLAN_SKUS: readonly string[] = FAMILY_PLAN_PRODUCT_SKUS

/**
 * A chave da VAGA do perfil extra (lote 15, seção 6.3): um uuid fixo por vaga,
 * `00000000-0000-4000-8000-0000000e00<vaga em hexadecimal>`. Duas abas na mesma vaga dividem a
 * reivindicação (uma cobrança só); a vaga seguinte é outra intenção, e a conta pode ter até
 * `MAX_EXTRA_PROFILES_PER_ACCOUNT` assinaturas do perfil extra.
 */
export function extraProfileClaimKey(slot: number): string {
  return `00000000-0000-4000-8000-0000000e00${slot.toString(16).padStart(2, '0')}`
}

/**
 * A chave da trava e da reivindicação: a do grupo de planos, a da vaga do perfil extra (só pela
 * origem `extra-profile`, lote 15) ou a do próprio produto. O perfil extra comprado por outra
 * origem antes do lote 15 continua com a chave do produto (a recusa do despacho e o `savePlan` o
 * acham).
 */
export function commerceClaimKey(
  product: { id: string; sku: string },
  origin?: CommerceOrigin | null,
): string {
  if (familyPlanGroupOf(product.sku)) return FAMILY_PLAN_CLAIM_KEY
  if (product.sku === EXTRA_PROFILE_PRODUCT_SKU && origin?.kind === 'extra-profile')
    return extraProfileClaimKey(origin.slot)
  return product.id
}

/** O SKU do produto da oferta de cada matrícula, pelo id da oferta (`null` = o catálogo não a tem). */
export type AccessOfferSkus = ReadonlyMap<string, string | null>

/** A origem da matrícula da cortesia (lote 16, `institutionEntitlementOrigin` do core). */
const COURTESY_ORIGIN: InstitutionEntitlementOrigin = 'institution-courtesy'

/** O prazo TOTAL para ler os acessos e as ofertas antes da trava (revisão do lote 13). */
export const ACCESS_OFFER_SKUS_DEADLINE_MS = 3_000

const accessSchema = z.object({
  items: z.array(
    z.object({
      offerId: z.string().nullable().optional(),
      kind: z.enum(['gift', 'manual', 'paid']),
      // A chave-mestra da matrícula (`all_kids_courses`): a Comunidade concedida à mão pela equipe
      // vem SEM oferta, e o `activeFamilyPlan` do core a reconhece por aqui (revisão do lote 14). O
      // zod descartaria o campo não declarado.
      accessType: z.string().nullable().optional(),
      // Lote 15: o estado do plano da família (`resolveFamilyPlanCurrent` do core) lê a assinatura,
      // a validade, o produto e a data da concessão (`grantedAt`, campo novo do members: ausente no
      // members anterior) de cada matrícula.
      productId: z.string().nullable().optional(),
      subscriptionId: z.string().nullable().optional(),
      expiresAt: z.string().nullable().optional(),
      grantedAt: z.string().nullable().optional(),
      // Lote 16 (só acréscimo do members; ausente no members anterior): a origem de instituição da
      // matrícula (`institution-courtesy` = a cortesia, `institution` = a vaga da escola do lote
      // 29). Texto livre: um valor novo nunca derruba a leitura. O `activeFamilyPlan` e o estado do
      // plano do core a leem; o zod descartaria o campo não declarado.
      origin: z.string().nullable().optional(),
    }),
  ),
})
const offerSkuSchema = z.object({ product: z.object({ sku: z.string() }) })

export type AccessItem = {
  offerId?: string | null
  kind: string
  accessType?: string | null
  productId?: string | null
  subscriptionId?: string | null
  expiresAt?: string | null
  grantedAt?: string | null
  /** Lote 16: a origem de instituição da matrícula (`institutionEntitlementOrigin` do core). */
  origin?: string | null
}

/**
 * A leitura de antes da trava: os acessos (ATIVOS) da conta e o SKU da oferta de cada um. Os itens
 * vão junto desde o lote 14: o plano da família ativo (`activeFamilyPlan` do core) sai dos dois.
 */
export interface AccessOfferRead {
  items: AccessItem[]
  skus: AccessOfferSkus
}

/** Os ids das ofertas das matrículas que contam (não presente), sem repetir. */
function countedOfferIds(items: readonly AccessItem[]): string[] {
  const ids: string[] = []
  for (const item of items)
    if (item.kind !== 'gift' && typeof item.offerId === 'string' && item.offerId)
      ids.push(item.offerId)
  return [...new Set(ids)]
}

/**
 * Lido ANTES da trava da compra (revisão do lote 13): a trava segura um advisory lock e uma
 * transação aberta, então nada de catálogo lá dentro. Lê os acessos da conta no members e o SKU da
 * oferta de cada um, em paralelo, cada oferta uma vez, com um prazo TOTAL curto. Oferta que o
 * catálogo não acha (404) vira `null` (não é plano). `null` no resultado = o members ou o catálogo
 * não respondeu a tempo: quem decide trata como desconhecido e nunca libera a reivindicação no
 * escuro. Devolve também os itens lidos (lote 14), para o plano da família ativo.
 */
export async function resolveAccessOfferSkus(
  gateway: Pick<GatewayClient, 'getCommerceAccess' | 'getOffer'>,
  accountId: string,
  deadlineMs: number = ACCESS_OFFER_SKUS_DEADLINE_MS,
): Promise<AccessOfferRead | null> {
  const read = async (): Promise<AccessOfferRead | null> => {
    const facts = await gateway.getCommerceAccess(accountId)
    const access = accessSchema.safeParse(facts.body)
    if (facts.status !== 200 || !access.success) return null
    const offerIds = countedOfferIds(access.data.items)
    const results = await Promise.all(offerIds.map((offerId) => gateway.getOffer(offerId)))
    const skus = new Map<string, string | null>()
    for (const [index, result] of results.entries()) {
      const offerId = offerIds[index]
      if (offerId === undefined) continue
      if (result.status === 404) {
        skus.set(offerId, null)
        continue
      }
      const parsed = offerSkuSchema.safeParse(result.body)
      if (result.status !== 200 || !parsed.success) return null
      skus.set(offerId, parsed.data.product.sku)
    }
    return { items: access.data.items, skus }
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), deadlineMs)
  })
  try {
    return await Promise.race([read().catch(() => null), deadline])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * A conta tem acesso (não presente) vindo do OUTRO plano do grupo, isto é, de um produto do grupo
 * DIFERENTE do da compra? O mesmo plano não conta (renovar ou comprar o período seguinte antes de
 * vencer segue a regra de antes). Cada matrícula leva o produto do COMPONENTE do combo, então o
 * plano sai da OFERTA da matrícula (`skus`, lido antes da trava). `null` = não dá para saber (sem a
 * leitura, ou uma matrícula cuja oferta não foi lida). `ignoreSku` (lote 15): o plano que a troca
 * está substituindo não conta (o acesso dele segue até o fim do período pago). Lote 16: a cortesia
 * (`origin: 'institution-courtesy'`) não é um plano pago e não segura a reivindicação: quem decide
 * se a conta pode comprar (o fim do mês da cortesia) é a régua do core.
 */
export function otherFamilyPlanInAccess(
  items: readonly AccessItem[],
  skus: AccessOfferSkus | null,
  productSku: string,
  ignoreSku?: string | null,
): boolean | null {
  const group = familyPlanGroupOf(productSku)
  if (!group) return false
  let unknown = false
  const paidItems = items.filter((item) => item.origin !== COURTESY_ORIGIN)
  for (const offerId of countedOfferIds(paidItems)) {
    if (!skus?.has(offerId)) {
      unknown = true
      continue
    }
    const sku = skus.get(offerId)
    if (sku && sku !== productSku && sku !== ignoreSku && familyPlanGroupOf(sku) === group)
      return true
  }
  return unknown ? null : false
}
