import { familyPlanGroupOf } from '@sistemazero/core/family-tier'
import { z } from 'zod'
import type { GatewayClient } from '../lib/gateway-client'
import { type AccessOfferSkus, otherFamilyPlanInAccess } from './member-commerce-plan-group'
import type { MemberCommerceUnit } from './member-commerce-store'

const stateSchema = z.object({ status: z.string() })
const accessSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().nullable(),
      offerId: z.string().nullable().optional(),
      kind: z.enum(['gift', 'manual', 'paid']),
      // Lote 16: a origem (a cortesia não segura a reivindicação do grupo); o zod a descartaria.
      origin: z.string().nullable().optional(),
    }),
  ),
})

/**
 * A troca de plano (lote 15, seção 8.3): a reivindicação do grupo é da compra do plano que está
 * sendo trocado. Conferido pela guarda ANTES da trava (`familyPlanOriginGuard`).
 * - `replacingLeadIds`: os leads dessa compra (a assinatura: `findLeadBySubscription`; o pedido
 *   guardado: o `from_lead_id` da linha);
 * - `replacingOfferSlug`: a oferta do plano trocado (o plano avulso, os 6 meses ou a anual no Pix,
 *   não tem assinatura: o lead é reconhecido pela oferta que ele comprou);
 * - `replacingSku`: o SKU do plano trocado (o acesso dele segue até o fim do período pago e não
 *   segura a reivindicação).
 */
export interface ClaimReplacement {
  replacingLeadIds?: readonly string[]
  replacingOfferSlug?: string | null
  replacingSku?: string | null
}

/**
 * Executado sob lock de conta/produto (ou de conta/GRUPO de planos, lote 13). Falha de leitura
 * conserva a reivindicação. No grupo de planos, a reivindicação também fica enquanto a conta tem
 * acesso vindo do OUTRO plano do grupo (o mesmo plano segue a regra de antes). O SKU da oferta de
 * cada acesso chega PRONTO em `offerSkus` (`resolveAccessOfferSkus`, lido antes da trava: nada de
 * catálogo aqui dentro). Sem como saber, `'unavailable'`: quem chama não cobra e não libera.
 *
 * Lote 15: com `replacing`, a reivindicação do lead do plano trocado (pago e concedido, só pelo
 * banco: nenhuma chamada HTTP neste caminho) é liberada sem olhar o status da assinatura nem o
 * outro plano daquele SKU. Sem isso a troca bateria no 409 `PAYMENT_IN_PROGRESS`.
 */
export async function canReleaseProductClaim(
  unit: MemberCommerceUnit,
  gateway: GatewayClient,
  accountId: string,
  product: { id: string; sku: string },
  offerSkus: AccessOfferSkus | null = null,
  replacing: ClaimReplacement | null = null,
): Promise<boolean | 'unavailable'> {
  if (!unit.claim) return true
  const lead = await unit.repo.getLead(unit.claim.leadId)
  if (!lead || lead.buyerUserId !== accountId) return false
  if (replacing && lead.paidAt && lead.membersGrantedAt) {
    const byLead = replacing.replacingLeadIds?.includes(lead.id) === true
    const byOffer =
      typeof replacing.replacingOfferSlug === 'string' &&
      replacing.replacingOfferSlug !== '' &&
      lead.offerRef === replacing.replacingOfferSlug
    if (byLead || byOffer) return true
  }
  if (!lead.paymentId && !lead.subscriptionId) return false
  if (lead.subscriptionId) {
    const result = await gateway.getSubscription(lead.subscriptionId)
    const parsed = stateSchema.safeParse(result.body)
    if (
      result.status !== 200 ||
      !parsed.success ||
      !['CANCELED', 'EXPIRED'].includes(parsed.data.status)
    )
      return false
  }
  if (!lead.paymentId) return false
  const result = await gateway.getPayment(lead.paymentId)
  const parsed = stateSchema.safeParse(result.body)
  if (result.status !== 200 || !parsed.success) return false
  const terminal = ['FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED'].includes(parsed.data.status)
  if (!terminal && (parsed.data.status !== 'PAID' || !lead.paidAt || !lead.membersGrantedAt))
    return false
  const facts = await gateway.getCommerceAccess(accountId)
  const access = accessSchema.safeParse(facts.body)
  if (facts.status !== 200 || !access.success) return false
  if (access.data.items.some((item) => item.productId === product.id && item.kind !== 'gift'))
    return false
  if (familyPlanGroupOf(product.sku)) {
    const other = otherFamilyPlanInAccess(
      access.data.items,
      offerSkus,
      product.sku,
      replacing?.replacingSku ?? null,
    )
    if (other === null) return 'unavailable'
    return !other
  }
  return true
}
