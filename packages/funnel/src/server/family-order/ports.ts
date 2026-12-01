import type { ActivityLibraryKind } from '@sistemazero/core/activity-library'
import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
  CreditApplicationReceipt,
  ProfileSelectionCommand,
  ProfileSelectionReceipt,
  ReserveCreditCommand,
} from '@sistemazero/core/commerce/family-order'
import type {
  FamilyPricingQuote,
  FamilyQuoteCoverage,
  PricingQuoteSnapshot,
  PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'

/** Dependência de outra etapa ou serviço: o pedido para sem simular autorização nem catálogo. */
export class OrderDependencyUnavailableError extends Error {
  constructor(
    readonly dependency: 'P1-02' | 'P1-10' | 'P1-16' | 'catalog' | 'payments' | 'members',
    message: string,
  ) {
    super(message)
  }
}
export class FamilyOrderConflictError extends Error {
  readonly code = 'FAMILY_ORDER_CONFLICT'
}
export class FamilyOrderValidationError extends Error {
  readonly code = 'FAMILY_ORDER_INVALID'
}
export class FamilyOrderNotFoundError extends Error {
  readonly code = 'FAMILY_ORDER_NOT_FOUND'
}

/**
 * P1-02 (D5/D2/D3): família durável de quem compra com `manage_billing`, autoridade
 * `manage_family` para escolher perfis e a cobertura medida para a reserva da cotação.
 */
export interface FamilyAuthority {
  buyerFamily(accountId: string): Promise<{ familyId: string }>
  canSelectProfiles(accountId: string, familyId: string): Promise<boolean>
  coverage(familyId: string): Promise<FamilyQuoteCoverage>
}
/** P1-10 (L1): id publicado de cada biblioteca; nunca inventado pelo checkout. */
export interface LibraryDirectory {
  publishedLibraryId(kind: ActivityLibraryKind): Promise<string | null>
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
  claim(
    quoteId: string,
    input: Readonly<{ checkoutContextId: string; orderId: string; coverage: FamilyQuoteCoverage }>,
  ): Promise<FamilyPricingQuote>
}
export type PayerData = Readonly<{
  name: string
  email: string
  document: string
  phone: string
  birth: string
  address: Readonly<Record<string, string>>
}>
export type ChargeResult =
  | Readonly<{ state: 'recorded'; paymentId: string; subscriptionId: string | null; paid: boolean }>
  | Readonly<{ state: 'rejected'; reason: string }>
  | Readonly<{ state: 'unknown' }>
export interface PaymentsPort {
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
    }>,
  ): Promise<ChargeResult>
}
export interface CreditsPort {
  reserve(command: ReserveCreditCommand): Promise<CreditApplicationReceipt>
  apply(applicationId: string): Promise<CreditApplicationReceipt>
  release(applicationId: string): Promise<CreditApplicationReceipt>
}
export interface MembersDelivery {
  fulfill(command: ComponentFulfillmentCommand): Promise<ComponentFulfillmentReceipt>
  selectProfiles(command: ProfileSelectionCommand): Promise<ProfileSelectionReceipt>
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
