import { type PaymentKind, paymentKindOf } from '../../domain/payment/payment-kind'
import type {
  FamilyPaymentsFilter,
  MyPaymentsFilter,
  PaymentMyReadRepository,
} from '../../domain/ports/payment-my-read.port'
import type { Paginated } from '../mappers/paginated'
import { type PaymentView, toPaymentView } from '../mappers/payment-view'

/**
 * Um pagamento do OUTRO adulto no histórico da família: o mínimo para a lista (o que foi, quanto,
 * quando, quem pagou). Nada de Pix, boleto (o PDF traz o CPF), cartão, descrição, consumidor nem
 * metadata além da oferta.
 */
export interface FamilyPaymentSummaryView {
  id: string
  status: PaymentView['status']
  method: PaymentView['method']
  amountInCents: string
  createdAt: string
  paidAt: string | null
  kind: PaymentKind
  payerFirstName: string | null
  offerId: string | null
  isMine: false
}
/** Um pagamento de quem vê: a visão de sempre de "minhas compras", com o tipo e o nome. */
export type FamilyOwnPaymentView = PaymentView & {
  kind: PaymentKind
  payerFirstName: string | null
  isMine: true
}
export type FamilyPaymentListItem = FamilyOwnPaymentView | FamilyPaymentSummaryView

/**
 * "Minhas compras" (self-service do comprador, app community): listagem paginada
 * escopada pelo e-mail das claims. Usa a `PaymentView` PÚBLICA (sem customer/
 * provider/failureReason — diferente da AdminPaymentView do painel). Cada item leva o `kind`
 * (`paymentKindOf`) e a lista aceita o filtro por tipo (Mesa da família, lote 6).
 */
export class ListMyPaymentsService {
  constructor(private readonly payments: PaymentMyReadRepository) {}

  async execute(filter: MyPaymentsFilter): Promise<Paginated<PaymentView>> {
    const page = await this.payments.listByEmail(filter)
    return {
      items: page.items.map((payment) => ({
        ...toPaymentView(payment),
        kind: paymentKindOf(payment),
      })),
      total: page.total,
      limit: filter.limit,
      offset: filter.offset,
    }
  }

  /**
   * O histórico da família: as compras de quem vê (o e-mail da sessão) com a visão de sempre, e
   * as do outro adulto (só as da família, filtradas no SQL) na visão mínima.
   */
  async executeForFamily(
    filter: FamilyPaymentsFilter & {
      ownFirstName: string | null
      payerFirstNameOf(email: string | null): string | null
    },
  ): Promise<Paginated<FamilyPaymentListItem>> {
    if (!this.payments.listForFamily) throw new Error('executeForFamily exige listForFamily')
    const own = filter.ownEmail.trim().toLowerCase()
    const page = await this.payments.listForFamily(filter)
    return {
      items: page.items.map((payment): FamilyPaymentListItem => {
        const kind = paymentKindOf(payment)
        const email = payment.customer?.email?.trim().toLowerCase() ?? ''
        if (own && email === own)
          return {
            ...toPaymentView(payment),
            kind,
            payerFirstName: filter.ownFirstName,
            isMine: true,
          }
        const offerId = payment.metadata.offerId
        return {
          id: payment.id,
          status: payment.status,
          method: payment.method.type,
          amountInCents: payment.amount.amountInCents.toString(),
          createdAt: payment.createdAt.toISOString(),
          paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
          kind,
          payerFirstName: filter.payerFirstNameOf(email || null),
          offerId: typeof offerId === 'string' && offerId ? offerId : null,
          isMine: false,
        }
      }),
      total: page.total,
      limit: filter.limit,
      offset: filter.offset,
    }
  }
}
