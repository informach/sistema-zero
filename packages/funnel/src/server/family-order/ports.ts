import type { ActivityLibrarySlug } from '@sistemazero/core/activity-library'
import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
  EarlyExitAcceptanceRecord,
  FamilyExtraRefusalCode,
  FamilyLibraryOfferList,
  FamilyLibraryOfferLookupRequest,
  FamilyLibraryOfferLookupView,
  FamilyLibraryOfferPageQuery,
  LicenseEarlyEndCommand,
  LicenseEarlyEndReceipt,
  PartialRefundCommand,
  PartialRefundReceipt,
  ProfileSelectionCommand,
  ProfileSelectionReceipt,
  PurchaseRefundCommand,
  PurchaseRefundReceipt,
  RecurringAmountCommand,
  RecurringAmountReceipt,
  SubscriptionEndCommand,
  SubscriptionEndReceipt,
} from '@sistemazero/core/commerce/family-order'
import type {
  CourseCreditAuthorizationFact,
  CourseCreditReceipt,
  CourseCreditReserveCommand,
  CourseCreditSourceFact,
  CourseCreditTargetInput,
  FamilyPricingQuote,
  FamilyQuoteCoverage,
  FamilyQuoteLibraryScope,
  PricingQuoteSnapshot,
  PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import type {
  LiveGroupHoldCommand,
  LiveGroupHoldView,
  LiveGroupWithdrawalCommand,
  LiveGroupWithdrawalResult,
  LiveSeatHoldCommand,
  LiveSeatHoldView,
} from '@sistemazero/core/live'
import type { CurrentFamilyAccountAuthority } from './account-authority'

/** Dependência de outra etapa ou serviço: o pedido para sem simular autorização nem catálogo. */
export class OrderDependencyUnavailableError extends Error {
  constructor(
    readonly dependency: 'P1-02' | 'P1-10' | 'P1-16' | 'catalog' | 'payments' | 'members',
    message: string,
  ) {
    super(message)
  }
}
export class FamilyOrderInventoryUnavailableError extends Error {}

export class FamilyOrderConflictError extends Error {
  readonly code = 'FAMILY_ORDER_CONFLICT'
}
export class FamilyOrderValidationError extends Error {
  readonly code = 'FAMILY_ORDER_INVALID'
}
/**
 * O Catalog disse que a cotação venceu ao reservá-la (`FAMILY_QUOTE_EXPIRED`). Continua sendo um
 * conflito (409 `FAMILY_ORDER_CONFLICT` na assinatura); a criança extra o traduz para o motivo
 * dela.
 */
export class FamilyQuoteExpiredError extends FamilyOrderConflictError {
  constructor() {
    super('A cotação venceu. Peça uma nova cotação antes de pagar.')
  }
}
/**
 * Recusa da criança extra depois de assinar (Mesa da família, lote 6), com o motivo por extenso: a
 * resposta é 409 com `error.code` = `reason` (um de `FAMILY_EXTRA_REFUSAL_CODES` do Core).
 */
export const FAMILY_EXTRA_REFUSAL_MESSAGES: Readonly<Record<FamilyExtraRefusalCode, string>> = {
  FAMILY_EXTRA_BILLING_ONLY: 'Só quem paga a assinatura da família pode incluir uma criança extra.',
  FAMILY_EXTRA_LIMIT:
    'A família pode ter até 3 crianças extras, e esta inclusão passaria desse limite.',
  FAMILY_EXTRA_QUOTE_EXPIRED: 'A cotação venceu. Peça uma nova cotação antes de pagar.',
  FAMILY_EXTRA_BASE_OVERDUE:
    'A mensalidade da família tem um pagamento pendente. Depois que ele for confirmado, você pode incluir a criança extra.',
  FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE:
    'A próxima mensalidade sai em menos de 2 dias. Inclua a criança extra depois dela.',
  FAMILY_EXTRA_BASE_NOT_CURRENT:
    'A família não tem uma assinatura vigente para receber a criança extra.',
}
export class FamilyExtraRefusedError extends FamilyOrderConflictError {
  constructor(
    readonly reason: FamilyExtraRefusalCode,
    message: string,
  ) {
    super(message)
  }
}
export class FamilyOrderNotFoundError extends Error {
  readonly code = 'FAMILY_ORDER_NOT_FOUND'
}
/** O Members recusou a entrega de forma definitiva (409/422): repetir não muda o resultado. */
/** O Payments recusou a devolução parcial (cartão, saldo, outro estorno): a equipe decide. */
export class PartialRefundRefusedError extends Error {
  readonly code = 'PARTIAL_REFUND_REFUSED'
}
/** Devolução parcial de um pagamento do pedido (Payments, só o funil). Repetir a chave consulta. */
export interface PartialRefunds {
  request(command: PartialRefundCommand): Promise<PartialRefundReceipt>
}
/**
 * Valor das próximas cobranças da assinatura da base (Payments, só o funil). Repetir a chave
 * consulta. Só código canônico do Payments vira `conflict`, `unavailable` ou `not_found`; o resto
 * (rede, 5xx, resposta torta) lança `OrderDependencyUnavailableError` e a fila repete a chave.
 */
export type RecurringAmountResult =
  | Readonly<{ kind: 'receipt'; receipt: RecurringAmountReceipt }>
  | Readonly<{ kind: 'conflict'; message: string }>
  | Readonly<{ kind: 'unavailable'; message: string }>
  | Readonly<{ kind: 'not_found' }>
export interface RecurringAmounts {
  change(subscriptionId: string, command: RecurringAmountCommand): Promise<RecurringAmountResult>
}
export class DeliveryRefusedError extends Error {
  readonly code = 'DELIVERY_REFUSED'
}

/** Only a canonical Payments error proves refusal; an HTTP status by itself does not. */
export class CreditRefusedError extends Error {
  constructor(
    readonly reason: 'not_available' | 'conflict',
    message: string,
  ) {
    super(message)
  }
}

/**
 * P1-02 (D5/D2/D3): família durável de quem compra com `manage_billing`, autoridade
 * `manage_family` para escolher perfis e a cobertura medida para a reserva da cotação.
 */
export interface FamilyAuthority {
  buyerFamily(
    accountId: string,
    familyId?: string,
  ): Promise<{ familyId: string; assertCurrent(): void; remainingMs(): number }>
  /** Precisa conferir a autoridade **e** que todos os perfis escolhidos são desta família. */
  canSelectProfiles(
    accountId: string,
    familyId: string,
    profileIds: readonly string[],
  ): Promise<boolean>
  coverage(
    input: Readonly<{
      accountId: string
      familyId: string
      libraries: readonly ActivityLibrarySlug[]
    }>,
  ): Promise<FamilyQuoteCoverage>
  /**
   * Adultos atuais da família, só para quem cobra (`course_credit_scope` do Auth). `null` = a conta
   * não administra a cobrança desta família.
   */
  courseCreditAdults(accountId: string, familyId: string): Promise<readonly string[] | null>
}
/** P1-10 (L1): id da biblioteca publicada com esse slug; nunca inventado pelo checkout. */
export interface LibraryDirectory {
  publishedLibraryId(slug: ActivityLibrarySlug): Promise<string | null>
}
/**
 * Reserva da vaga da oficina oficial no Members (proposta Família, Etapa 4): a cotação reserva, a
 * mesma operação relê a reserva (idempotente), e a compra abandonada desfaz.
 */
export interface WorkshopHolds {
  hold(input: Readonly<LiveSeatHoldCommand>): Promise<LiveSeatHoldView>
  release(holdId: string, operationId: string): Promise<LiveSeatHoldView>
  /** A turma exclusiva: a turma inteira reservada para quem compra. */
  holdGroup(input: Readonly<LiveGroupHoldCommand>): Promise<LiveGroupHoldView>
  releaseGroup(cohortId: string, operationId: string): Promise<LiveGroupHoldView>
}
/**
 * A desistência da turma exclusiva no Members (CDC, art. 49): libera a turma inteira antes da
 * devolução. Repetir devolve o mesmo resultado; `refused` traz a frase (prazo, turma começada).
 */
export interface WorkshopGroupWithdrawals {
  withdraw(
    cohortId: string,
    command: Readonly<LiveGroupWithdrawalCommand>,
  ): Promise<LiveGroupWithdrawalResult>
}
/** P1-16 (W1): ingresso de oficina já precificado, com a linha da cotação e o componente V2. */
export interface WorkshopQuotes {
  priced(
    input: Readonly<{ accountId: string; workshopRef: string }>,
  ): Promise<
    Readonly<{ component: PurchasedOfferComponent; line: PricingQuoteSnapshot['lines'][number] }>
  >
}
export interface CatalogQuotes {
  scope(quoteId: string, checkoutContextId: string): Promise<FamilyQuoteLibraryScope>
  claim(
    quoteId: string,
    input: Readonly<{ checkoutContextId: string; orderId: string; coverage: FamilyQuoteCoverage }>,
  ): Promise<FamilyPricingQuote>
}
/** A assinatura pela conta ainda fechada (venda desligada, oferta não publicada ou fora do ar). */
export const FAMILY_PACKAGE_UNAVAILABLE = 'A assinatura da família ainda não está disponível.'

/**
 * O pacote da família no Catalog (proposta Família): o id de cada oferta pelo código do pacote
 * (`FAMILY_PACKAGE_OFFER_CODES` do core, nunca vindo do navegador) e a cotação nova. Oferta ainda
 * não publicada ou fora do ar = `FamilyOrderConflictError`; Catalog fora = indisponível.
 */
export interface FamilyPackageCatalog {
  /** O id da oferta ATIVA com esse código (um de `FAMILY_PACKAGE_OFFER_CODES`). */
  offerId(code: string): Promise<string>
  quote(
    input: Readonly<{
      quoteId: string
      checkoutContextId: string
      items: readonly Readonly<{ offerId: string; quantity: number }>[]
      coverage: FamilyQuoteCoverage
    }>,
  ): Promise<FamilyPricingQuote>
  /**
   * A vitrine das bibliotecas avulsas (ofertas `family_v2` ativas de cada biblioteca selecionada,
   * com mensal e 12 meses). Lista vazia é resposta de verdade; Catalog fora = indisponível.
   */
  libraryOffers(query: FamilyLibraryOfferPageQuery): Promise<FamilyLibraryOfferList>
  libraryOffer(input: FamilyLibraryOfferLookupRequest): Promise<FamilyLibraryOfferLookupView>
}
/**
 * O Pix de uma cobrança única do pedido, lido do Payments para a família pagar pela conta
 * (`null` = o Payments não tem Pix aberto para ela: pago, encerrado ou ainda sem QR).
 */
export interface PixCharges {
  pix(paymentId: string): Promise<Readonly<{
    copiaECola: string
    qrCodeBase64: string | null
    expiresAt: string | null
  }> | null>
}
/** Pagador como o Payments exige (endereço completo: é obrigatório na assinatura de cartão). */
export type PayerData = Readonly<{
  name: string
  email: string
  document: string
  phone: string
  birth: string
  address: Readonly<{
    street: string
    number: string
    neighborhood: string
    zipcode: string
    city: string
    state: string
    complement?: string
  }>
}>
/**
 * Resposta da criação de uma cobrança.
 * - `recorded`: existe no Payments. `open` = em andamento ou paga (o webhook confirma);
 *   `refused` = 1ª cobrança da assinatura recusada, que a operadora ainda pode recuperar;
 *   `closed` = encerrada de vez. A assinatura pode vir sem o pagamento do 1º ciclo.
 * - `rejected`: o Payments prova que nada foi criado.
 * - `unknown`: resposta perdida ou incerta. Nunca é tratada como "não cobrada".
 */
export type ChargeResult =
  | Readonly<{
      state: 'recorded'
      paymentId: string | null
      subscriptionId: string | null
      outcome: 'open' | 'refused' | 'closed'
    }>
  | Readonly<{ state: 'rejected'; reason: string }>
  | Readonly<{ state: 'unknown' }>
/** A cobrança do pedido a que um pagamento pertence, pela `metadata` gravada no Payments. */
export type PaymentOrigin = Readonly<{
  orderId: string
  chargeId: string
  amountCents: number
  subscriptionId: string | null
}>
/** Fato positivo do agregado atual; a data vem do Payments, nunca do relógio da consulta. */
export type PaidOneTimePayment = PaymentOrigin & Readonly<{ paymentId: string; paidAt: Date }>
export interface PaymentsPort {
  /** Ausência ou pagamento ainda não pago não provam que a criação nunca aconteceu. */
  lookupPaidOneTime(idempotencyKey: string): Promise<PaidOneTimePayment | null>
  createOneTime(
    input: Readonly<{
      idempotencyKey: string
      amountCents: number
      description: string
      payer: PayerData
      method:
        | Readonly<{ kind: 'pix' }>
        | Readonly<{ kind: 'card'; token: string; brand: string; last4: string }>
      metadata: Readonly<Record<string, string>>
    }>,
  ): Promise<ChargeResult>
  createSubscription(
    input: Readonly<{
      idempotencyKey: string
      amountCents: number
      intervalMonths: number
      description: string
      payer: PayerData
      card: Readonly<{ token: string; brand: string; last4: string }>
      metadata: Readonly<Record<string, string>>
      /**
       * Mensal com o crédito do curso: a primeira cobrança reduzida e a reserva que a financia
       * (já iniciada com esta cobrança). `amountCents` continua o preço de cada ciclo.
       */
      courseCredit: Readonly<{ firstChargeCents: number; courseCreditId: string }> | null
    }>,
  ): Promise<ChargeResult>
  /** Pagamento que o pedido não conhece: `null` = não é de um pedido familiar. */
  origin(paymentId: string): Promise<PaymentOrigin | null>
}
/**
 * Crédito do curso avulso (proposta Família), reservado no próprio pagamento do curso pelo Payments
 * (`/payments/course-credits*`). `start` registra as cobranças do pedido antes de criá-las; com
 * cobrança, aplicar exige todas pagas, e devolver depois de iniciar exige a prova de que nenhuma foi.
 */
export interface CreditsPort {
  reserve(command: CourseCreditReserveCommand): Promise<CourseCreditReceipt>
  start(claimId: string, targets: readonly CourseCreditTargetInput[]): Promise<CourseCreditReceipt>
  apply(claimId: string, zeroCharge: boolean): Promise<CourseCreditReceipt>
  release(claimId: string): Promise<CourseCreditReceipt>
}
/** Curso avulso comprado por um adulto da família, como o Members o conhece. */
export type CourseCreditPurchase = Readonly<{
  paymentId: string
  accountId: string
  name: string
  accessEndsAt: string | null
}>
/** Fatos de quem é dono de cada um: Members (curso e prazo) e Payments (dinheiro e reserva). */
export interface CourseCreditFacts {
  purchases(accountIds: readonly string[]): Promise<readonly CourseCreditPurchase[]>
  sources(
    accountIds: readonly string[],
    paymentIds: readonly string[],
  ): Promise<readonly CourseCreditSourceFact[]>
}
/** Autorização do titular de um curso para o outro adulto (proposta Família). */
export type CourseCreditAuthorization = CourseCreditAuthorizationFact &
  Readonly<{ id: string; grantedAt: string }>
export interface CourseCreditAuthorizations {
  /** A porta JWT da conta sempre fornece a capacidade nominal; chamadas internas antigas não a fabricam. */
  /** As vivas desta família para estes pagamentos. */
  live(
    familyId: string,
    paymentIds: readonly string[],
  ): Promise<readonly CourseCreditAuthorization[]>
  /** As vivas dadas por este titular (até 50, as mais novas primeiro). */
  ofOwner(
    ownerAccountId: string,
    authority?: CurrentFamilyAccountAuthority,
  ): Promise<readonly CourseCreditAuthorization[]>
  /**
   * Dá (ou troca o adulto de) a autorização viva da família para o curso. Repetir com o mesmo
   * adulto devolve a mesma (`created: false`). Viva de outro titular → `FamilyOrderConflictError`.
   */
  grant(
    input: CourseCreditAuthorizationFact & Readonly<{ now: Date }>,
    authority?: CurrentFamilyAccountAuthority,
  ): Promise<Readonly<{ authorization: CourseCreditAuthorization; created: boolean }>>
  /** Revoga a viva do titular; `false` quando não havia. */
  revoke(
    input: Readonly<{
      familyId: string
      sourcePaymentId: string
      ownerAccountId: string
      now: Date
    }>,
    authority?: CurrentFamilyAccountAuthority,
  ): Promise<boolean>
}
export interface MembersDelivery {
  fulfill(command: ComponentFulfillmentCommand): Promise<ComponentFulfillmentReceipt>
  /** Assinatura da base encerrada a pedido: o acesso volta a terminar no fim pago. */
  endSubscription(command: SubscriptionEndCommand): Promise<SubscriptionEndReceipt>
  /** Estorno total (decisão 5): revoga só o que a entrega financiada pelo pagamento concedeu. */
  refundPurchase(command: PurchaseRefundCommand): Promise<PurchaseRefundReceipt>
  /** Saída antecipada do anual: a base leva as extras vinculadas; a extra sozinha, só ela. */
  endLicenseEarly(
    command: LicenseEarlyEndCommand,
    acceptance: EarlyExitAcceptanceRecord,
  ): Promise<LicenseEarlyEndReceipt>
  selectProfiles(
    command: ProfileSelectionCommand,
    accountId: string,
  ): Promise<ProfileSelectionReceipt>
}

/** Portas das etapas que ainda não existem: respondem indisponível, sem fabricar nada. */
export const pendingFamilyAuthority: FamilyAuthority = {
  async buyerFamily() {
    throw new OrderDependencyUnavailableError(
      'P1-02',
      'A família durável de quem compra ainda não é atestada pelo Auth (P1-02).',
    )
  },
  async canSelectProfiles() {
    throw new OrderDependencyUnavailableError(
      'P1-02',
      'A autoridade para escolher os perfis da família ainda é da P1-02.',
    )
  },
  async coverage() {
    throw new OrderDependencyUnavailableError(
      'P1-02',
      'Os perfis admitidos da família ainda não são lidos do Auth (P1-02).',
    )
  },
  async courseCreditAdults() {
    throw new OrderDependencyUnavailableError(
      'P1-02',
      'Os adultos da família ainda não são lidos do Auth (P1-02).',
    )
  },
}
export const pendingLibraryDirectory: LibraryDirectory = {
  async publishedLibraryId() {
    return null
  },
}
export const pendingWorkshopQuotes: WorkshopQuotes = {
  async priced() {
    throw new OrderDependencyUnavailableError(
      'P1-16',
      'Ingresso de oficina oficial ainda não é vendido (P1-16).',
    )
  },
}
