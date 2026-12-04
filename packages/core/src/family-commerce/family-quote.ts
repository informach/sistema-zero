import { z } from 'zod'
import { ActivityLibrarySlugSchema } from '../activity-library/materials'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { addSaoPauloCalendarMonths, saoPauloDayKey } from '../time/sao-paulo'
import { type FamilyOfferBenefits, FamilyOfferBenefitsSchema } from './benefits'
import { type PriceUnit, PriceUnitSchema, PricingQuoteSnapshotSchema } from './pricing'
import { contractDaysBetween, ProrationMemorySchema } from './proration'
import { FAMILY_SUBSCRIPTION_RULES } from './subscription-rules'

export const CommercialTermsSchema = z
  .strictObject({
    version: PolicyVersionSchema,
    sha256: Sha256Schema,
    documentUrl: z
      .url()
      .refine((url) => new URL(url).protocol === 'https:', 'Termos exigem HTTPS.'),
  })
  .readonly()

/** Versão das regras de elegibilidade aplicadas pelo Catalog ao emitir a cotação. */
export const FAMILY_QUOTE_ELIGIBILITY_POLICY = 'family-quote-eligibility-v1'
/** Aumento de preço na renovação recorrente exige aviso e novo aceite (capítulo 09). */
export const FAMILY_PRICE_INCREASE_NOTICE_DAYS = 30
/** Tolerância de relógio entre o checkout que mede a cobertura e o Catalog que cota. */
export const FAMILY_COVERAGE_CLOCK_SKEW_SECONDS = 30

const profileCount = z.number().int().min(0).max(100_000)

/**
 * Plano base comprado pela família, com o período que está valendo agora (proposta Família:
 * a criança extra acompanha a periodicidade e o término da base). Vem das fontes de compra do
 * Members; plano de parceria ou legado não tem base e não recebe criança extra por aqui.
 */
export const FamilyPlanBaseSchema = z
  .strictObject({
    licenseId: IdentityUuidSchema,
    licenseVersion: VersionSchema,
    pricingMode: z.enum(['one_time', 'subscription']),
    periodStart: InstantSchema,
    periodEnd: InstantSchema,
    /** Crianças extras já ligadas a esta base no período atual. */
    extraProfiles: profileCount,
    /**
     * O período seguinte desta base já foi contratado (renovação do plano de 12 meses com novo
     * aceite). Ausente nos documentos antigos: quem renova exige `false` explícito.
     */
    renewed: z.boolean().optional(),
  })
  .refine(
    (base) => Date.parse(base.periodEnd) > Date.parse(base.periodStart),
    'Período da base inválido.',
  )
  .readonly()
export type FamilyPlanBase = z.infer<typeof FamilyPlanBaseSchema>
/**
 * Crianças extras por base familiar (proposta Família: "até 3 extras"). O Catalog cobra pelo
 * `max_per_family` da tabela oficial e o Members confere este teto na entrega; um teste do
 * Catalog prova que os dois são iguais.
 */
export const FAMILY_EXTRA_PROFILES_MAX = 3
/** Bibliotecas são livres (P1-10); o teto só limita a cotação, sem lista fixa de tipos. */
export const FAMILY_QUOTE_MAX_LIBRARIES = 20

/** Escopo mínimo de uma cotação persistida; leitura interna sem reservar ou aceitar a compra. */
export const FamilyQuoteLibrarySelectionSchema = z
  .array(ActivityLibrarySlugSchema)
  .max(FAMILY_QUOTE_MAX_LIBRARIES)
  .refine((values) => new Set(values).size === values.length, 'Biblioteca repetida.')
  .readonly()
export const FamilyQuoteScopeRequestSchema = z
  .strictObject({
    quoteId: IdentityUuidSchema,
    checkoutContextId: IdentityUuidSchema,
  })
  .readonly()
export type FamilyQuoteScopeRequest = z.infer<typeof FamilyQuoteScopeRequestSchema>
export const FamilyQuoteLibraryScopeSchema = z
  .strictObject({
    ...FamilyQuoteScopeRequestSchema.unwrap().shape,
    libraries: FamilyQuoteLibrarySelectionSchema,
  })
  .readonly()
export type FamilyQuoteLibraryScope = z.infer<typeof FamilyQuoteLibraryScopeSchema>

/**
 * Cobertura vigente da família, informada pelo checkout interno a partir das fontes
 * de direito (P1-03). O Catalog não mede a cobertura em outro serviço: decide sobre esta prova e
 * a congela na cotação. Nunca vem do navegador.
 */
export const FamilyQuoteCoverageSchema = z
  .strictObject({
    asOf: InstantSchema,
    /** Plano familiar vigente (direto, parceria ou legado) e o que ele já inclui. */
    activeFamilyPlan: z
      .strictObject({
        includesGame: z.boolean(),
        includesFreeTools: z.boolean(),
        /** O plano vigente já cobre todos os cursos e bibliotecas da família. */
        includesDigitalCatalog: z.boolean(),
        /** Ausente nos documentos anteriores; `null` quando o plano não é uma compra direta. */
        base: FamilyPlanBaseSchema.nullable().optional(),
      })
      .readonly()
      .nullable(),
    admittedProfiles: profileCount,
    gameCoveredProfiles: profileCount,
    freeToolsCoveredProfiles: profileCount,
    libraries: z
      .array(
        z
          .strictObject({ library: ActivityLibrarySlugSchema, coveredProfiles: profileCount })
          .readonly(),
      )
      .max(FAMILY_QUOTE_MAX_LIBRARIES)
      .readonly(),
  })
  .superRefine((coverage, ctx) => {
    const covered = [
      coverage.gameCoveredProfiles,
      coverage.freeToolsCoveredProfiles,
      ...coverage.libraries.map((library) => library.coveredProfiles),
    ]
    if (covered.some((count) => count > coverage.admittedProfiles))
      ctx.addIssue({ code: 'custom', message: 'Cobertura acima dos perfis admitidos.' })
    if (
      new Set(coverage.libraries.map((library) => library.library)).size !==
      coverage.libraries.length
    )
      ctx.addIssue({ code: 'custom', path: ['libraries'], message: 'Biblioteca repetida.' })
  })
  .readonly()
export type FamilyQuoteCoverage = z.infer<typeof FamilyQuoteCoverageSchema>

/** Renovação por componente: recorrente renova no mesmo termo; antecipado só por nova compra. */
export const FamilyComponentRenewalSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('automatic_cycle'),
      intervalMonths: z.literal(1),
      terms: CommercialTermsSchema,
      priceIncreaseNoticeDays: z.literal(FAMILY_PRICE_INCREASE_NOTICE_DAYS),
    }),
    z.strictObject({ kind: z.literal('none') }),
  ])
  .readonly()
export type FamilyComponentRenewal = z.infer<typeof FamilyComponentRenewalSchema>

/** A unidade cobrada precisa corresponder aos benefícios congelados da revisão. */
export function unitMatchesBenefits(unit: PriceUnit, benefits: FamilyOfferBenefits): boolean {
  const onlyAddon =
    benefits.familyProfileCapacity === 0 &&
    benefits.additionalProfileCapacity === 0 &&
    benefits.library === null &&
    !benefits.journey
  switch (unit) {
    case 'family_contract':
      return benefits.familyProfileCapacity > 0
    case 'additional_profile':
      return benefits.additionalProfileCapacity > 0
    case 'library_family_license':
      return benefits.library !== null && benefits.libraryProfileCapacity > 0
    case 'game_profile':
      return onlyAddon && benefits.game && !benefits.freeTools
    case 'free_tool_profile':
      return onlyAddon && benefits.freeTools && !benefits.game
    default:
      return false
  }
}

/** Catálogo congela as referências; o aceite do comprador é registrado pelo checkout. */
export const FamilyPricingQuoteSchema = z
  .strictObject({
    checkoutContextId: IdentityUuidSchema,
    snapshot: PricingQuoteSnapshotSchema,
    eligibility: z
      .strictObject({
        policyVersion: z.literal(FAMILY_QUOTE_ELIGIBILITY_POLICY),
        coverage: FamilyQuoteCoverageSchema,
      })
      .readonly(),
    components: z
      .array(
        z
          .strictObject({
            componentId: IdentityUuidSchema,
            priceRevisionId: IdentityUuidSchema,
            productId: IdentityUuidSchema,
            offerId: IdentityUuidSchema,
            offerRevision: VersionSchema,
            priceSourceSha256: Sha256Schema,
            description: z.string().trim().min(1).max(500),
            unit: PriceUnitSchema,
            benefits: FamilyOfferBenefitsSchema,
            /** Destino factual de biblioteca; ausente somente nos documentos históricos. */
            libraryBinding: z
              .strictObject({
                libraryId: IdentityUuidSchema,
                slug: ActivityLibrarySlugSchema,
              })
              .readonly()
              .optional(),
            quantity: z.number().int().min(1).max(100_000),
            /**
             * Criança extra numa base em andamento: entra no contrato da base, termina junto com
             * ela e paga a fração dos dias restantes sobre o período cheio de referência.
             */
            coTerm: z
              .strictObject({
                licenseId: IdentityUuidSchema,
                licenseVersion: VersionSchema,
                proration: ProrationMemorySchema,
              })
              .readonly()
              .optional(),
            /**
             * Renovação do plano de 12 meses com novo aceite (proposta Família): a nova base
             * começa exatamente no fim da base vigente e dura 12 meses.
             */
            renewsLicense: z
              .strictObject({
                licenseId: IdentityUuidSchema,
                licenseVersion: VersionSchema,
                startsAt: InstantSchema,
                endsAt: InstantSchema,
              })
              .readonly()
              .optional(),
            pricingMode: z.enum(['one_time', 'subscription']),
            billingIntervalMonths: z.literal(1).nullable(),
            accessPolicy: z
              .discriminatedUnion('mode', [
                z.strictObject({ mode: z.literal('billing_cycle') }),
                z.strictObject({
                  mode: z.literal('fixed'),
                  months: z.union([z.literal(6), z.literal(12)]),
                }),
              ])
              .readonly(),
            autoRenew: z.boolean(),
            terms: CommercialTermsSchema,
            renewal: FamilyComponentRenewalSchema,
            guaranteeDays: z.number().int().min(0).max(365),
            paymentMethods: z
              .array(z.enum(['pix', 'card']))
              .min(1)
              .max(2)
              .readonly(),
            installmentsMax: z.literal(1),
          })
          .readonly(),
      )
      .min(1)
      .max(100)
      .readonly(),
  })
  .superRefine((quote, ctx) => {
    const lines = new Map(quote.snapshot.lines.map((line) => [line.componentId, line]))
    if (
      quote.components.length !== lines.size ||
      new Set(quote.components.map((component) => component.componentId)).size !==
        quote.components.length
    )
      ctx.addIssue({ code: 'custom', message: 'Componentes não correspondem às linhas cotadas.' })
    if (
      Date.parse(quote.eligibility.coverage.asOf) >
      Date.parse(quote.snapshot.quotedAt) + FAMILY_COVERAGE_CLOCK_SKEW_SECONDS * 1_000
    )
      ctx.addIssue({
        code: 'custom',
        path: ['eligibility'],
        message: 'Cobertura posterior à emissão da cotação.',
      })
    const renewing = quote.components.some((component) => component.renewsLicense)
    for (const component of quote.components) {
      const renewalIssue = renewalProblem(
        component,
        quote.eligibility.coverage,
        quote.snapshot.quotedAt,
      )
      if (renewalIssue)
        ctx.addIssue({ code: 'custom', path: ['components'], message: renewalIssue })
      if (component.libraryBinding && component.libraryBinding.slug !== component.benefits.library)
        ctx.addIssue({
          code: 'custom',
          message: 'Vínculo de biblioteca diferente do benefício cotado.',
        })
      if (
        new Set(component.paymentMethods).size !== component.paymentMethods.length ||
        (component.pricingMode === 'subscription' &&
          (component.paymentMethods.length !== 1 || component.paymentMethods[0] !== 'card'))
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Meios de pagamento incompatíveis com a recorrência.',
        })
      if (lines.get(component.componentId)?.billableQuantity !== component.quantity)
        ctx.addIssue({ code: 'custom', message: 'Quantidade não corresponde à linha cotada.' })
      if (
        (component.pricingMode === 'subscription') !==
          (component.accessPolicy.mode === 'billing_cycle' &&
            component.billingIntervalMonths === 1) ||
        (component.pricingMode === 'one_time' &&
          (component.billingIntervalMonths !== null || component.accessPolicy.mode !== 'fixed'))
      )
        ctx.addIssue({ code: 'custom', message: 'Recorrência e vigência incompatíveis.' })
      const recurring = component.pricingMode === 'subscription'
      if (
        component.autoRenew !== recurring ||
        (component.renewal.kind === 'automatic_cycle') !== recurring
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Renovação automática só existe na assinatura recorrente.',
        })
      if (
        component.renewal.kind === 'automatic_cycle' &&
        (component.renewal.terms.version !== component.terms.version ||
          component.renewal.terms.sha256 !== component.terms.sha256 ||
          component.renewal.terms.documentUrl !== component.terms.documentUrl)
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Renovação recorrente segue os termos aceitos na aquisição.',
        })
      if (!unitMatchesBenefits(component.unit, component.benefits))
        ctx.addIssue({
          code: 'custom',
          message: 'Unidade cobrada incompatível com os benefícios do componente.',
        })
      const coTermIssue = coTermProblem(
        component,
        lines.get(component.componentId),
        quote.eligibility.coverage,
        quote.snapshot.quotedAt,
        renewing,
      )
      if (coTermIssue) ctx.addIssue({ code: 'custom', path: ['components'], message: coTermIssue })
    }
  })
  .readonly()
export type FamilyPricingQuote = z.infer<typeof FamilyPricingQuoteSchema>

type QuoteLine = z.infer<typeof PricingQuoteSnapshotSchema>['lines'][number]
type CoTermCandidate = Readonly<{
  unit: PriceUnit
  pricingMode: 'one_time' | 'subscription'
  coTerm?:
    | Readonly<{
        licenseId: string
        licenseVersion: number
        proration: z.infer<typeof ProrationMemorySchema>
      }>
    | undefined
}>

/**
 * Criança extra com base vigente só existe coterminal, com a memória de cálculo batendo com a
 * linha cotada (bruto = referência, líquido = cobrado, desconto = a diferença) e com a base
 * congelada na mesma cotação. Sem base vigente, o extra acompanha o plano do carrinho.
 */
function coTermProblem(
  component: CoTermCandidate,
  line: QuoteLine | undefined,
  coverage: FamilyQuoteCoverage,
  quotedAt: string,
  renewing: boolean,
): string | null {
  const plan = coverage.activeFamilyPlan
  const coTerm = component.coTerm
  // Na renovação, a criança extra entra no período novo junto com a nova base do carrinho.
  if (renewing)
    return coTerm ? 'Na renovação, a criança extra acompanha o novo período da base.' : null
  if (!coTerm)
    return component.unit === 'additional_profile' && plan
      ? 'Criança extra em plano vigente precisa terminar junto com a base.'
      : null
  const base = plan?.base
  const memory = coTerm.proration
  if (component.unit !== 'additional_profile' || !base || !line)
    return 'Só a criança extra de uma base vigente é coterminal.'
  if (
    base.licenseId !== coTerm.licenseId ||
    base.licenseVersion !== coTerm.licenseVersion ||
    familyBaseOfferMode(base) !== component.pricingMode ||
    Date.parse(base.periodStart) !== Date.parse(memory.referenceStart) ||
    Date.parse(base.periodEnd) !== Date.parse(memory.referenceEnd) ||
    Date.parse(memory.componentStart) !== Date.parse(quotedAt)
  )
    return 'Criança extra fora do período da base cotada.'
  if (
    line.grossCents !== memory.referenceCents ||
    line.netCents !== memory.chargedCents ||
    line.discountCents !== line.grossCents - line.netCents
  )
    return 'Valor proporcional divergente da memória de cálculo.'
  return null
}

/** Meses do plano de 12 meses que a renovação compra. */
export const FAMILY_ANNUAL_RENEWAL_MONTHS = 12

/**
 * A base avulsa vigente é o plano de 12 meses: o período cobre 12 meses civis de São Paulo. A outra
 * base avulsa é o primeiro mês do mensal financiado inteiro pelo crédito do curso (proposta
 * Família, "base R$ 0 ativa por benefício sem pagamento fictício"): um mês, sem acordo recorrente,
 * que não renova com o novo aceite dos 12 meses.
 */
export function familyBaseIsAnnual(base: FamilyPlanBase): boolean {
  if (base.pricingMode !== 'one_time') return false
  const twelve = addSaoPauloCalendarMonths(new Date(base.periodStart), FAMILY_ANNUAL_RENEWAL_MONTHS)
  return saoPauloDayKey(new Date(base.periodEnd)) >= saoPauloDayKey(twelve)
}

/**
 * Forma de pagamento das ofertas que acompanham a base vigente (a criança extra coterminal): a do
 * próprio plano. O mês sem cobrança do mensal é do mensal, então recebe a extra mensal, cobrada
 * pelos dias que faltam do mês e terminando com ele.
 */
export function familyBaseOfferMode(base: FamilyPlanBase): 'one_time' | 'subscription' {
  return familyBaseIsAnnual(base) ? 'one_time' : 'subscription'
}

export type FamilyAnnualRenewal =
  | Readonly<{ state: 'open'; startsAt: string; endsAt: string }>
  /** `opensOn`: o dia civil de São Paulo (AAAA-MM-DD) em que a renovação abre. */
  | Readonly<{ state: 'not_yet'; opensOn: string }>
  | Readonly<{ state: 'not_annual' | 'renewed' | 'ended' }>

/**
 * Renovação do plano de 12 meses (proposta Família: "aviso 30 e 7 dias antes do fim, com novo
 * aceite para renovar"). Abre no primeiro aviso (`annualNoticeDays`, 30 dias civis de São Paulo
 * antes do fim) e fecha no dia do fim. O período novo começa no fim do atual e dura 12 meses;
 * nada renova sozinho. Régua única do Catalog (cotar), do Core (validar) e das telas.
 */
export function familyAnnualRenewal(base: FamilyPlanBase, now: Date | string): FamilyAnnualRenewal {
  if (!familyBaseIsAnnual(base)) return { state: 'not_annual' }
  if (base.renewed !== false) return { state: 'renewed' }
  const nowIso = typeof now === 'string' ? now : now.toISOString()
  const days = contractDaysBetween(nowIso, base.periodEnd)
  if (days === 0 || Date.parse(nowIso) >= Date.parse(base.periodEnd)) return { state: 'ended' }
  const window = Math.max(...FAMILY_SUBSCRIPTION_RULES.annualNoticeDays)
  if (days > window) {
    const [year, month, day] = saoPauloDayKey(new Date(base.periodEnd)).split('-').map(Number)
    const opens = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, (day ?? 1) - window))
    return { state: 'not_yet', opensOn: opens.toISOString().slice(0, 10) }
  }
  return {
    state: 'open',
    startsAt: new Date(base.periodEnd).toISOString(),
    endsAt: addSaoPauloCalendarMonths(
      new Date(base.periodEnd),
      FAMILY_ANNUAL_RENEWAL_MONTHS,
    ).toISOString(),
  }
}

/**
 * Qual aviso do fim do plano de 12 meses é devido agora (`annualNoticeDays`, dias civis de São
 * Paulo até o fim): o menor prazo que já chegou e ainda não foi enviado. Um aviso perdido não é
 * mandado atrasado quando o seguinte já venceu, e nada sai no dia do fim nem depois dele.
 */
export function familyAnnualNoticeDue(input: {
  periodEnd: string
  now: Date | string
  sent: readonly number[]
}): number | null {
  const nowIso = typeof input.now === 'string' ? input.now : input.now.toISOString()
  if (Date.parse(nowIso) >= Date.parse(input.periodEnd)) return null
  const days = contractDaysBetween(nowIso, input.periodEnd)
  if (days === 0) return null
  const due = [...FAMILY_SUBSCRIPTION_RULES.annualNoticeDays]
    .sort((a, b) => a - b)
    .find((notice) => notice >= days)
  if (due === undefined || input.sent.some((notice) => notice <= due)) return null
  return due
}

type RenewalCandidate = Readonly<{
  unit: PriceUnit
  pricingMode: 'one_time' | 'subscription'
  accessPolicy: Readonly<{ mode: 'billing_cycle' } | { mode: 'fixed'; months: 6 | 12 }>
  renewsLicense?:
    | Readonly<{ licenseId: string; licenseVersion: number; startsAt: string; endsAt: string }>
    | undefined
}>

/** A renovação só existe na base de 12 meses, sobre a base congelada e na janela da régua. */
function renewalProblem(
  component: RenewalCandidate,
  coverage: FamilyQuoteCoverage,
  quotedAt: string,
): string | null {
  const renews = component.renewsLicense
  if (!renews) return null
  const base = coverage.activeFamilyPlan?.base
  if (
    component.unit !== 'family_contract' ||
    component.pricingMode !== 'one_time' ||
    component.accessPolicy.mode !== 'fixed' ||
    component.accessPolicy.months !== FAMILY_ANNUAL_RENEWAL_MONTHS ||
    !base ||
    base.licenseId !== renews.licenseId ||
    base.licenseVersion !== renews.licenseVersion
  )
    return 'Só o plano de 12 meses vigente renova com novo aceite.'
  const window = familyAnnualRenewal(base, quotedAt)
  if (
    window.state !== 'open' ||
    Date.parse(window.startsAt) !== Date.parse(renews.startsAt) ||
    Date.parse(window.endsAt) !== Date.parse(renews.endsAt)
  )
    return 'Renovação fora da janela ou do período do plano atual.'
  return null
}

export const FamilyQuoteClaimSchema = z
  .strictObject({
    quoteId: IdentityUuidSchema,
    checkoutContextId: IdentityUuidSchema,
    orderId: IdentityUuidSchema,
    // Reserva do catálogo; o aceite dos termos pela família é um registro próprio do checkout.
    claimedAt: InstantSchema,
  })
  .readonly()
export type FamilyQuoteClaim = z.infer<typeof FamilyQuoteClaimSchema>

/** Projeção pura: só pode ser usada como fonte pelo dono da cotação persistida. */
export function familyQuoteLibraryScope(quote: FamilyPricingQuote): FamilyQuoteLibraryScope {
  return FamilyQuoteLibraryScopeSchema.parse({
    quoteId: quote.snapshot.id,
    checkoutContextId: quote.checkoutContextId,
    libraries: [
      ...new Set(quote.components.flatMap((c) => (c.benefits.library ? [c.benefits.library] : []))),
    ].sort(),
  })
}
