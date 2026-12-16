import { FAMILY_CASH_ALLOCATION_KEY } from '@sistemazero/core/commerce/family-refund-attribution'
import { FAMILY_BONUS_BASIS_KEYS } from '@sistemazero/core/referrals'

/**
 * O tipo de um pagamento no histórico da família (Mesa da família, lote 6, filtro `kind` de
 * `GET /payments/my`). Função pura; o SQL de `payment-my-read.repository.ts`
 * (`paymentKindSql`) repete as MESMAS regras, na mesma ordem, e o teste de banco confere os dois:
 *
 * 1. Tem `subscription_id` (ciclo de uma assinatura) → `subscription`.
 * 2. Pedido familiar com a alocação de caixa (`familyCashAllocationV1`, JSON canônico gravado
 *    pelo funil, sem espaços): com o componente `base` → `subscription` (o pacote da família pago
 *    de uma vez); sem base e com `other` → `library` (a biblioteca e os outros itens avulsos do
 *    pedido; a alocação não distingue a biblioteca de outro item avulso); só `extra` →
 *    `subscription` (a criança extra do pacote).
 * 3. Pedido familiar sem a alocação (`familyOrderId`): com a base do bônus
 *    (`familiaBaseOfertaId`) → `subscription`; senão `one_time`.
 * 4. Fora do pedido familiar, com `offerId` (a compra de uma oferta do funil, o curso) → `course`.
 * 5. O resto → `one_time`.
 */
export const PAYMENT_KINDS = ['subscription', 'course', 'library', 'one_time'] as const
export type PaymentKind = (typeof PAYMENT_KINDS)[number]

const BASE_ROLE = '"role":"base"'
const OTHER_ROLE = '"role":"other"'

export function paymentKindOf(row: {
  subscriptionId: string | null | undefined
  metadata: Readonly<Record<string, unknown>>
}): PaymentKind {
  if (row.subscriptionId) return 'subscription'
  const metadata = row.metadata
  const allocation = metadata[FAMILY_CASH_ALLOCATION_KEY]
  if (typeof allocation === 'string') {
    if (allocation.includes(BASE_ROLE)) return 'subscription'
    if (allocation.includes(OTHER_ROLE)) return 'library'
    return 'subscription'
  }
  if (typeof metadata.familyOrderId === 'string')
    return typeof metadata[FAMILY_BONUS_BASIS_KEYS.offerId] === 'string'
      ? 'subscription'
      : 'one_time'
  if (typeof metadata.offerId === 'string' && metadata.offerId !== '') return 'course'
  return 'one_time'
}

/** Pedaços do SQL que repetem `paymentKindOf` (chaves fixas, nunca vindas do pedido). */
export const PAYMENT_KIND_SQL_KEYS = {
  allocation: FAMILY_CASH_ALLOCATION_KEY,
  familyBase: FAMILY_BONUS_BASIS_KEYS.offerId,
  baseRole: BASE_ROLE,
  otherRole: OTHER_ROLE,
} as const
