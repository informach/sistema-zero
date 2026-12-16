import {
  FAMILY_CASH_ALLOCATION_KEY,
  familyCashAllocationCanonical,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { FAMILY_BONUS_BASIS_KEYS } from '@sistemazero/core/referrals'
import type { PaymentKind } from '../../src/domain/payment/payment-kind'

// Mesa da família, lote 6: o tipo de cada pagamento no histórico (filtro `kind`). A tabela confere
// a função (`tests/unit/payment-kind.test.ts`) e o SQL (`tests/db/family-billing.test.ts`).
const ORDER = '30000000-0000-4000-8000-000000000001'
const FAMILY = '30000000-0000-4000-8000-000000000002'
const OFFER = '30000000-0000-4000-8000-000000000003'
const CHARGE = '30000000-0000-4000-8000-000000000004'
/** Valor de cada pagamento da tabela (a alocação soma exatamente isto, como o banco exige). */
export const PAYMENT_KIND_TABLE_AMOUNT_CENTS = 9_700
/** O pedido familiar com a alocação de caixa como o funil grava (JSON canônico do core). */
const allocated = (...roles: Array<'base' | 'extra' | 'other'>) => ({
  familyId: FAMILY,
  familyOrderId: ORDER,
  chargeId: CHARGE,
  [FAMILY_CASH_ALLOCATION_KEY]: familyCashAllocationCanonical({
    version: 1,
    familyId: FAMILY,
    orderId: ORDER,
    chargeId: CHARGE,
    chargeKind: 'one_time',
    components: roles.map((role, index) => ({
      componentId: `30000000-0000-4000-8000-00000000001${index}`,
      offerId: OFFER,
      role,
      cashCents: index === 0 ? PAYMENT_KIND_TABLE_AMOUNT_CENTS - 100 * (roles.length - 1) : 100,
    })),
  }),
})

export const PAYMENT_KIND_TABLE: ReadonlyArray<{
  name: string
  subscriptionId: string | null
  metadata: Record<string, unknown>
  kind: PaymentKind
  /** `false`: o banco recusa a linha (o gatilho da alocação); só a função é conferida. */
  persistable?: false
}> = [
  {
    name: 'ciclo de assinatura',
    subscriptionId: '30000000-0000-4000-8000-000000000009',
    metadata: { offerId: OFFER },
    kind: 'subscription',
  },
  {
    name: 'pedido familiar com a base na alocação',
    subscriptionId: null,
    metadata: allocated('base', 'other'),
    kind: 'subscription',
  },
  {
    name: 'pedido familiar só com a biblioteca (outros itens)',
    subscriptionId: null,
    metadata: allocated('other'),
    kind: 'library',
  },
  {
    name: 'pedido familiar só com a criança extra',
    subscriptionId: null,
    metadata: allocated('extra'),
    kind: 'subscription',
  },
  {
    name: 'pedido familiar sem alocação, com a base do bônus',
    subscriptionId: null,
    metadata: { familyOrderId: ORDER, [FAMILY_BONUS_BASIS_KEYS.offerId]: OFFER, offerId: OFFER },
    kind: 'subscription',
  },
  {
    name: 'pedido familiar sem alocação e sem base',
    subscriptionId: null,
    metadata: { familyOrderId: ORDER, offerId: OFFER },
    kind: 'one_time',
  },
  {
    name: 'curso avulso pela oferta',
    subscriptionId: null,
    metadata: { offerId: OFFER },
    kind: 'course',
  },
  { name: 'oferta vazia', subscriptionId: null, metadata: { offerId: '' }, kind: 'one_time' },
  { name: 'sem metadata', subscriptionId: null, metadata: {}, kind: 'one_time' },
  {
    name: 'alocação que não é texto não conta',
    subscriptionId: null,
    metadata: { [FAMILY_CASH_ALLOCATION_KEY]: { role: 'other' }, offerId: OFFER },
    kind: 'course',
    persistable: false,
  },
]
