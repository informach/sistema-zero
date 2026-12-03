import { getFunnelByKey } from '../funnels/registry'
import type { GatewayClient } from '../lib/gateway-client'
import { formatBRLFromCents, formatBRLFromCents2 } from '../lib/money'
import { getActiveOffer } from './catalog'
import { primaryOfferSlug } from './page-offer'

type Log = (event: string, meta?: Record<string, unknown>) => void

/**
 * O preço mensal da Comunidade Kids (o "R$ 97" das frases): a oferta principal da página dela, só
 * quando é a assinatura mensal. Sem ela, a frase diz "o plano completo".
 */
export async function readCommunityMonthlyCents(
  gateway: Pick<GatewayClient, 'getOffer' | 'getProductBySku'>,
  log?: Log,
): Promise<number | null> {
  const funnel = getFunnelByKey('kids/comunidade-dos-criadores')
  if (!funnel) return null
  const slug = await primaryOfferSlug(gateway, funnel.productSku, { log })
  const offer = slug ? await getActiveOffer(gateway, slug, { log }) : null
  return offer && offer.pricingMode === 'subscription' && offer.billingIntervalMonths === 1
    ? offer.priceCents
    : null
}

/** O valor em reais, com centavos só quando houver: R$ 399 ou R$ 69,90. */
export function formatarPreco(cents: number): string {
  return Math.round(cents) % 100 === 0 ? formatBRLFromCents(cents) : formatBRLFromCents2(cents)
}
