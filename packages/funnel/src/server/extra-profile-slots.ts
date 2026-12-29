import {
  EXTRA_PROFILE_OFFER_SLUG,
  MAX_EXTRA_PROFILES_PER_ACCOUNT,
} from '@sistemazero/core/family-plan'
import { z } from 'zod'
import type { FunnelRepo } from '../db/repo'
import type { GatewayClient } from '../lib/gateway-client'
import { extraProfileClaimKey } from './member-commerce-plan-group'
import type { MemberCommerceStore, MemberProductClaim } from './member-commerce-store'

export interface ExtraProfileSlot {
  slot: number
  claim: MemberProductClaim | null
  state: 'free' | 'occupied' | 'unknown'
}
export interface ExtraProfileSlots {
  slots: ExtraProfileSlot[]
  known: boolean
  nextSlot: number | null
}
const sourceSchema = z.object({ id: z.string(), status: z.string() })

/**
 * A vaga pertence à fonte financeira do claim, não ao checkout mutável da oferta. Consultas
 * externas acontecem antes da transação de cobrança; o executor compara a identidade do claim
 * novamente sob o lock da vaga. UNKNOWN nunca libera capacidade.
 */
export async function readExtraProfileSlots(input: {
  accountId: string
  store: Pick<MemberCommerceStore, 'extraProfileClaims'>
  repo: Pick<FunnelRepo, 'getLead'>
  gateway: Pick<GatewayClient, 'getSubscription' | 'getPayment'>
  active: number
  known: boolean
  activeSubscriptionIds: readonly string[]
}): Promise<ExtraProfileSlots> {
  const claims = await input.store.extraProfileClaims(input.accountId)
  const byKey = new Map(claims.map((claim) => [claim.productId, claim]))
  const active = new Set(input.activeSubscriptionIds)
  const mappedActive = new Set<string>()
  const inspect = async (claim: MemberProductClaim): Promise<ExtraProfileSlot['state']> => {
    const lead = await input.repo.getLead(claim.leadId)
    if (!lead || lead.buyerUserId !== input.accountId) return 'unknown'
    if (lead.subscriptionId && active.has(lead.subscriptionId)) {
      mappedActive.add(lead.subscriptionId)
      return 'occupied'
    }
    if (lead.subscriptionId) {
      const result = await input.gateway.getSubscription(lead.subscriptionId)
      const source = sourceSchema.safeParse(result.body)
      if (result.status !== 200 || !source.success || source.data.id !== lead.subscriptionId)
        return 'unknown'
      if (!['CANCELED', 'EXPIRED'].includes(source.data.status)) return 'occupied'
      // A entrega já terminou e não há benefício desta fonte entre os acessos ativos.
      if (lead.paidAt && lead.membersGrantedAt) return 'free'
    }
    if (!lead.paymentId) return 'unknown'
    const result = await input.gateway.getPayment(lead.paymentId)
    const source = sourceSchema.safeParse(result.body)
    if (result.status !== 200 || !source.success || source.data.id !== lead.paymentId)
      return 'unknown'
    return ['FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED'].includes(source.data.status)
      ? 'free'
      : 'unknown'
  }
  const slots = await Promise.all(
    Array.from({ length: MAX_EXTRA_PROFILES_PER_ACCOUNT }, async (_, index) => {
      const slot = index + 1
      const claim = byKey.get(extraProfileClaimKey(slot)) ?? null
      return {
        slot,
        claim,
        state: claim ? await inspect(claim) : 'free',
      } satisfies ExtraProfileSlot
    }),
  )
  // Compras anteriores à numeração podem ter o claim pelo produto. Conservam sua fonte e
  // ocupam capacidade até um encerramento comprovado; a ausência do checkout não apaga a compra.
  for (const claim of claims) {
    if (slots.some((slot) => slot.claim?.productId === claim.productId)) continue
    const lead = await input.repo.getLead(claim.leadId)
    if (lead?.offerRef !== EXTRA_PROFILE_OFFER_SLUG) continue
    const state = await inspect(claim)
    if (state !== 'free') {
      const slot = slots.find((item) => item.state === 'free')
      if (slot) slot.state = state
    }
  }
  // Fontes manuais/legadas sem claim numerado continuam consumindo o teto, sem inventar sua
  // titularidade. Nunca deixam um checkout novo reutilizar capacidade ainda ativa.
  let unassigned = Math.max(0, input.active - mappedActive.size)
  for (const slot of slots) {
    if (unassigned === 0) break
    if (slot.state === 'free') {
      slot.state = 'occupied'
      unassigned--
    }
  }
  const known = input.known && slots.every((slot) => slot.state !== 'unknown')
  return {
    slots,
    known,
    nextSlot: known ? (slots.find((slot) => slot.state === 'free')?.slot ?? null) : null,
  }
}
