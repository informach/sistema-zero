import type { PaymentAggregate } from '../payment/payment.aggregate'
import type { PaymentKind } from '../payment/payment-kind'

/**
 * Port (driven) de LEITURA self-service do COMPRADOR ("minhas compras", app
 * community). Separado do `PaymentRepository` (escrita) e do admin-read
 * (cross-consumer): aqui TODA consulta é escopada pelo e-mail do comprador
 * (`customer->>'email'`) — nunca devolve compra de outro e-mail (anti-IDOR).
 */

export interface MyPaymentsFilter {
  /** E-mail do comprador (das claims do JWT, injetado pelo gateway). */
  email: string
  limit: number
  offset: number
  /** Só um tipo (`paymentKindOf`; Mesa da família, lote 6). Ausente = todos. */
  kind?: PaymentKind
}

/**
 * O histórico da família (Mesa da família, lote 6): as compras de quem vê (`ownEmail`, o da
 * sessão) e as dos outros adultos atuais (`otherEmails`, do Auth) SÓ quando são da família
 * (`familyId` do Auth): `metadata.familyId`, ou pedido/assinatura do pacote desta família.
 */
export interface FamilyPaymentsFilter {
  ownEmail: string
  otherEmails: readonly string[]
  familyId: string
  limit: number
  offset: number
  kind?: PaymentKind
}

export interface PaymentMyReadRepository {
  listByEmail(filter: MyPaymentsFilter): Promise<{ items: PaymentAggregate[]; total: number }>
  /** O histórico da família (ver `FamilyPaymentsFilter`), mais novos primeiro. */
  listForFamily?(
    filter: FamilyPaymentsFilter,
  ): Promise<{ items: PaymentAggregate[]; total: number }>
  /** Detalhe escopado: `null` se o id não existe OU pertence a outro e-mail. */
  findByEmailAndId(email: string, id: string): Promise<PaymentAggregate | null>
}
