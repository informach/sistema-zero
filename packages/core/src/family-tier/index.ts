/**
 * O degrau da família (Famílias e Escolas, lote 12): de que tipo é o acesso de uma CONTA, lido das
 * matrículas ativas dela. No Kids, o perfil herda o degrau da conta responsável.
 *
 * Os três degraus das regras de negócio (REGRAS-DE-NEGOCIO.md, seção 1): só a escola pagando,
 * o plano pelo código (R$ 69,90) e o plano de R$ 97. Arquipélago, ranking geral e Mural dos
 * Criadores são só do plano de R$ 97.
 *
 * ⚠️ A trava é NEGATIVA: as matrículas antigas não ganham chave nova sozinhas, então o que existe
 * hoje continua abrindo tudo o que abria. A régua só FECHA para a conta que tem APENAS matrículas
 * da instituição e/ou do plano pelo código. Qualquer outra matrícula ativa mantém tudo como antes.
 *
 * Função pura, sem banco: o Members lê as matrículas e decide aqui. A coorte do ranking repete a
 * mesma régua em SQL (`gamification.repository.ts` do Members); mudou aqui, mude lá.
 */

/**
 * Prefixo do `sourceId` das matrículas pagas pela instituição. Os lotes 16 (vagas) e 29 (grade)
 * gravam `institution:<id da instituição>:...` (sempre com `sourceKind` `manual`).
 */
export const INSTITUTION_SOURCE_PREFIX = 'institution:'

/**
 * SKU do produto do plano pelo código. O produto nasce no lote 13, no catálogo, com ESTE SKU.
 *
 * ⚠️ O plano é um combo (chave-mestra Kids + Estúdio, Pensa, Pinta e Molda): cada componente vira
 * uma matrícula com o SKU DO COMPONENTE no snapshot (`todos-os-cursos-kids`, `estudio-completo`...),
 * os mesmos do plano de R$ 97. O que identifica o plano em todas elas é a OFERTA: o slug de toda
 * oferta do plano começa por este SKU (`plano-familia-codigo-mensal`, `plano-familia-codigo-6-meses`,
 * na convenção das ofertas da Comunidade). O SKU no snapshot também vale, para um plano sem combo.
 */
export const CODE_PLAN_PRODUCT_SKU = 'plano-familia-codigo'

/** Toda oferta do plano pelo código tem slug igual ao SKU ou começando por `<SKU>-`. */
export const CODE_PLAN_OFFER_SLUG_PREFIX = `${CODE_PLAN_PRODUCT_SKU}-`

/**
 * Matrículas NEUTRAS: não abrem nem fecham nada na régua. São as visitas ao Mural (só ver e jogar,
 * nunca publicar), dadas para sempre no fim do presente e do Desafio de 30 dias. Hoje elas não
 * abrem ranking, Arquipélago nem a publicação no Mural; contadas como "outra matrícula", dariam o
 * degrau completo a quase toda família que já passou pelo presente ou pelo Desafio.
 */
export const FAMILY_TIER_NEUTRAL_COMMUNITY_REFS = [
  'mural-dos-criadores-visitante',
  'adult-mural-dos-criadores-visitante',
] as const

/**
 * SKU do PERFIL EXTRA (lote 13): a assinatura de R$ 39,90 por mês que soma uma criança ao teto da
 * conta (regra 5). O produto não é combo, então toda matrícula dele leva este SKU no snapshot.
 */
export const EXTRA_PROFILE_PRODUCT_SKU = 'perfil-extra'

/**
 * Produtos NEUTROS na régua, pelo SKU do snapshot (lote 13). O perfil extra só soma uma criança ao
 * teto: sozinho ou junto do plano pelo código, ele não abre Arquipélago, ranking geral nem Mural.
 * Contado como "outra matrícula", daria o degrau completo a quem tem o plano pelo código e um
 * terceiro filho.
 */
export const FAMILY_TIER_NEUTRAL_PRODUCT_SKUS = [EXTRA_PROFILE_PRODUCT_SKU] as const

/** SKU do plano de R$ 97 (a Comunidade dos Criadores Kids). */
export const COMMUNITY_KIDS_PRODUCT_SKU = 'comunidade-dos-criadores'

/**
 * O GRUPO DE PLANOS da família (lote 13, regra 1: "nunca dois planos"). A conta compra um produto
 * do grupo por vez, com qualquer oferta dele (mensal, anual, 6 meses): o funil e o mini checkout
 * travam a compra pelo grupo, não pelo produto. O perfil extra não é plano e fica fora. Trocar de
 * plano (cancelar um e assinar o outro) é do lote 15.
 */
export const FAMILY_PLAN_GROUP = 'plano-da-familia'
export type FamilyPlanGroup = typeof FAMILY_PLAN_GROUP

/** Os produtos do grupo, pelo SKU do produto da OFERTA (o combo, nunca o componente). */
export const FAMILY_PLAN_PRODUCT_SKUS = [COMMUNITY_KIDS_PRODUCT_SKU, CODE_PLAN_PRODUCT_SKU] as const
export type FamilyPlanProductSku = (typeof FAMILY_PLAN_PRODUCT_SKUS)[number]

export function isFamilyPlanProductSku(value: unknown): value is FamilyPlanProductSku {
  return (
    typeof value === 'string' && (FAMILY_PLAN_PRODUCT_SKUS as readonly string[]).includes(value)
  )
}

/** O grupo de planos do produto, ou `null` quando o produto não é um plano da família. */
export function familyPlanGroupOf(productSku: string | null | undefined): FamilyPlanGroup | null {
  return typeof productSku === 'string' &&
    (FAMILY_PLAN_PRODUCT_SKUS as readonly string[]).includes(productSku)
    ? FAMILY_PLAN_GROUP
    : null
}

/**
 * O degrau da conta:
 * - `nenhum`: sem matrícula que conte (nenhuma ativa, ou só as neutras);
 * - `instituicao`: só matrículas pagas pela instituição;
 * - `plano-pelo-codigo`: o plano pelo código (com ou sem as da instituição);
 * - `completo`: ao menos uma matrícula ativa de outro tipo (o plano de R$ 97, um curso avulso,
 *   uma ferramenta, um presente, uma cortesia...). Nada fecha.
 *
 * Vale o maior degrau em que a família entrou, sem somar. Os ids viajam nas respostas internas do
 * Members (`familyTier`): id nunca muda; valor novo é acréscimo.
 */
export const FAMILY_TIERS = ['nenhum', 'instituicao', 'plano-pelo-codigo', 'completo'] as const
export type FamilyTier = (typeof FAMILY_TIERS)[number]

export function isFamilyTier(value: unknown): value is FamilyTier {
  return typeof value === 'string' && (FAMILY_TIERS as readonly string[]).includes(value)
}

/** O que a régua lê de cada matrícula ATIVA (quem chama já filtrou status e validade). */
export interface FamilyTierEntitlement {
  /** `accessType` da matrícula (`course`, `all_kids_courses`, `community`...). */
  accessType: string
  /** Origem da concessão (`institution:...`, id do pagamento, `scholarship:...`...). */
  sourceId: string
  /** `courseRef` da matrícula: o slug do curso, ou a chave da comunidade no `community`. */
  courseRef: string | null
  /** SKU do produto congelado no snapshot. */
  productSku: string | null
  /** Slug da oferta congelado no snapshot. */
  offerSlug: string | null
}

/** De onde vem uma matrícula, para a régua. */
export type FamilyTierOrigin = 'instituicao' | 'plano-pelo-codigo' | 'neutra' | 'outra'

export function isInstitutionEntitlementSource(sourceId: string): boolean {
  return sourceId.startsWith(INSTITUTION_SOURCE_PREFIX)
}

export function isCodePlanOfferSlug(offerSlug: string | null): boolean {
  if (!offerSlug) return false
  return offerSlug === CODE_PLAN_PRODUCT_SKU || offerSlug.startsWith(CODE_PLAN_OFFER_SLUG_PREFIX)
}

export function familyTierOrigin(entitlement: FamilyTierEntitlement): FamilyTierOrigin {
  if (isInstitutionEntitlementSource(entitlement.sourceId)) return 'instituicao'
  if (
    entitlement.productSku === CODE_PLAN_PRODUCT_SKU ||
    isCodePlanOfferSlug(entitlement.offerSlug)
  )
    return 'plano-pelo-codigo'
  if (
    entitlement.accessType === 'community' &&
    entitlement.courseRef !== null &&
    (FAMILY_TIER_NEUTRAL_COMMUNITY_REFS as readonly string[]).includes(entitlement.courseRef)
  )
    return 'neutra'
  if (
    entitlement.productSku !== null &&
    (FAMILY_TIER_NEUTRAL_PRODUCT_SKUS as readonly string[]).includes(entitlement.productSku)
  )
    return 'neutra'
  return 'outra'
}

/** O degrau da conta a partir das matrículas ATIVAS dela. */
export function resolveFamilyTier(entitlements: readonly FamilyTierEntitlement[]): FamilyTier {
  let codePlan = false
  let institution = false
  for (const entitlement of entitlements) {
    const origin = familyTierOrigin(entitlement)
    if (origin === 'outra') return 'completo'
    if (origin === 'plano-pelo-codigo') codePlan = true
    else if (origin === 'instituicao') institution = true
  }
  if (codePlan) return 'plano-pelo-codigo'
  if (institution) return 'instituicao'
  return 'nenhum'
}

/**
 * O degrau deixa o Arquipélago, o ranking geral e o Mural dos Criadores como estavam? Só
 * `instituicao` e `plano-pelo-codigo` fecham. `nenhum` também é `true`: sem matrícula, a régua
 * não fecha nada (quem decide é a regra de sempre de cada lugar).
 */
export function isFullPlanTier(tier: FamilyTier): boolean {
  return tier !== 'instituicao' && tier !== 'plano-pelo-codigo'
}

/** O degrau e o `fullPlan` das respostas internas do Members, numa leitura só. */
export interface FamilyTierView {
  familyTier: FamilyTier
  fullPlan: boolean
}

export function familyTierView(entitlements: readonly FamilyTierEntitlement[]): FamilyTierView {
  const familyTier = resolveFamilyTier(entitlements)
  return { familyTier, fullPlan: isFullPlanTier(familyTier) }
}

// ── O plano da família na inscrição pelo código (lote 14) ───────────────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-14-codigo.md` (seções 2.4, 3 e 9.3).

/**
 * A oferta que o mini checkout prepara para a inscrição pelo código: a mensal, com a irmã de 6
 * meses no alternador (as duas nascem no seed do catálogo do lote 13).
 */
export const CODE_PLAN_DEFAULT_OFFER_SLUG = 'plano-familia-codigo-mensal'

/**
 * A oferta é do plano pelo código? Pelo SKU do produto da oferta ou pelo slug (a convenção das
 * ofertas do plano). Só se vende com uma inscrição pagável de instituição (o funil recusa o resto).
 */
export function isCodePlanOffer(offer: { slug: string; product: { sku: string } }): boolean {
  return offer.product.sku === CODE_PLAN_PRODUCT_SKU || isCodePlanOfferSlug(offer.slug)
}

/** O plano da família ativo na conta, ou `unknown` quando a leitura não deixa saber. */
export type ActiveFamilyPlan =
  | { state: 'none' }
  | { state: 'active'; sku: FamilyPlanProductSku }
  | { state: 'unknown' }

/** O `accessType` da chave-mestra da vitrine Kids (todos os cursos Kids). */
const KIDS_MASTER_ACCESS_TYPE = 'all_kids_courses'

/**
 * Itens = as matrículas ATIVAS do `/members/commerce/access`; `offerSkus` = SKU do produto da
 * oferta de cada `offerId` (null = o catálogo não tem). Presente (`kind: 'gift'`) não conta.
 * Comunidade vence o plano pelo código ("vale o maior"); sem plano achado e com oferta não lida
 * (ou `offerSkus` null), `unknown`.
 *
 * Matrícula SEM oferta (a equipe concedeu à mão, `kind: 'manual'` e `offerId: null`) com a
 * chave-mestra Kids (`accessType: 'all_kids_courses'`) conta como o plano completo, a Comunidade.
 * Sem oferta e com outro acesso (um curso avulso), não é plano.
 *
 * Lote 16: o item traz a `origin` do `/members/commerce/access` (`institutionEntitlementOrigin`).
 * Matrícula sem oferta vinda de instituição (`origin` `institution`, a vaga paga pela escola do
 * lote 29, ou `institution-courtesy`) nunca é a Comunidade concedida à mão: não conta como plano.
 * A cortesia tem a oferta do plano pelo código e segue contando pelo SKU da oferta (regra adotada
 * 54: com ela, a família "já tem o plano").
 */
export function activeFamilyPlan(
  items: readonly {
    offerId?: string | null
    kind: string
    accessType?: string | null
    origin?: string | null
  }[],
  offerSkus: ReadonlyMap<string, string | null> | null,
): ActiveFamilyPlan {
  let codePlan = false
  let unknown = false
  for (const item of items) {
    if (item.kind === 'gift') continue
    if (typeof item.offerId !== 'string' || item.offerId === '') {
      if (
        item.accessType === KIDS_MASTER_ACCESS_TYPE &&
        !isInstitutionEntitlementOrigin(item.origin)
      )
        return { state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU }
      continue
    }
    if (offerSkus === null || !offerSkus.has(item.offerId)) {
      unknown = true
      continue
    }
    const sku = offerSkus.get(item.offerId)
    if (sku === COMMUNITY_KIDS_PRODUCT_SKU)
      return { state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU }
    if (sku === CODE_PLAN_PRODUCT_SKU) codePlan = true
  }
  if (codePlan) return { state: 'active', sku: CODE_PLAN_PRODUCT_SKU }
  return unknown ? { state: 'unknown' } : { state: 'none' }
}

// ── A cortesia da instituição e a família pagante pelo código (lote 16) ────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seções 2.1, 3.6, 3.8 e 12.3).

/**
 * O `sourceId` de cada mês da cortesia: `institution:<instituição>:cortesia:<cortesia>:<AAAA-MM>`
 * (regra adotada 48). O mês faz de cada renovação uma concessão nova e idempotente no members, e o
 * prefixo `institution:` deixa a régua do degrau em `instituicao`. São 102 caracteres (o teto do
 * `grant-manual` é 120).
 */
/**
 * Os dias de folga da validade de cada mês da cortesia: ela vale até 00:00 de São Paulo do dia 1º
 * do mês seguinte MAIS estes dias, para a rotina renovar sem corte (regra adotada 47). Nasce aqui
 * porque o `family-plan` (sem `../institutions`) também lê; o `@sistemazero/core/institutions` a
 * reexporta, com a régua da validade (`courtesyAccessUntil`).
 */
export const COURTESY_GRACE_DAYS = 2

export const INSTITUTION_COURTESY_SOURCE_PATTERN =
  /^institution:([0-9a-f-]{36}):cortesia:([0-9a-f-]{36}):(\d{4}-(?:0[1-9]|1[0-2]))$/

const COURTESY_SOURCE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const COURTESY_SOURCE_MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/

/**
 * Monta o `sourceId` da cortesia. Os ids vão em minúsculas (como o Postgres devolve). Id que não é
 * uuid ou mês fora de `AAAA-MM` LANÇA `RangeError`: um `sourceId` torto viraria outra concessão no
 * members.
 */
export function institutionCourtesySourceId(i: {
  institutionId: string
  courtesyId: string
  month: string
}): string {
  const institutionId = i.institutionId.toLowerCase()
  const courtesyId = i.courtesyId.toLowerCase()
  if (
    !COURTESY_SOURCE_UUID.test(institutionId) ||
    !COURTESY_SOURCE_UUID.test(courtesyId) ||
    !COURTESY_SOURCE_MONTH.test(i.month)
  )
    throw new RangeError('Instituição, cortesia ou mês inválido para o sourceId da cortesia.')
  return `${INSTITUTION_SOURCE_PREFIX}${institutionId}:cortesia:${courtesyId}:${i.month}`
}

/** Lê o `sourceId` da cortesia; `null` quando não é uma (inclusive outra origem `institution:`). */
export function parseInstitutionCourtesySourceId(
  sourceId: string,
): { institutionId: string; courtesyId: string; month: string } | null {
  const match = INSTITUTION_COURTESY_SOURCE_PATTERN.exec(sourceId)
  if (match === null) return null
  const [, institutionId, courtesyId, month] = match
  if (institutionId === undefined || courtesyId === undefined || month === undefined) return null
  return { institutionId, courtesyId, month }
}

/**
 * A origem de instituição de uma matrícula, como o `/members/commerce/access` a expõe (`origin`):
 * - `institution-courtesy`: a cortesia (lote 16);
 * - `institution`: outra origem `institution:` (as vagas pagas pela escola, lote 29).
 * Os ids viajam na resposta do members: id nunca muda; valor novo é acréscimo.
 */
export const INSTITUTION_ENTITLEMENT_ORIGINS = ['institution-courtesy', 'institution'] as const
export type InstitutionEntitlementOrigin = (typeof INSTITUTION_ENTITLEMENT_ORIGINS)[number]

/** O valor é uma origem de instituição conhecida? (`null`, ausente e texto estranho: não.) */
export function isInstitutionEntitlementOrigin(
  value: unknown,
): value is InstitutionEntitlementOrigin {
  return (
    typeof value === 'string' &&
    (INSTITUTION_ENTITLEMENT_ORIGINS as readonly string[]).includes(value)
  )
}

/** `institution-courtesy` = cortesia (lote 16); `institution` = outra origem `institution:` (as vagas do lote 29). */
export function institutionEntitlementOrigin(
  sourceId: string,
): InstitutionEntitlementOrigin | null {
  if (INSTITUTION_COURTESY_SOURCE_PATTERN.test(sourceId)) return 'institution-courtesy'
  if (isInstitutionEntitlementSource(sourceId)) return 'institution'
  return null
}

/**
 * As origens (`sourceKind` do members) que contam como PAGAMENTO: a compra avulsa (os 6 meses no
 * Pix) e a assinatura (a mensal, inclusive cancelada até o fim do mês pago e em atraso dentro da
 * carência: quem chama já filtrou a matrícula ATIVA). `manual` fica fora: a cortesia, o presente e
 * o plano liberado à mão pela equipe.
 */
const PAID_CODE_PLAN_SOURCE_KINDS: readonly string[] = ['payment', 'subscription']

/**
 * A matrícula conta como pagamento do plano pelo código (2.1)? Espelho SQL no members.
 *
 * Paga (`sourceKind` `payment` ou `subscription`), do plano pelo código pela OFERTA congelada
 * (`isCodePlanOfferSlug`, só quando o slug é texto: quem lê o snapshot passa `null` quando o valor
 * não é texto, a régua do lote 12) e que não vem de instituição (`sourceId` sem `institution:`).
 * Não contam a Comunidade, a cortesia, o presente (`manual` com `scholarship:`) nem o plano
 * liberado à mão. Quem chama já filtrou status e validade (a matrícula ATIVA).
 */
export function isPaidCodePlanEntitlement(e: {
  sourceKind: string
  sourceId: string
  offerSlug: string | null
}): boolean {
  return (
    PAID_CODE_PLAN_SOURCE_KINDS.includes(e.sourceKind) &&
    !isInstitutionEntitlementSource(e.sourceId) &&
    typeof e.offerSlug === 'string' &&
    isCodePlanOfferSlug(e.offerSlug)
  )
}
