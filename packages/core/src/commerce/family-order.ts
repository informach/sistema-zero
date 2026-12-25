import { z } from 'zod'
import { ActivityLibrarySlugSchema } from '../activity-library/materials'
import { CentsSchema, InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import {
  CommercialTermsSchema,
  FAMILY_COURSE_CREDIT_REFUSALS,
  FAMILY_EXTRA_PROFILES_MAX,
  type FamilyOfferBenefits,
  type PricingQuoteSnapshot,
  PricingQuoteSnapshotSchema,
  type PurchasedOfferComponent,
  PurchasedOfferComponentSchema,
} from '../family-commerce'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '../identity'
import { addSaoPauloCalendarMonths } from '../time'
import { FamilyRefundScopeSchema } from './family-refund-attribution'

/**
 * Pedido familiar com componentes independentes (P1-05). Cada componente leva a própria oferta,
 * revisão, termos, aceite, aquisição, vigência e financiamento; o pedido nunca empresta a validade
 * de um componente a outro. O snapshot V2 (`family-commerce/purchased-offer.ts`) é o registro
 * congelado; estes contratos cobrem financiamento, operações de entrega e eventos.
 */

const id = IdentityUuidSchema
const positiveCents = CentsSchema.refine((value) => value > 0, 'Valor deve ser positivo.')

/**
 * Origem gravada pelo funil no `metadata` da assinatura que leva a base do pedido familiar
 * (`billingAudienceSource`, com `familyOrderId`). O Payments abre a regularização com a carência
 * da família por ela (proposta Família); qualquer outro valor segue a regra das assinaturas
 * antigas.
 */
export const FAMILY_ORDER_BILLING_SOURCE = 'family-order-v1'

export const FAMILY_ORDER_STATES = [
  'awaiting_payment',
  'paid_pending_fulfillment',
  'fulfilled',
  'needs_review',
  'expired',
  'canceled',
] as const
export type FamilyOrderState = (typeof FAMILY_ORDER_STATES)[number]
/** Estados de uma cobrança do pedido (`order_charges.state` do funil). */
export const FAMILY_ORDER_CHARGE_STATES = ['pending', 'dispatched', 'paid', 'failed'] as const
export type FamilyOrderChargeState = (typeof FAMILY_ORDER_CHARGE_STATES)[number]

/**
 * Estados da operação de entrega. `completed` corresponde a `succeeded` da proposta;
 * `awaiting_dependency` = o componente está pago, mas a entrega depende de outra etapa (ex.: P1-16).
 */
export const FULFILLMENT_OPERATION_STATES = [
  'pending',
  'running',
  'completed',
  'awaiting_dependency',
  'needs_review',
] as const
export type FulfillmentOperationState = (typeof FULFILLMENT_OPERATION_STATES)[number]

/** Etapas das quais uma entrega pode depender sem simular autorização nem catálogo. */
export const FULFILLMENT_DEPENDENCIES = ['P1-02', 'P1-10', 'P1-16'] as const
export type FulfillmentDependency = (typeof FULFILLMENT_DEPENDENCIES)[number]

export const FundingSourceSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('payment'), paymentId: id }),
  z.strictObject({ kind: z.literal('credit'), creditApplicationId: id }),
])
export type FundingSource = z.infer<typeof FundingSourceSchema>

/** Quanto de cada componente cada fonte financia; confirmação vem do Payments, nunca do quote. */
export const FundingAllocationSchema = z
  .strictObject({
    id,
    orderId: id,
    componentId: id,
    source: FundingSourceSchema,
    amountCents: positiveCents,
    state: z.enum(['pending', 'confirmed', 'failed']),
    confirmedAt: InstantSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    if ((value.state === 'confirmed') !== (value.confirmedAt !== null))
      ctx.addIssue({ code: 'custom', path: ['confirmedAt'], message: 'Confirmação inconsistente.' })
  })
  .readonly()
export type FundingAllocation = z.infer<typeof FundingAllocationSchema>

export const CREDIT_APPLICATION_STATES = ['reserved', 'applied', 'released', 'reversed'] as const
export const CreditApplicationSchema = z
  .strictObject({
    id,
    accountId: id,
    orderId: id,
    amountCents: positiveCents,
    state: z.enum(CREDIT_APPLICATION_STATES),
    operationId: id,
    createdAt: InstantSchema,
    updatedAt: InstantSchema,
  })
  .readonly()
export type CreditApplication = z.infer<typeof CreditApplicationSchema>

export const ReserveCreditCommandSchema = z.strictObject({
  operationId: id,
  accountId: id,
  orderId: id,
  amountCents: positiveCents,
})
export type ReserveCreditCommand = z.infer<typeof ReserveCreditCommandSchema>
export const CreditApplicationReceiptSchema = z
  .strictObject({ application: CreditApplicationSchema, availableCents: CentsSchema })
  .readonly()
export type CreditApplicationReceipt = z.infer<typeof CreditApplicationReceiptSchema>

/** Funnel → Members/Fiscal: o componente está 100% financiado (sem `payment.paid` fictício). */
export const OrderComponentFundingConfirmedV1Schema = z
  .strictObject({
    type: z.literal('order.component_funding.confirmed.v1'),
    orderId: id,
    componentId: id,
    fundingAllocationIds: z.array(id).min(1).max(100).readonly(),
    saleTotalCents: CentsSchema,
    appliedCreditCents: CentsSchema,
    newMoneyCents: CentsSchema,
    confirmedAt: InstantSchema,
  })
  .refine(
    (event) =>
      BigInt(event.appliedCreditCents) + BigInt(event.newMoneyCents) ===
      BigInt(event.saleTotalCents),
    'Financiamento divergente do componente.',
  )
  .readonly()
export type OrderComponentFundingConfirmedV1 = z.infer<
  typeof OrderComponentFundingConfirmedV1Schema
>

/** Quem recebe a licença: a família durável (P1-02) ou um perfil. Nunca vem do navegador. */
export const FulfillmentBeneficiarySchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('family'), familyId: id }),
  z.strictObject({ kind: z.literal('profile'), profileId: id }),
])
export type FulfillmentBeneficiary = z.infer<typeof FulfillmentBeneficiarySchema>

export const LicensePeriodSchema = z
  .strictObject({ startsAt: InstantSchema, endsAt: InstantSchema.nullable() })
  .refine(
    (period) => period.endsAt === null || Date.parse(period.endsAt) > Date.parse(period.startsAt),
    'Período inválido.',
  )
  .readonly()
export type LicensePeriod = z.infer<typeof LicensePeriodSchema>

/**
 * Funnel → Members: entregar um componente financiado. A chave (`operationId`) é estável por
 * pedido, componente e geração; repetir devolve o mesmo recibo e nunca cria segunda licença.
 */
export const ComponentFulfillmentCommandSchema = z
  .strictObject({
    operationId: id,
    orderId: id,
    componentId: id,
    generation: z.number().int().min(1).max(10_000),
    snapshotSha256: Sha256Schema,
    component: PurchasedOfferComponentSchema,
    /** Componente principal do mesmo pedido, quando este é perfil extra. */
    parentComponent: PurchasedOfferComponentSchema.nullable(),
    beneficiary: FulfillmentBeneficiarySchema,
    fundedAt: InstantSchema,
    period: LicensePeriodSchema,
  })
  .superRefine((command, ctx) => {
    if (command.componentId !== command.component.id)
      ctx.addIssue({
        code: 'custom',
        path: ['componentId'],
        message: 'Componente divergente da compra.',
      })
    if (command.component.duration.kind !== 'workshop_occurrences') {
      try {
        const period = command.period,
          expected = componentPeriod(
            command.component,
            command.fundedAt,
            period.endsAt === null ? null : { startsAt: period.startsAt, endsAt: period.endsAt },
          )
        if (
          !expected ||
          period.endsAt === null ||
          expected.endsAt === null ||
          Date.parse(period.startsAt) !== Date.parse(expected.startsAt) ||
          Date.parse(period.endsAt) !== Date.parse(expected.endsAt)
        )
          ctx.addIssue({
            code: 'custom',
            path: ['period'],
            message: 'Vigência divergente da aquisição contratada.',
          })
      } catch {
        ctx.addIssue({
          code: 'custom',
          path: ['period'],
          message: 'Calendário da aquisição inválido.',
        })
      }
    }
    const delivery = command.component.delivery
    const needsParent =
      delivery.kind === 'family_profile_extension' && delivery.parent.kind === 'purchase_component'
    if (needsParent !== (command.parentComponent !== null))
      ctx.addIssue({ code: 'custom', path: ['parentComponent'], message: 'Plano principal.' })
    if (
      needsParent &&
      delivery.kind === 'family_profile_extension' &&
      delivery.parent.kind === 'purchase_component' &&
      command.parentComponent?.id !== delivery.parent.componentId
    )
      ctx.addIssue({ code: 'custom', path: ['parentComponent'], message: 'Plano principal.' })
  })
  .readonly()
export type ComponentFulfillmentCommand = z.infer<typeof ComponentFulfillmentCommandSchema>

export const ComponentFulfillmentReceiptSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('completed'),
    operationId: id,
    source: z.strictObject({ kind: z.literal('purchase'), id, version: VersionSchema }),
    grantIds: z.array(id).max(1_000),
    allocationIds: z.array(id).max(1_000),
  }),
  z.strictObject({
    status: z.literal('awaiting_dependency'),
    operationId: id,
    dependency: z.enum(FULFILLMENT_DEPENDENCIES),
    reason: z.string().min(1).max(300),
  }),
  z.strictObject({
    status: z.literal('needs_review'),
    operationId: id,
    reason: z.string().min(1).max(300),
  }),
])
export type ComponentFulfillmentReceipt = z.infer<typeof ComponentFulfillmentReceiptSchema>

/** Escolha posterior dos perfis cobertos por um componente já pago: sem nova cobrança. */
export const ProfileSelectionCommandSchema = z
  .strictObject({
    operationId: id,
    orderId: id,
    componentId: id,
    beneficiary: FulfillmentBeneficiarySchema,
    profileIds: z
      .array(id)
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, 'Perfil repetido.'),
  })
  .readonly()
export type ProfileSelectionCommand = z.infer<typeof ProfileSelectionCommandSchema>
/** Autorização de transporte não participa do hash/recibo imutável da seleção. */
export const AuthorizedProfileSelectionSchema = z
  .strictObject({
    accountId: id,
    command: ProfileSelectionCommandSchema,
  })
  .readonly()
export type AuthorizedProfileSelection = z.infer<typeof AuthorizedProfileSelectionSchema>
export const ProfileSelectionReceiptSchema = z
  .strictObject({
    operationId: id,
    allocationIds: z.array(id).max(100),
    capacity: z.number().int().positive(),
    allocated: z.number().int().nonnegative(),
  })
  .readonly()
export type ProfileSelectionReceipt = z.infer<typeof ProfileSelectionReceiptSchema>

/**
 * Origens de encerramento da assinatura que vêm do pedido de uma pessoa (a família, a equipe, o
 * consumidor ou a troca de plano). Proposta Família: "Cancelar o mensal: acesso até o fim do
 * período pago", sem a carência. O encerramento por falta de pagamento (`NONPAYMENT`) e o sinal
 * externo da operadora não estão aqui: a carência existe justamente para a cobrança recusada.
 */
export const SUBSCRIPTION_END_BY_REQUEST_ORIGINS = [
  'CUSTOMER',
  'ADMIN',
  'CONSUMER',
  'PLAN_CHANGE',
] as const
export function subscriptionEndedByRequest(origin: unknown): boolean {
  return (SUBSCRIPTION_END_BY_REQUEST_ORIGINS as readonly unknown[]).includes(origin)
}

/**
 * Assinatura da base encerrada a pedido: o Members tira a carência da fonte do componente e das
 * crianças extras ligadas a ela (o acesso volta a terminar no fim pago de cada uma). Idempotente
 * pela operação.
 */
export const SUBSCRIPTION_END_MAX_SOURCES = 100
export const SubscriptionEndCommandSchema = z
  .strictObject({ operationId: id, orderId: id, componentId: id })
  .readonly()
export type SubscriptionEndCommand = z.infer<typeof SubscriptionEndCommandSchema>
export const SubscriptionEndReceiptSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('completed'),
    operationId: id,
    /** Fontes cujo acesso foi encurtado; vazio quando já terminavam no fim pago. */
    sources: z
      .array(z.strictObject({ kind: z.literal('purchase'), id, version: VersionSchema }))
      .max(SUBSCRIPTION_END_MAX_SOURCES),
  }),
  z.strictObject({ status: z.literal('not_delivered'), operationId: id }),
])
export type SubscriptionEndReceipt = z.infer<typeof SubscriptionEndReceiptSchema>

/**
 * Saída antecipada de um componente de prazo fixo (proposta Família, "Perfis extras e devolução por
 * componente"): a equipe encerra o plano de 12 meses, ou só uma criança extra anual, antes do fim.
 * O Members encerra a fonte do componente na data da saída e, quando ele é a base, também as fontes
 * das crianças extras ligadas a ela ("Na saída antecipada do anual, encerrar os componentes
 * vinculados"); extra sozinha nunca arrasta a base. O recibo traz o período comprado de cada fonte
 * (antes do encerramento), para a memória de cálculo usar as datas reais. Idempotente pela operação.
 */
export const LICENSE_EARLY_END_MAX_SOURCES = 100
export const LicenseEarlyEndCommandSchema = z
  .strictObject({ operationId: id, orderId: id, componentId: id, endsAt: InstantSchema })
  .readonly()
export type LicenseEarlyEndCommand = z.infer<typeof LicenseEarlyEndCommandSchema>
export const LicenseEarlyEndSourceSchema = z
  .strictObject({
    id,
    version: VersionSchema,
    /** `base`: a base familiar; `extra`: criança extra ligada a ela. */
    role: z.enum(['base', 'extra']),
    purchasedStart: InstantSchema,
    purchasedEnd: InstantSchema,
  })
  .refine(
    (source) => Date.parse(source.purchasedEnd) > Date.parse(source.purchasedStart),
    'Período comprado inválido.',
  )
  .readonly()
export type LicenseEarlyEndSource = z.infer<typeof LicenseEarlyEndSourceSchema>
export const LicenseEarlyEndReceiptSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('completed'),
    operationId: id,
    endsAt: InstantSchema,
    sources: z.array(LicenseEarlyEndSourceSchema).min(1).max(LICENSE_EARLY_END_MAX_SOURCES),
  }),
  /** Nada vigente a encerrar na data (não entregue, já terminado ou ainda não começado). */
  z.strictObject({
    status: z.literal('not_active'),
    operationId: id,
    reason: z.string().min(1).max(300),
  }),
])
export type LicenseEarlyEndReceipt = z.infer<typeof LicenseEarlyEndReceiptSchema>

/**
 * Estorno TOTAL de um pagamento do pedido (decisão 5, 24/12/2026): o Members revoga, na hora, só o
 * que a entrega financiada por aquele pagamento concedeu. Um comando por entrega (componente e
 * geração) que o pagamento financiou: a avulsa leva a fonte inteira; o ciclo de assinatura, só o
 * período pago dele (`period`), sem tocar nos ciclos anteriores. Idempotente pela operação; o
 * estorno que chega antes da entrega fica gravado e a entrega que vier depois não concede nada.
 * `notifyAccountIds`: as contas que o Multiplayer deve reconferir (o aviso não decide direito).
 */
export const PurchaseRefundCommandSchema = z
  .strictObject({
    operationId: id,
    orderId: id,
    componentId: id,
    /** A entrega (`ComponentFulfillmentCommand.operationId`) que o pagamento estornado financiou. */
    fulfillmentOperationId: id,
    /** O período pago daquela entrega (`endsAt` nulo: compra sem fim). */
    period: z
      .strictObject({ startsAt: InstantSchema, endsAt: InstantSchema.nullable() })
      .refine(
        (period) =>
          period.endsAt === null || Date.parse(period.endsAt) > Date.parse(period.startsAt),
        'Período estornado inválido.',
      ),
    notifyAccountIds: z.array(id).max(2),
  })
  .readonly()
export type PurchaseRefundCommand = z.infer<typeof PurchaseRefundCommandSchema>
export const PurchaseRefundReceiptSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('completed'),
    operationId: id,
    /**
     * `revoked`: nada sobrou da fonte (revogada); `cut`: a fonte segue com os ciclos anteriores;
     * `unchanged`: o período já tinha terminado, não há o que cortar.
     */
    effect: z.enum(['revoked', 'cut', 'unchanged']),
    source: z.strictObject({ kind: z.literal('purchase'), id, version: VersionSchema }),
  }),
  /** A entrega ainda não aconteceu: o estorno ficou gravado e ela não vai conceder nada. */
  z.strictObject({ status: z.literal('not_delivered'), operationId: id }),
  /** Não dá para revogar só este pagamento sem tocar em outro (ciclo pago depois dele). */
  z.strictObject({
    status: z.literal('needs_review'),
    operationId: id,
    reason: z.string().min(1).max(500),
  }),
])
export type PurchaseRefundReceipt = z.infer<typeof PurchaseRefundReceiptSchema>

/**
 * Funil → Payments: devolução parcial de um pagamento do pedido, uma por componente encerrado
 * (proposta Família, "devolver individualmente a parcela cabível"). A chave identifica o pedido
 * de devolução (repetir devolve o mesmo); o motivo leva a memória de cálculo resumida. Só Pix.
 */
export const PartialRefundCommandSchema = z.strictObject({
  paymentId: id,
  key: z.string().trim().min(1).max(200),
  amountCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  reason: z.string().trim().min(1).max(500),
  attribution: FamilyRefundScopeSchema.optional(),
})
export type PartialRefundCommand = z.infer<typeof PartialRefundCommandSchema>
export const PARTIAL_REFUND_STATES = [
  'executing',
  'unknown',
  'pending',
  'succeeded',
  'rejected',
] as const
export const PartialRefundReceiptSchema = z.strictObject({
  refund: z.strictObject({
    id,
    paymentId: id,
    key: z.string().min(1).max(200),
    amountCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    state: z.enum(PARTIAL_REFUND_STATES),
    providerStatus: z.string().min(1).max(200).nullable(),
    requestedAt: InstantSchema,
    completedAt: InstantSchema.nullable(),
  }),
  /** Devolvido com prova do provedor neste pagamento, somando todas as devoluções parciais. */
  refundedCents: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
})
export type PartialRefundReceipt = z.infer<typeof PartialRefundReceiptSchema>

/**
 * Funil → Payments: valor das PRÓXIMAS cobranças da assinatura da base mensal (proposta Família:
 * "No mensal, o próximo período cobra R$ 297 e os extras ativos pelo preço previamente aceito").
 * O valor é absoluto (base + extras que continuam); a chave identifica a mudança (repetir consulta,
 * nunca muda duas vezes). Mínimo de R$ 3, o do cartão na Efí.
 */
export const RecurringAmountCommandSchema = z.strictObject({
  key: z.string().min(1).max(200),
  amountCents: z.number().int().min(300).max(Number.MAX_SAFE_INTEGER),
  itemName: z.string().trim().min(1).max(120),
})
export type RecurringAmountCommand = z.infer<typeof RecurringAmountCommandSchema>

/**
 * `requested`: ainda sem a Efí mostrar o valor novo (repetir a chave confere de novo);
 * `confirmed`: as próximas cobranças saem com o valor novo; `abandoned`: a Efí manteve o valor
 * antigo e a próxima cobrança chegou perto demais (pedir de novo depois, com outra chave);
 * `review`: apareceu cobrança no meio da mudança ou valor desconhecido na Efí (equipe confere).
 */
export const RECURRING_AMOUNT_STATES = ['requested', 'confirmed', 'abandoned', 'review'] as const
export const RecurringAmountReceiptSchema = z.strictObject({
  subscriptionId: id,
  key: z.string().min(1).max(200),
  previousCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  amountCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  state: z.enum(RECURRING_AMOUNT_STATES),
  requestedAt: InstantSchema,
  resolvedAt: InstantSchema.nullable(),
  /** Valor que as próximas cobranças levam agora, segundo o Payments. */
  currentCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
})
export type RecurringAmountReceipt = z.infer<typeof RecurringAmountReceiptSchema>

/** Private read only lookup: absence is never a cancellation/non-send receipt. */
export const RecurringAmountLookupViewSchema = z
  .strictObject({
    request: z.strictObject({ subscriptionId: id, command: RecurringAmountCommandSchema }),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    result: z.discriminatedUnion('state', [
      z.strictObject({ state: z.literal('missing') }),
      z.strictObject({
        state: z.literal('found'),
        receipt: RecurringAmountReceiptSchema,
        executionOutcome: z.enum(['EXECUTING', 'ACKNOWLEDGED', 'UNKNOWN', 'NOT_SENT']).nullable(),
      }),
    ]),
  })
  .superRefine((value, ctx) => {
    const elapsed = Date.parse(value.validUntil) - Date.parse(value.checkedAt)
    if (elapsed <= 0 || elapsed > 2000)
      ctx.addIssue({
        code: 'custom',
        message: 'Original lookup window must be at most two seconds.',
      })
    if (value.result.state !== 'found') return
    const { receipt, executionOutcome } = value.result
    if (
      receipt.subscriptionId !== value.request.subscriptionId ||
      receipt.key !== value.request.command.key ||
      receipt.amountCents !== value.request.command.amountCents
    )
      ctx.addIssue({ code: 'custom', message: 'Receipt does not match the requested command.' })
    if (
      (executionOutcome === 'EXECUTING' && receipt.state !== 'requested') ||
      (executionOutcome === 'UNKNOWN' && receipt.state !== 'review') ||
      (executionOutcome === 'ACKNOWLEDGED' && receipt.state === 'abandoned') ||
      (executionOutcome === 'NOT_SENT' &&
        receipt.state !== 'abandoned' &&
        receipt.state !== 'review')
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Receipt state is incompatible with the original execution.',
      })
  })
export type RecurringAmountLookupView = z.infer<typeof RecurringAmountLookupViewSchema>

const cents = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)

/**
 * Payments (admin) → equipe: uma mudança de valor recorrente em `review`. `reviewedAt` é quando
 * entrou em revisão; `note`, o porquê gravado pelo Payments. Sem dado de cartão.
 */
export const RecurringAmountReviewItemSchema = z.strictObject({
  subscriptionId: id,
  consumerId: z.string().min(1).max(200),
  key: z.string().min(1).max(200),
  fromCents: cents,
  toCents: cents,
  itemName: z.string().min(1).max(120),
  requestedAt: InstantSchema,
  reviewedAt: InstantSchema.nullable(),
  note: z.string().max(500).nullable(),
  currentCents: cents,
  subscriptionStatus: z.string().min(1).max(40),
  customerEmail: z.string().max(320).nullable(),
})
export type RecurringAmountReviewItem = z.infer<typeof RecurringAmountReviewItemSchema>
export const RecurringAmountReviewListQuerySchema = z.strictObject({
  cursor: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})
export type RecurringAmountReviewListQuery = z.infer<typeof RecurringAmountReviewListQuerySchema>
export const RecurringAmountReviewListSchema = z.strictObject({
  items: z.array(RecurringAmountReviewItemSchema).max(100),
  nextCursor: z
    .string()
    .min(1)
    .max(256)
    .regex(/^[A-Za-z0-9_-]+$/)
    .nullable(),
})
export type RecurringAmountReviewList = z.infer<typeof RecurringAmountReviewListSchema>

/**
 * A mesma mudança com a Efí lida AGORA: o valor que ela cobra, a próxima execução e as cobranças
 * que não existiam quando a mudança foi pedida. `canConfirm`/`canRestore` dizem qual resolução a
 * Efí permite (o valor novo / o anterior); `provider: null` = a Efí não respondeu.
 */
export const RecurringAmountReviewDetailSchema = z.strictObject({
  change: RecurringAmountReviewItemSchema,
  provider: z
    .strictObject({
      status: z.string().min(1).max(40),
      amountCents: cents.nullable(),
      nextExecution: z.string().max(10).nullable(),
      newCharges: z
        .array(
          z.strictObject({
            chargeId: z.string().min(1).max(200),
            status: z.string().min(1).max(40),
            createdAt: InstantSchema.nullable(),
          }),
        )
        .max(100),
    })
    .nullable(),
  canConfirm: z.boolean(),
  canRestore: z.boolean(),
})
export type RecurringAmountReviewDetail = z.infer<typeof RecurringAmountReviewDetailSchema>

/**
 * Equipe → Payments: fechar a revisão. `new_amount`: a Efí cobra o valor novo e ele passa a valer;
 * `previous_amount`: a Efí continua com o valor anterior (o funil pede de novo depois). O Payments
 * lê a Efí de novo e recusa a resolução que ela não confirma. A nota diz o que a equipe conferiu
 * (por exemplo, com qual valor saiu a cobrança do meio).
 */
export const RecurringAmountTeamResolutionRequestSchema = z.strictObject({
  consumerId: z.string().min(1).max(200),
  key: z.string().min(1).max(200),
  resolution: z.enum(['new_amount', 'previous_amount']),
  note: z.string().trim().min(10).max(500),
})
export type RecurringAmountTeamResolutionRequest = z.infer<
  typeof RecurringAmountTeamResolutionRequestSchema
>

/**
 * Criança extra comprada numa base MENSAL vigente, acompanhando a mensalidade (funil). `joining`:
 * o valor da mensalidade ainda vai subir; `active`: as próximas cobranças da base já levam a extra;
 * `leaving`: a família retirou a extra e o valor ainda vai baixar; `ended`: a extra não renova mais
 * (o período pago continua); `review`: a equipe confere a mensalidade antes de qualquer mudança.
 */
export const RECURRING_RIDER_STATES = ['joining', 'active', 'leaving', 'ended', 'review'] as const
export type RecurringRiderState = (typeof RECURRING_RIDER_STATES)[number]

export const FamilyRecurringRiderViewSchema = z.strictObject({
  orderId: id,
  componentId: id,
  state: z.enum(RECURRING_RIDER_STATES),
  /** Preço mensal aceito na compra da extra. */
  monthlyCents: positiveCents,
  /** Fim do período já pago e entregue da extra. */
  coveredUntil: InstantSchema.nullable(),
  joinedAt: InstantSchema.nullable(),
  leftAt: InstantSchema.nullable(),
  leaveRequestedAt: InstantSchema.nullable(),
})
export type FamilyRecurringRiderView = z.infer<typeof FamilyRecurringRiderViewSchema>

/** BFF → funil: as extras da família na mensalidade, para quem cuida da cobrança. */
export const FamilyRecurringRidersRequestSchema = z.strictObject({
  accountId: id,
  familyId: id,
})
/** BFF → funil: retirar a criança extra da mensalidade (o período pago continua). */
export const FamilyRecurringRiderLeaveRequestSchema = z.strictObject({
  accountId: id,
  familyId: id,
  orderId: id,
  componentId: id,
})

/**
 * Família (pela borda) → funil: as extras na mensalidade vistas pela CONTA da sessão. A conta e a
 * família vêm da identidade do Gateway e do Auth, nunca do navegador. `managesBilling: false`: a
 * conta é da família, mas não cuida da cobrança (o segundo adulto); a lista vem vazia.
 */
export const FamilyAccountRidersViewSchema = z.strictObject({
  managesBilling: z.boolean(),
  riders: z.array(FamilyRecurringRiderViewSchema).max(50),
})
export type FamilyAccountRidersView = z.infer<typeof FamilyAccountRidersViewSchema>
/** Família (pela borda) → funil: qual extra retirar; a família sai da sessão. */
export const FamilyAccountRiderLeaveRequestSchema = FamilyRecurringRiderLeaveRequestSchema.pick({
  orderId: true,
  componentId: true,
})
export type FamilyAccountRiderLeaveRequest = z.infer<typeof FamilyAccountRiderLeaveRequestSchema>

/**
 * Funil → equipe: criança extra em `review` (a mudança da mensalidade não se confirmou sozinha).
 * `direction`: o que estava sendo pedido ao Payments (`join`: a extra entraria na mensalidade;
 * `leave`: sairia); `key`: a chave dessa mudança no Payments (a mesma da fila da mensalidade em
 * revisão, quando o Payments também a pôs em revisão); `subscriptionId`: a assinatura da base
 * (nula sem assinatura); `note`: o porquê gravado pelo funil.
 */
export const FamilyRiderReviewItemSchema = z.strictObject({
  orderId: id,
  componentId: id,
  familyId: id,
  monthlyCents: positiveCents,
  direction: z.enum(['join', 'leave']),
  key: z.string().min(1).max(200),
  subscriptionId: id.nullable(),
  note: z.string().max(500).nullable(),
  joinedAt: InstantSchema.nullable(),
  leaveRequestedAt: InstantSchema.nullable(),
  updatedAt: InstantSchema,
})
export type FamilyRiderReviewItem = z.infer<typeof FamilyRiderReviewItemSchema>
export const FamilyRiderReviewCursorSchema = z.strictObject({
  updatedAt: InstantSchema,
  orderId: id,
  componentId: id,
})
export type FamilyRiderReviewCursor = z.infer<typeof FamilyRiderReviewCursorSchema>
export const FamilyRiderReviewPageRequestSchema = z.strictObject({
  limit: z.number().int().min(1).max(100).default(25),
  after: FamilyRiderReviewCursorSchema.nullable().default(null),
})
export type FamilyRiderReviewPageRequest = z.infer<typeof FamilyRiderReviewPageRequestSchema>
export const FamilyRiderReviewListSchema = z.strictObject({
  items: z.array(FamilyRiderReviewItemSchema).max(100),
  nextCursor: FamilyRiderReviewCursorSchema.nullable(),
})
export type FamilyRiderReviewList = z.infer<typeof FamilyRiderReviewListSchema>

/**
 * Equipe → funil: conferir de novo a mesma mudança, com a mesma chave. O Payments devolve o
 * desfecho que já tem (inclusive o fechado pela equipe na fila da mensalidade) sem pedir valor
 * novo; a extra segue o fluxo normal (entra, sai, espera ou volta para revisão com o motivo).
 * `key` é a que a equipe viu: tela velha é conflito.
 */
export const FamilyRiderReviewRetryRequestSchema = z.strictObject({
  orderId: id,
  componentId: id,
  key: z.string().min(1).max(200),
})
export type FamilyRiderReviewRetryRequest = z.infer<typeof FamilyRiderReviewRetryRequestSchema>

/**
 * Equipe → funil: encerrar a extra que NUNCA entrou na mensalidade (`direction: join`). Ela não
 * renova; o período pago continua. A extra que já está na mensalidade sai pela conferência (a Efí
 * precisa parar de cobrar), não por aqui. A nota diz o que a equipe conferiu.
 */
export const FamilyRiderReviewEndRequestSchema = FamilyRiderReviewRetryRequestSchema.extend({
  note: z.string().trim().min(10).max(500),
})
export type FamilyRiderReviewEndRequest = z.infer<typeof FamilyRiderReviewEndRequestSchema>

/** Funil → equipe: como a extra ficou depois da ação. */
export const FamilyRiderReviewOutcomeSchema = z.strictObject({
  orderId: id,
  componentId: id,
  state: z.enum(RECURRING_RIDER_STATES),
  note: z.string().max(500).nullable(),
})
export type FamilyRiderReviewOutcome = z.infer<typeof FamilyRiderReviewOutcomeSchema>

/**
 * Família (pela borda) → funil: os cursos avulsos do TITULAR e se o crédito de cada um está
 * autorizado para o outro adulto da família (proposta Família, passo 7: "Se quem contrata for o
 * outro adulto, o titular autoriza o uso do benefício"). A família e o outro adulto vêm do Auth;
 * `otherAdult: false` = a família ainda não tem o segundo adulto confirmado (ou a conta não está
 * numa família ativa), e nada pode ser autorizado.
 */
export const FamilyAccountCourseCreditsViewSchema = z.strictObject({
  otherAdult: z.boolean(),
  courses: z
    .array(
      z.strictObject({
        sourcePaymentId: id,
        name: z.string().min(1).max(300),
        accessEndsAt: InstantSchema.nullable(),
        authorized: z.boolean(),
      }),
    )
    .max(50),
})
export type FamilyAccountCourseCreditsView = z.infer<typeof FamilyAccountCourseCreditsViewSchema>
/** Família (pela borda) → funil: qual curso autorizar ou deixar de autorizar. */
export const FamilyAccountCourseCreditRequestSchema = z.strictObject({ sourcePaymentId: id })
export type FamilyAccountCourseCreditRequest = z.infer<
  typeof FamilyAccountCourseCreditRequestSchema
>

/**
 * Pagador do pedido familiar: os mesmos limites do `POST /payments` e `POST /subscriptions` do
 * Payments (o endereço completo é obrigatório na assinatura de cartão). O funil recusa aqui o que o
 * Payments recusaria, antes de reservar crédito ou gravar o pedido.
 */
export const FamilyOrderPayerSchema = z.strictObject({
  name: z.string().min(1).max(200),
  email: z
    .string()
    .min(3)
    .max(320)
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/),
  document: z.string().min(11).max(18),
  phone: z.string().min(8).max(20),
  birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  address: z.strictObject({
    street: z.string().min(1).max(200),
    number: z.string().min(1).max(20),
    neighborhood: z.string().min(1).max(120),
    zipcode: z.string().min(1).max(16),
    city: z.string().min(1).max(120),
    state: z.string().length(2),
    complement: z.string().max(120).optional(),
  }),
})
export type FamilyOrderPayer = z.infer<typeof FamilyOrderPayerSchema>
/** Cartão já tokenizado no navegador (Efí): o token é de uso único e nunca é gravado. */
export const FamilyOrderCardSchema = z.strictObject({
  token: z.string().min(1).max(255),
  brand: z.string().min(1).max(40),
  last4: z.string().regex(/^\d{4}$/),
})

/**
 * Família (pela borda) → funil: a cotação da assinatura pela CONTA da sessão (proposta Família:
 * "Um único pacote, vendido por duas portas"). O corpo só diz a condição e quantas crianças extras;
 * as ofertas saem dos códigos do pacote no Catalog e a família, do Auth.
 */
export const FamilyAccountSubscribeQuoteRequestSchema = z.strictObject({
  plano: z.enum(['mensal', 'anual']),
  extras: z.number().int().min(0).max(FAMILY_EXTRA_PROFILES_MAX),
})
export type FamilyAccountSubscribeQuoteRequest = z.infer<
  typeof FamilyAccountSubscribeQuoteRequestSchema
>

const subscribeMethods = z
  .array(z.enum(['pix', 'card']))
  .min(1)
  .max(2)

/**
 * A cotação vista pela conta: cada componente com o valor, os termos que a família aceita e os
 * meios de pagamento; o total da primeira cobrança; e os cursos avulsos dos adultos com quanto
 * cada um abateria da base (o pedido confere tudo de novo). `quoteId` e `checkoutContextId` voltam
 * no pedido. `owner: 'self'` = curso de quem está na sessão; `'other'` = do outro adulto.
 */
export const FamilyAccountSubscribeQuoteViewSchema = z.strictObject({
  plano: z.enum(['mensal', 'anual']),
  quoteId: id,
  checkoutContextId: id,
  expiresAt: InstantSchema,
  components: z
    .array(
      z.strictObject({
        componentId: id,
        kind: z.enum(['base', 'extra']),
        description: z.string().min(1).max(500),
        quantity: z.literal(1),
        grossCents: CentsSchema,
        discountCents: CentsSchema,
        netCents: CentsSchema,
        recurring: z.boolean(),
        /** Criança extra numa base vigente: termina com ela (valor pelos dias que faltam). */
        endsWithBase: z.boolean(),
        /** Renovação do plano de 12 meses: o período novo. */
        renewal: z.strictObject({ startsAt: InstantSchema, endsAt: InstantSchema }).nullable(),
        terms: CommercialTermsSchema,
        guaranteeDays: z.number().int().min(0).max(365),
        paymentMethods: subscribeMethods,
      }),
    )
    .min(1)
    .max(1 + FAMILY_EXTRA_PROFILES_MAX),
  totalCents: CentsSchema,
  /** Os meios que servem a TODOS os componentes (a mensal é só cartão). */
  paymentMethods: subscribeMethods,
  courseCredits: z
    .array(
      z.strictObject({
        sourcePaymentId: id,
        owner: z.enum(['self', 'other']),
        name: z.string().min(1).max(300),
        accessEndsAt: InstantSchema.nullable(),
        creditCents: CentsSchema.nullable(),
        unusedCents: CentsSchema.nullable(),
        coversFirstMonth: z.boolean(),
        refusal: z
          .strictObject({
            reason: z.enum(FAMILY_COURSE_CREDIT_REFUSALS),
            message: z.string().min(1).max(300),
          })
          .nullable(),
      }),
    )
    .max(50),
})
export type FamilyAccountSubscribeQuoteView = z.infer<typeof FamilyAccountSubscribeQuoteViewSchema>

/**
 * Família (pela borda) → funil: o pedido da assinatura pela CONTA. A cotação vem da
 * `subscribe-quote`; o aceite é por componente, com a versão e o hash dos termos mostrados (o
 * funil confere contra a cotação e carimba a hora do servidor). `payment`: Pix só no plano de 12
 * meses; o cartão vale para a mensal e para o de 12 meses. O token do cartão nunca é gravado.
 * A chave de idempotência é da tela: repetir com o mesmo corpo retoma o mesmo pedido.
 */
export const FamilyAccountSubscribeOrderRequestSchema = z.strictObject({
  idempotencyKey: id,
  quoteId: id,
  checkoutContextId: id,
  acceptances: z
    .array(
      z.strictObject({
        componentId: id,
        termsVersion: z.string().min(1).max(100),
        termsSha256: Sha256Schema,
      }),
    )
    .min(1)
    .max(1 + FAMILY_EXTRA_PROFILES_MAX),
  courseCredit: z
    .strictObject({
      sourcePaymentId: id,
      expectedCreditCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    })
    .nullable(),
  /** O e-mail do pagador é o da conta (vem da borda): a compra aparece em Minhas compras. */
  payer: FamilyOrderPayerSchema.omit({ email: true }),
  payment: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('pix') }),
    FamilyOrderCardSchema.extend({ kind: z.literal('card') }),
  ]),
})
export type FamilyAccountSubscribeOrderRequest = z.infer<
  typeof FamilyAccountSubscribeOrderRequestSchema
>

/**
 * Incluir uma criança extra depois de assinar (Mesa da família, lote 6). Só quem paga a assinatura
 * (`manage_billing`) e com login recente. A família e a licença da base vêm do Auth e do Members
 * (`checkout_scope` + cobertura), nunca do corpo: o corpo só diz quantas crianças entram. A
 * cotação é a do Catalog para a base vigente (`coTerm`: o valor pelos dias que faltam e o mesmo fim
 * da base). Na mensal, a extra passa a acompanhar a mensalidade depois do pagamento; na anual,
 * termina com a base.
 */
export const FamilyAccountExtraQuoteRequestSchema = z.strictObject({
  extras: z.number().int().min(1).max(FAMILY_EXTRA_PROFILES_MAX),
})
export type FamilyAccountExtraQuoteRequest = z.infer<typeof FamilyAccountExtraQuoteRequestSchema>

/**
 * Recusas da criança extra, com o motivo por extenso na `message` (409, `error.code` é um destes).
 * `BILLING_ONLY`: a conta não paga a assinatura da família; `LIMIT`: passaria de 3 extras;
 * `QUOTE_EXPIRED`: a cotação venceu antes do pedido; `BASE_OVERDUE`: a mensalidade tem pagamento
 * pendente ou recusado; `NEXT_CHARGE_TOO_CLOSE`: a próxima mensalidade sai em menos de 2 dias
 * (a Efí não muda o valor tão perto da cobrança); `BASE_NOT_CURRENT`: não há assinatura vigente que
 * receba a extra por aqui.
 */
export const FAMILY_EXTRA_REFUSAL_CODES = [
  'FAMILY_EXTRA_BILLING_ONLY',
  'FAMILY_EXTRA_LIMIT',
  'FAMILY_EXTRA_QUOTE_EXPIRED',
  'FAMILY_EXTRA_BASE_OVERDUE',
  'FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE',
  'FAMILY_EXTRA_BASE_NOT_CURRENT',
] as const
export type FamilyExtraRefusalCode = (typeof FAMILY_EXTRA_REFUSAL_CODES)[number]

/**
 * A cotação da criança extra vista pela conta. `plano`: a forma de pagamento da base vigente (a
 * extra acompanha). `base`: até quando a base vai e quantas extras ela já tem. Cada componente é
 * uma criança, com o valor pelos dias que faltam (`netCents`) sobre o preço cheio (`grossCents`):
 * `remainingDays` de `referenceDays`. `monthlyCents`: na mensal, quanto cada extra soma à
 * mensalidade a partir da próxima cobrança (`null` na anual). `joinsMonthly`: a extra entra na
 * mensalidade depois do pagamento (`false` na anual e no mês pago pelo crédito do curso, em que ela
 * termina com o período).
 */
export const FamilyAccountExtraQuoteViewSchema = z.strictObject({
  plano: z.enum(['mensal', 'anual']),
  quoteId: id,
  checkoutContextId: id,
  expiresAt: InstantSchema,
  base: z.strictObject({
    endsAt: InstantSchema,
    extrasActive: z.number().int().min(0).max(FAMILY_EXTRA_PROFILES_MAX),
    extrasAvailable: z.number().int().min(0).max(FAMILY_EXTRA_PROFILES_MAX),
  }),
  components: z
    .array(
      z.strictObject({
        componentId: id,
        description: z.string().min(1).max(500),
        grossCents: CentsSchema,
        discountCents: CentsSchema,
        netCents: positiveCents,
        endsAt: InstantSchema,
        remainingDays: z.number().int().min(1).max(366),
        referenceDays: z.number().int().min(1).max(366),
        terms: CommercialTermsSchema,
        guaranteeDays: z.number().int().min(0).max(365),
        paymentMethods: subscribeMethods,
      }),
    )
    .min(1)
    .max(FAMILY_EXTRA_PROFILES_MAX),
  totalCents: positiveCents,
  /** Os meios que servem a todas as crianças da cotação. */
  paymentMethods: subscribeMethods,
  monthlyCents: positiveCents.nullable(),
  joinsMonthly: z.boolean(),
})
export type FamilyAccountExtraQuoteView = z.infer<typeof FamilyAccountExtraQuoteViewSchema>

/**
 * O pedido da criança extra: a cotação da `extra-quote`, o aceite de cada criança (versão e hash
 * dos termos mostrados), o pagador e o meio. Cobrança única (Pix ou cartão, conforme os meios da
 * cotação). O acompanhamento é o `subscribe-status`; a resposta é o mesmo
 * `FamilyAccountSubscribeOrderViewSchema`.
 */
export const FamilyAccountExtraOrderRequestSchema = z.strictObject({
  idempotencyKey: id,
  quoteId: id,
  checkoutContextId: id,
  acceptances: z
    .array(
      z.strictObject({
        componentId: id,
        termsVersion: z.string().min(1).max(100),
        termsSha256: Sha256Schema,
      }),
    )
    .min(1)
    .max(FAMILY_EXTRA_PROFILES_MAX),
  payer: FamilyOrderPayerSchema.omit({ email: true }),
  payment: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('pix') }),
    FamilyOrderCardSchema.extend({ kind: z.literal('card') }),
  ]),
})
export type FamilyAccountExtraOrderRequest = z.infer<typeof FamilyAccountExtraOrderRequestSchema>
/**
 * Ingresso da oficina oficial pela CONTA do Família (proposta Família, Etapa 4; proposta técnica
 * 08, seção 10). A cotação reserva a vaga da criança escolhida (a operação dá a idempotência da
 * reserva); o pedido refaz a leitura da mesma reserva, confere o texto aceito e cobra no Pix ou no
 * cartão. O acompanhamento é o `subscribe-status`.
 */
export const FamilyAccountWorkshopQuoteRequestSchema = z.strictObject({
  operationId: id,
  cohortId: id,
  /** A criança da família; `null` só na turma adulta (a própria conta participa). */
  profileId: id.nullable(),
})
export type FamilyAccountWorkshopQuoteRequest = z.infer<
  typeof FamilyAccountWorkshopQuoteRequestSchema
>
export const FamilyAccountWorkshopQuoteViewSchema = z.strictObject({
  operationId: id,
  holdId: id,
  cohortId: id,
  title: z.string().min(1).max(200),
  /** O fuso da turma: os encontros aparecem no horário dela. */
  timeZone: z.string().min(1).max(64),
  /** Até quando a vaga fica guardada durante o pagamento. */
  expiresAt: z.iso.datetime({ offset: true }),
  occurrences: z
    .array(
      z.strictObject({
        occurrenceId: id,
        startsAt: z.iso.datetime({ offset: true }),
        endsAt: z.iso.datetime({ offset: true }),
      }),
    )
    .min(1)
    .max(24),
  occurrencePriceCents: z.number().int().positive(),
  totalCents: z.number().int().positive(),
  /** Os dias para desistir da compra (os mesmos do componente do pedido). */
  guaranteeDays: z.number().int().min(0).max(30),
  terms: z.strictObject({
    version: z.string().min(1).max(100),
    sha256: Sha256Schema,
    text: z.string().min(1).max(4000),
  }),
})
export type FamilyAccountWorkshopQuoteView = z.infer<typeof FamilyAccountWorkshopQuoteViewSchema>
export const FamilyAccountWorkshopOrderRequestSchema = z.strictObject({
  idempotencyKey: id,
  operationId: id,
  cohortId: id,
  profileId: id.nullable(),
  termsVersion: z.string().min(1).max(100),
  termsSha256: Sha256Schema,
  payer: FamilyOrderPayerSchema.omit({ email: true }),
  payment: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('pix') }),
    FamilyOrderCardSchema.extend({ kind: z.literal('card') }),
  ]),
})
export type FamilyAccountWorkshopOrderRequest = z.infer<
  typeof FamilyAccountWorkshopOrderRequestSchema
>

/**
 * A turma exclusiva pela conta (decisão preservada 9): a cotação reserva a turma INTEIRA para quem
 * compra; o pedido relê a mesma reserva, confere o texto aceito e cobra. As vagas nascem dos
 * convites aceitos por cada família.
 */
/**
 * A desistência da turma exclusiva em até 7 dias (CDC, art. 49): a conta pede pela turma; o funil
 * acha a compra, o Members libera e o Payments devolve. `refunding` = devolução a caminho;
 * `refunded` = confirmada; `review` = a equipe confere.
 */
export const FamilyAccountWorkshopWithdrawRequestSchema = z.strictObject({ cohortId: id })
export const FamilyAccountWorkshopWithdrawViewSchema = z.strictObject({
  cohortId: id,
  state: z.enum(['requested', 'refunding', 'refunded', 'review']),
  withdrawnAt: InstantSchema.nullable(),
  totalCents: z.number().int().min(0),
  refundedCents: z.number().int().min(0),
  note: z.string().max(500).nullable(),
})
export type FamilyAccountWorkshopWithdrawView = z.infer<
  typeof FamilyAccountWorkshopWithdrawViewSchema
>

export const FamilyAccountWorkshopGroupQuoteRequestSchema = z.strictObject({
  operationId: id,
  cohortId: id,
})
export const FamilyAccountWorkshopGroupQuoteViewSchema = z.strictObject({
  operationId: id,
  groupBookingId: id,
  cohortId: id,
  title: z.string().min(1).max(200),
  timeZone: z.string().min(1).max(64),
  expiresAt: z.iso.datetime({ offset: true }),
  /** Quantas crianças a turma recebe. */
  capacity: z.number().int().positive(),
  occurrences: z
    .array(
      z.strictObject({
        occurrenceId: id,
        startsAt: z.iso.datetime({ offset: true }),
        endsAt: z.iso.datetime({ offset: true }),
      }),
    )
    .min(1)
    .max(24),
  groupOccurrencePriceCents: z.number().int().positive(),
  totalCents: z.number().int().positive(),
  guaranteeDays: z.number().int().min(0).max(30),
  terms: z.strictObject({
    version: z.string().min(1).max(100),
    sha256: Sha256Schema,
    text: z.string().min(1).max(4000),
  }),
})
export type FamilyAccountWorkshopGroupQuoteView = z.infer<
  typeof FamilyAccountWorkshopGroupQuoteViewSchema
>
export const FamilyAccountWorkshopGroupOrderRequestSchema = z.strictObject({
  idempotencyKey: id,
  operationId: id,
  cohortId: id,
  termsVersion: z.string().min(1).max(100),
  termsSha256: Sha256Schema,
  payer: FamilyOrderPayerSchema.omit({ email: true }),
  payment: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('pix') }),
    FamilyOrderCardSchema.extend({ kind: z.literal('card') }),
  ]),
})
export type FamilyAccountWorkshopGroupOrderRequest = z.infer<
  typeof FamilyAccountWorkshopGroupOrderRequestSchema
>

/** Família (pela borda) → funil: qual pedido acompanhar (só os da própria conta). */
export const FamilyAccountSubscribeStatusRequestSchema = z.strictObject({ orderId: id })

/** Instantes vindos do Members e do Payments: ISO com `Z` ou com deslocamento. */
const OffsetInstant = z.iso.datetime({ offset: true })

/**
 * O pedido da assinatura visto pela conta: estado, valores e, por componente, se está pago, entregue
 * e o período; as cobranças com o Pix para pagar quando houver. `inReview`: a equipe está
 * conferindo (nunca pede outro pagamento); o motivo interno não sai daqui.
 */
export const FamilyAccountSubscribeOrderViewSchema = z.strictObject({
  orderId: id,
  state: z.enum(FAMILY_ORDER_STATES),
  inReview: z.boolean(),
  saleTotalCents: CentsSchema,
  appliedCreditCents: CentsSchema,
  newMoneyCents: CentsSchema,
  components: z
    .array(
      z.strictObject({
        componentId: id,
        description: z.string().max(500),
        recurring: z.boolean(),
        paid: z.boolean(),
        delivered: z.boolean(),
        inReview: z.boolean(),
        period: z
          .strictObject({ startsAt: OffsetInstant, endsAt: OffsetInstant.nullable() })
          .nullable(),
      }),
    )
    .min(1)
    .max(100),
  charges: z
    .array(
      z.strictObject({
        kind: z.enum(['subscription', 'one_time']),
        state: z.enum(FAMILY_ORDER_CHARGE_STATES),
        amountCents: CentsSchema,
        pix: z
          .strictObject({
            copiaECola: z.string().min(1).max(1000),
            qrCodeBase64: z.string().max(200_000).nullable(),
            expiresAt: OffsetInstant.nullable(),
          })
          .nullable(),
      }),
    )
    .max(10),
})
export type FamilyAccountSubscribeOrderView = z.infer<typeof FamilyAccountSubscribeOrderViewSchema>

/**
 * Catalog → funil: as bibliotecas vendidas avulsas (proposta Família: "avulsos para não
 * assinantes"). Só ofertas `family_v2` ATIVAS com a biblioteca congelada (`metadata.familyLibrary`);
 * cada condição traz o preço publicado, ou `null` quando aquela condição não está à venda. O preço
 * aqui é vitrine: o que se cobra é a cotação.
 */
const familyLibraryOfferPrice = z.strictObject({ priceCents: positiveCents }).nullable()
export const FamilyLibraryOfferItemSchema = z
  .strictObject({
    libraryId: id,
    slug: ActivityLibrarySlugSchema,
    title: z.string().min(1).max(120),
    mensal: familyLibraryOfferPrice,
    anual: familyLibraryOfferPrice,
  })
  .refine((item) => item.mensal !== null || item.anual !== null, 'Biblioteca sem condição à venda.')
export type FamilyLibraryOfferItem = z.infer<typeof FamilyLibraryOfferItemSchema>
const familyLibraryOfferItems = z
  .array(FamilyLibraryOfferItemSchema)
  .max(50)
  .refine(
    (items) => new Set(items.map((item) => item.libraryId)).size === items.length,
    'Biblioteca repetida.',
  )
/** A page limit is not a catalogue limit. Cursor advances by the last examined library group. */
export const FamilyLibraryOfferCursorSchema = z.strictObject({
  purpose: z.literal('family_library_offers_v1'),
  libraryId: id,
  scopeHash: Sha256Schema,
})
export type FamilyLibraryOfferCursor = z.infer<typeof FamilyLibraryOfferCursorSchema>
const libraryOfferQueryFields = {
  limit: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().toLowerCase().min(1).max(80).optional(),
  after: z.string().min(1).max(600).optional(),
}
export const FamilyLibraryOfferPageQuerySchema = z.strictObject(libraryOfferQueryFields)
export type FamilyLibraryOfferPageQuery = z.infer<typeof FamilyLibraryOfferPageQuerySchema>
export const FamilyLibraryOfferListSchema = z
  .strictObject({
    items: familyLibraryOfferItems,
    hasMore: z.boolean(),
    nextCursor: FamilyLibraryOfferCursorSchema.nullable(),
  })
  .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inválida.')
export type FamilyLibraryOfferList = z.infer<typeof FamilyLibraryOfferListSchema>
export const FamilyLibraryOfferLookupRequestSchema = z.strictObject({
  libraryId: id,
  slug: ActivityLibrarySlugSchema,
})
export type FamilyLibraryOfferLookupRequest = z.infer<typeof FamilyLibraryOfferLookupRequestSchema>
export const FamilyLibraryOfferLookupViewSchema = z
  .strictObject({
    request: FamilyLibraryOfferLookupRequestSchema,
    item: FamilyLibraryOfferItemSchema.nullable(),
  })
  .refine(
    (value) =>
      value.item === null ||
      (value.item.libraryId === value.request.libraryId && value.item.slug === value.request.slug),
    'Biblioteca fora da consulta.',
  )
export type FamilyLibraryOfferLookupView = z.infer<typeof FamilyLibraryOfferLookupViewSchema>
export function familyLibraryOfferScopeText(query: Pick<FamilyLibraryOfferPageQuery, 'q'>) {
  return JSON.stringify(['family_library_offers_v1', query.q ?? ''])
}
export function familyAccountLibraryOfferScopeText(
  accountId: string,
  familyId: string,
  query: Pick<FamilyLibraryOfferPageQuery, 'q'>,
) {
  return JSON.stringify([
    'family_account_library_offers_v1',
    id.parse(accountId),
    id.parse(familyId),
    query.q ?? '',
  ])
}
export const FamilyAccountLibraryOfferCursorSchema = z.strictObject({
  purpose: z.literal('family_account_library_offers_v1'),
  scopeHash: Sha256Schema,
  catalogue: FamilyLibraryOfferCursorSchema,
})
export type FamilyAccountLibraryOfferCursor = z.infer<typeof FamilyAccountLibraryOfferCursorSchema>
export const FamilyAccountLibraryOffersRequestSchema = z.strictObject(libraryOfferQueryFields)
export type FamilyAccountLibraryOffersRequest = z.infer<
  typeof FamilyAccountLibraryOffersRequestSchema
>

/**
 * Família (pela borda) → funil: as bibliotecas avulsas vistas pela CONTA. `includedInSubscription`:
 * a família já tem o catálogo digital inteiro pela assinatura, e a lista vem vazia (nada se compra
 * em dobro: "Incluído na sua assinatura").
 */
export const FamilyAccountLibraryOffersViewSchema = z
  .strictObject({
    includedInSubscription: z.boolean(),
    items: familyLibraryOfferItems,
    hasMore: z.boolean(),
    nextCursor: FamilyAccountLibraryOfferCursorSchema.nullable(),
  })
  .refine(
    (page) =>
      page.hasMore === (page.nextCursor !== null) &&
      (!page.includedInSubscription || (page.items.length === 0 && !page.hasMore)),
    'Vitrine inconsistente.',
  )
export type FamilyAccountLibraryOffersView = z.infer<typeof FamilyAccountLibraryOffersViewSchema>

/**
 * Família (pela borda) → funil: cotar UMA biblioteca avulsa numa condição. O funil confere que o
 * slug é o da biblioteca publicada com aquele id; as ofertas saem de `familyLibraryOfferCodes`.
 */
export const FamilyAccountLibraryQuoteRequestSchema = z.strictObject({
  libraryId: id,
  slug: ActivityLibrarySlugSchema,
  plano: z.enum(['mensal', 'anual']),
})
export type FamilyAccountLibraryQuoteRequest = z.infer<
  typeof FamilyAccountLibraryQuoteRequestSchema
>

/**
 * A cotação da biblioteca avulsa vista pela conta: um componente com os termos e os meios. O
 * pedido e o estado são os da assinatura pela conta (`subscribe-order`/`subscribe-status`), com
 * `courseCredit: null` (o crédito do curso só vale na assinatura familiar).
 */
export const FamilyAccountLibraryQuoteViewSchema = z.strictObject({
  libraryId: id,
  plano: z.enum(['mensal', 'anual']),
  quoteId: id,
  checkoutContextId: id,
  expiresAt: InstantSchema,
  component: z.strictObject({
    componentId: id,
    description: z.string().min(1).max(500),
    grossCents: CentsSchema,
    discountCents: CentsSchema,
    netCents: CentsSchema,
    recurring: z.boolean(),
    terms: CommercialTermsSchema,
    guaranteeDays: z.number().int().min(0).max(365),
    paymentMethods: subscribeMethods,
  }),
  totalCents: CentsSchema,
  paymentMethods: subscribeMethods,
})
export type FamilyAccountLibraryQuoteView = z.infer<typeof FamilyAccountLibraryQuoteViewSchema>

/**
 * Admin → funil: saída antecipada de um componente anual (proposta Família, "Na saída antecipada
 * do anual, encerrar os componentes vinculados e devolver individualmente a parcela cabível"). A
 * saída vale na hora do pedido; o `operationId` é o pedido (repetir retoma, nunca duplica).
 */
export const FamilyEarlyExitRequestSchema = z.strictObject({
  operationId: id,
  orderId: id,
  componentId: id,
  reason: z.string().trim().min(3).max(300),
})
export type FamilyEarlyExitRequest = z.infer<typeof FamilyEarlyExitRequestSchema>

/** Memória de cálculo de UM componente (a mesma de `refundUnusedDays`, gravada como saiu). */
export const FamilyRefundMemorySchema = z.strictObject({
  kind: z.literal('unused_days'),
  timeZone: z.literal('America/Sao_Paulo'),
  paidCents: CentsSchema,
  alreadyRefundedCents: CentsSchema,
  purchasedStart: InstantSchema,
  purchasedEnd: InstantSchema,
  exitAt: InstantSchema,
  purchasedDays: z.number().int().min(1),
  unusedDays: z.number().int().min(0),
  proportionalCents: CentsSchema,
  refundCents: CentsSchema,
})

export const FAMILY_EARLY_EXIT_STATES = [
  /** O Members ainda não confirmou o encerramento. */
  'requested',
  /** Encerrado; ao menos uma devolução ainda sem liquidação confirmada. */
  'refunding',
  /** Encerrado e cada devolução liquidada (ou nada a devolver). */
  'completed',
  /** Nada vigente deste componente na hora da saída. */
  'not_active',
  /** Encerrado, mas alguma devolução precisa da equipe financeira. */
  'needs_review',
] as const
export type FamilyEarlyExitState = (typeof FAMILY_EARLY_EXIT_STATES)[number]
export const FAMILY_EARLY_EXIT_REFUND_STATES = [
  'nothing_to_refund',
  'pending',
  'succeeded',
  'rejected',
  'needs_review',
] as const

export const FamilyEarlyExitLineSchema = z.strictObject({
  sourceId: id,
  role: z.enum(['base', 'extra']),
  orderId: id.nullable(),
  componentId: id.nullable(),
  paymentId: id.nullable(),
  memory: FamilyRefundMemorySchema.nullable(),
  refundCents: CentsSchema,
  refundState: z.enum(FAMILY_EARLY_EXIT_REFUND_STATES),
  providerStatus: z.string().min(1).max(200).nullable(),
  /** Por que a equipe precisa olhar (sem pagamento conferível, cartão, recusa do provedor). */
  note: z.string().min(1).max(300).nullable(),
})
export type FamilyEarlyExitLine = z.infer<typeof FamilyEarlyExitLineSchema>

export const FamilyEarlyExitViewSchema = z.strictObject({
  operationId: id,
  familyId: id,
  orderId: id,
  componentId: id,
  actorId: z.string().min(1).max(200),
  reason: z.string().min(1).max(300),
  endsAt: InstantSchema,
  state: z.enum(FAMILY_EARLY_EXIT_STATES),
  note: z.string().min(1).max(300).nullable(),
  lines: z.array(FamilyEarlyExitLineSchema).max(LICENSE_EARLY_END_MAX_SOURCES),
  createdAt: InstantSchema,
  updatedAt: InstantSchema,
})
export type FamilyEarlyExitView = z.infer<typeof FamilyEarlyExitViewSchema>

/** Componente anual entregue e vigente que a equipe pode encerrar, com a prévia de hoje. */
export const FamilyEarlyExitCandidateSchema = z.strictObject({
  orderId: id,
  componentId: id,
  role: z.enum(['base', 'extra']),
  title: z.string().min(1).max(200),
  periodStartsAt: InstantSchema,
  periodEndsAt: InstantSchema,
  paidCents: CentsSchema,
  /** Devolução se a saída fosse agora; `null` sem pagamento conferível. */
  preview: FamilyRefundMemorySchema.nullable(),
})
export type FamilyEarlyExitCandidate = z.infer<typeof FamilyEarlyExitCandidateSchema>
/**
 * Uma devolução de oficina da família, para a equipe: a da turma cancelada por não formar ou a da
 * desistência da turma exclusiva. `review` = a equipe financeira precisa agir (o cartão não tem
 * devolução parcial automática; pagamento sem id; recusa do provedor): o estorno é feito no Admin.
 */
export const FamilyWorkshopRefundViewSchema = z.strictObject({
  kind: z.enum(['cancellation', 'withdrawal']),
  orderId: id,
  componentId: id,
  cohortId: id,
  state: z.enum(['requested', 'refunding', 'refunded', 'review']),
  totalCents: CentsSchema,
  refundedCents: CentsSchema,
  paymentIds: z.array(z.string().min(1).max(200)).max(20),
  note: z.string().min(1).max(300).nullable(),
  updatedAt: InstantSchema,
})
export type FamilyWorkshopRefundView = z.infer<typeof FamilyWorkshopRefundViewSchema>

export const FamilyEarlyExitOverviewSchema = z.strictObject({
  candidates: z.array(FamilyEarlyExitCandidateSchema).max(200),
  exits: z.array(FamilyEarlyExitViewSchema).max(200),
  /** As devoluções de oficina da família (turma cancelada e desistência da turma exclusiva). */
  workshopRefunds: z.array(FamilyWorkshopRefundViewSchema).max(200).optional(),
})
export type FamilyEarlyExitOverview = z.infer<typeof FamilyEarlyExitOverviewSchema>

/**
 * Período da licença de um componente. Avulso conta da confirmação do financiamento;
 * recorrente usa o período verificado pelo Payments (nunca estimado aqui); o coterminal termina
 * com o principal; a oficina não abre licença por período (ingresso é da P1-16).
 */
export function componentPeriod(
  component: PurchasedOfferComponent,
  fundedAt: string,
  verifiedCycle: Readonly<{ startsAt: string; endsAt: string }> | null,
): LicensePeriod | null {
  const acquisition = component.acquisition
  if (acquisition.kind === 'scheduled_license')
    return { startsAt: acquisition.startsAt, endsAt: acquisition.endsAt }
  if (acquisition.kind === 'renew_license')
    return { startsAt: acquisition.acquiredStartsAt, endsAt: acquisition.acquiredEndsAt }
  const duration = component.duration
  switch (duration.kind) {
    case 'calendar_months':
      return { startsAt: fundedAt, endsAt: addCalendarMonths(fundedAt, duration.months) }
    case 'billing_cycle':
      return verifiedCycle
        ? { startsAt: verifiedCycle.startsAt, endsAt: verifiedCycle.endsAt }
        : null
    case 'co_termed':
      return Date.parse(duration.endsAt) > Date.parse(fundedAt)
        ? { startsAt: fundedAt, endsAt: duration.endsAt }
        : null
    case 'workshop_occurrences':
      return null
  }
}

/** Same local day/time N contractual months later; serialize the resulting instant in UTC. */
export function addCalendarMonths(instant: string, months: number): string {
  return addSaoPauloCalendarMonths(new Date(instant), months).toISOString()
}

export type FundingGroups = Readonly<{
  /** Uma assinatura por acordo recorrente compatível (mesmo acordo e frequência). */
  recurring: readonly Readonly<{
    agreementRef: string
    intervalMonths: number
    componentIds: readonly string[]
    amountCents: number
  }>[]
  /** Componentes avulsos (anual, oficina) numa cobrança única, depois do crédito. */
  oneTime: readonly Readonly<{ componentId: string; amountCents: number }>[]
}>

/**
 * Agrupa o financiamento: recorrência só junta componentes do mesmo acordo e frequência; anual e
 * oficina nunca entram no recorrente. Valores do snapshot (líquidos), sem reler catálogo.
 */
export function fundingGroups(components: readonly PurchasedOfferComponent[]): FundingGroups {
  const recurring = new Map<
    string,
    { agreementRef: string; intervalMonths: number; componentIds: string[]; amountCents: number }
  >()
  const oneTime: { componentId: string; amountCents: number }[] = []
  for (const component of components) {
    if (component.duration.kind === 'billing_cycle' && component.billingAgreementRef) {
      const key = `${component.billingAgreementRef}:${component.duration.intervalMonths}`
      const group = recurring.get(key) ?? {
        agreementRef: component.billingAgreementRef,
        intervalMonths: component.duration.intervalMonths,
        componentIds: [],
        amountCents: 0,
      }
      group.componentIds.push(component.id)
      group.amountCents += component.netCents
      recurring.set(key, group)
    } else oneTime.push({ componentId: component.id, amountCents: component.netCents })
  }
  return { recurring: [...recurring.values()], oneTime }
}

export class CreditAllocationError extends Error {
  readonly code = 'CREDIT_NOT_APPLICABLE'
}

/**
 * Aplica crédito ao preço cotado, só nos componentes avulsos e na ordem das linhas. O preço é o do
 * catálogo; o crédito é financiamento. Recorrente com crédito é da troca de plano (P1-06).
 */
export function applyCreditToQuote(
  quote: PricingQuoteSnapshot,
  oneTimeComponentIds: ReadonlySet<string>,
  creditCents: number,
): PricingQuoteSnapshot {
  if (!Number.isSafeInteger(creditCents) || creditCents < 0)
    throw new CreditAllocationError('Crédito inválido.')
  let remaining = creditCents
  const lines = quote.lines.map((line) => {
    if (!oneTimeComponentIds.has(line.componentId) || remaining === 0)
      return { ...line, creditAppliedCents: 0, newMoneyCents: line.netCents }
    const applied = Math.min(remaining, line.netCents)
    remaining -= applied
    return { ...line, creditAppliedCents: applied, newMoneyCents: line.netCents - applied }
  })
  if (remaining > 0)
    throw new CreditAllocationError('O crédito passa do valor dos componentes avulsos.')
  return PricingQuoteSnapshotSchema.parse({
    ...quote,
    lines,
    appliedCreditCents: creditCents,
    newMoneyChargedCents: quote.saleTotalCents - creditCents,
  })
}

/**
 * Crédito do curso avulso (proposta Família, "Regra proposta do crédito"; tabela
 * `standalone_course_credit.cap = first_base_before_extras`): abate só a linha da base, depois do
 * cupom, e nunca extras, bibliotecas ou oficinas. Na base mensal o crédito vale só para o PRIMEIRO
 * ciclo (`newMoneyCents` da linha é a primeira cobrança; os ciclos seguintes cobram o preço
 * integral); na base de 12 meses é o próprio pagamento único e pode zerá-lo. O valor já vem
 * decidido por `familyCourseCredit`; aqui só se aloca, sem mudar preço.
 */
export function applyCourseCreditToBase(
  quote: PricingQuoteSnapshot,
  baseComponentId: string,
  creditCents: number,
): PricingQuoteSnapshot {
  if (!Number.isSafeInteger(creditCents) || creditCents < 0)
    throw new CreditAllocationError('Crédito inválido.')
  const base = quote.lines.find((line) => line.componentId === baseComponentId)
  if (!base) throw new CreditAllocationError('A base da assinatura não está na cotação.')
  if (creditCents > base.netCents)
    throw new CreditAllocationError('O crédito do curso passa do valor da base.')
  const lines = quote.lines.map((line) =>
    line.componentId === baseComponentId
      ? { ...line, creditAppliedCents: creditCents, newMoneyCents: line.netCents - creditCents }
      : { ...line, creditAppliedCents: 0, newMoneyCents: line.netCents },
  )
  return PricingQuoteSnapshotSchema.parse({
    ...quote,
    lines,
    appliedCreditCents: creditCents,
    newMoneyChargedCents: quote.saleTotalCents - creditCents,
  })
}

const LEARNING_ACTIONS = ['start', 'continue', 'edit', 'execute', 'read', 'export'] as const
const FREE_TOOLS = ['studio', 'pinta', 'molda', 'pensa'] as const
type ResourceAccessDelivery = Extract<
  PurchasedOfferComponent['delivery'],
  { kind: 'resource_access' }
>

export class BenefitDeliveryError extends Error {
  readonly code = 'BENEFIT_NOT_DELIVERABLE'
}

/**
 * Entrega congelada de um componente cotado, a partir dos benefícios da oferta (nunca do catálogo
 * atual): plano familiar = Jornada + ferramentas livres (+ jogo no direto) para N perfis;
 * biblioteca = só a biblioteca publicada (id da P1-10); jogo ou ferramentas avulsos = só eles por
 * perfil. Perfil extra amplia o plano principal do mesmo pedido ou a base vigente
 * (`existing_family_license`), sempre por `family_profile_extension`.
 */
export function benefitDelivery(
  input: Readonly<{
    benefits: FamilyOfferBenefits
    quantity: number
    libraryId: string | null
    parentComponentId: string | null
    /** Base familiar vigente que a criança extra amplia (proposta Família: mesmo término). */
    existingLicense?: Readonly<{ licenseId: string; licenseVersion: number }> | null
  }>,
): PurchasedOfferComponent['delivery'] {
  const { benefits, quantity } = input
  if (benefits.additionalProfileCapacity > 0) {
    const existing = input.existingLicense ?? null
    if (existing && input.parentComponentId)
      throw new BenefitDeliveryError('Perfil extra com dois planos principais.')
    if (!existing && !input.parentComponentId)
      throw new BenefitDeliveryError('Perfil extra sem plano principal.')
    return {
      kind: 'family_profile_extension',
      parent: existing
        ? {
            kind: 'existing_family_license',
            licenseId: existing.licenseId,
            expectedLicenseVersion: existing.licenseVersion,
          }
        : { kind: 'purchase_component', componentId: input.parentComponentId as string },
      additionalProfiles: benefits.additionalProfileCapacity * quantity,
      allocation: { kind: 'pending_selection' },
    }
  }
  if (benefits.library !== null) {
    if (!input.libraryId) throw new BenefitDeliveryError('Biblioteca ainda não publicada (P1-10).')
    return {
      kind: 'resource_access',
      resources: [
        { kind: 'activity_library', libraryId: input.libraryId, catalogAudience: 'family' },
      ],
      actions: [...LEARNING_ACTIONS],
      profileCapacity: benefits.libraryProfileCapacity * quantity,
    }
  }
  const resources: ResourceAccessDelivery['resources'][number][] = []
  if (benefits.journey) resources.push({ kind: 'journey', audience: 'kids' })
  if (benefits.freeTools) for (const tool of FREE_TOOLS) resources.push({ kind: 'free_tool', tool })
  if (benefits.game) resources.push({ kind: 'arquipelago', worldRef: 'vagalume' })
  if (benefits.digitalCatalog) resources.push({ kind: 'digital_catalog', audience: 'family' })
  if (resources.length === 0)
    throw new BenefitDeliveryError('Componente sem recurso de acesso para entregar.')
  return {
    kind: 'resource_access',
    resources,
    actions: [...LEARNING_ACTIONS],
    profileCapacity:
      benefits.familyProfileCapacity > 0 ? benefits.familyProfileCapacity * quantity : quantity,
  }
}

/** Aprovação humana atual aceita pelo Funnel; não guarda credencial nem é assinatura autossuficiente. */
export const EarlyExitAcceptanceRecordSchema = z
  .strictObject({
    kind: z.literal('family_early_exit_acceptance_v2'),
    command: FamilyEarlyExitRequestSchema,
    familyId: id,
    endsAt: InstantSchema,
    acceptedAt: InstantSchema,
    basis: z.strictObject({
      sourceId: id,
      sourceVersion: VersionSchema,
      fulfillmentOperationId: id,
      componentHash: Sha256Schema,
      period: z.strictObject({ startsAt: InstantSchema, endsAt: InstantSchema }),
    }),
    operator: z.strictObject({
      accountId: id,
      role: z.enum(TEAM_ADMIN_ROLES),
      userVersion: z.number().int().min(0).max(2147483647),
      checkedAt: InstantSchema,
      validUntil: InstantSchema,
      sourceHash: Sha256Schema,
    }),
    recordHash: Sha256Schema,
  })
  .superRefine((record, ctx) => {
    const check = Date.parse(record.operator.checkedAt),
      until = Date.parse(record.operator.validUntil),
      accepted = Date.parse(record.acceptedAt),
      end = Date.parse(record.endsAt),
      start = Date.parse(record.basis.period.startsAt),
      paidEnd = Date.parse(record.basis.period.endsAt)
    if (
      ![check, until, accepted, end, start, paidEnd].every(Number.isFinite) ||
      until <= check ||
      until > check + 2000 ||
      accepted < check ||
      accepted >= until ||
      end < check ||
      end > accepted ||
      start >= end ||
      end >= paidEnd
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Aceite ou período da saída fora da conferência original.',
      })
  })
export type EarlyExitAcceptanceRecord = z.infer<typeof EarlyExitAcceptanceRecordSchema>
export function canonicalEarlyExitAcceptance(record: EarlyExitAcceptanceRecord): string {
  return JSON.stringify([
    record.kind,
    record.command,
    record.familyId,
    record.endsAt,
    record.acceptedAt,
    record.basis,
    record.operator,
  ])
}
/** Metadados novos fora do hash financeiro V1: recibos Members já aceitos continuam repetíveis. */
export const AuthorizedLicenseEarlyEndV2Schema = z.strictObject({
  protocol: z.literal('family_early_exit_v2'),
  command: LicenseEarlyEndCommandSchema,
  acceptanceHash: Sha256Schema,
})
export type AuthorizedLicenseEarlyEndV2 = z.infer<typeof AuthorizedLicenseEarlyEndV2Schema>
const EarlyExitReadWindowSchema = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .superRefine((window, ctx) => {
    const start = Date.parse(window.checkedAt),
      until = Date.parse(window.validUntil)
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(until) ||
      until <= start ||
      until > start + 2000
    )
      ctx.addIssue({ code: 'custom', message: 'Janela original inválida.' })
  })
export const EarlyExitIntentReadRequestSchema = z.strictObject({
  purpose: z.literal('family_early_exit_intent_v2'),
  nonce: id,
  delivery: AuthorizedLicenseEarlyEndV2Schema,
  window: EarlyExitReadWindowSchema,
})
export type EarlyExitIntentReadRequest = z.infer<typeof EarlyExitIntentReadRequestSchema>
export const EarlyExitIntentSourceSchema = z
  .strictObject({
    source: z.literal('funnel-family-early-exit-intent-v2'),
    request: EarlyExitIntentReadRequestSchema,
    decision: z.discriminatedUnion('state', [
      z.strictObject({ state: z.literal('accepted'), record: EarlyExitAcceptanceRecordSchema }),
      z.strictObject({
        state: z.literal('unqualified'),
        reason: z.enum(['not_found', 'acceptance_required', 'command_mismatch']),
      }),
    ]),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((source, ctx) => {
    const checked = Date.parse(source.checkedAt),
      until = Date.parse(source.validUntil),
      original = source.request.window
    if (
      checked < Date.parse(original.checkedAt) ||
      until > Date.parse(original.validUntil) ||
      until <= checked ||
      until > checked + 2000
    )
      ctx.addIssue({ code: 'custom', message: 'Fonte fora da janela original.' })
    if (source.decision.state === 'accepted') {
      const record = source.decision.record,
        delivery = source.request.delivery,
        command = delivery.command
      if (
        Date.parse(record.acceptedAt) > checked ||
        record.recordHash !== delivery.acceptanceHash ||
        record.command.operationId !== command.operationId ||
        record.command.orderId !== command.orderId ||
        record.command.componentId !== command.componentId ||
        record.endsAt !== command.endsAt
      )
        ctx.addIssue({ code: 'custom', message: 'Intenção aceita divergente da entrega.' })
    }
  })
export type EarlyExitIntentSource = z.infer<typeof EarlyExitIntentSourceSchema>
export function canonicalEarlyExitIntentSource(
  source: Omit<EarlyExitIntentSource, 'snapshotHash'>,
): string {
  return JSON.stringify([
    source.source,
    source.request,
    source.decision,
    source.checkedAt,
    source.validUntil,
  ])
}
