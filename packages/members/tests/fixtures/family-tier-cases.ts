import { randomUUID } from 'node:crypto'
import {
  CODE_PLAN_PRODUCT_SKU,
  EXTRA_PROFILE_PRODUCT_SKU,
  type FamilyTier,
  INSTITUTION_SOURCE_PREFIX,
} from '@sistemazero/core/family-tier'
import {
  type GrantEntitlementCommand,
  GrantEntitlementService,
  type GrantResult,
} from '../../src/application/grant-entitlement/grant-entitlement.service'
import { GrantManualEntitlementService } from '../../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import type { Course, CourseAudience } from '../../src/domain/course/course'
import {
  EntitlementAggregate,
  type EntitlementState,
} from '../../src/domain/entitlement/entitlement.aggregate'
import type { PurchasedAccessPolicy } from '../../src/domain/entitlement/entitlement-snapshot'
import type { FulfillmentSpec } from '../../src/domain/entitlement/fulfillment'
import type { ResolvedOffer, ResolvedOfferItem } from '../../src/domain/ports/catalog-gateway.port'
import type { EntitlementRepository } from '../../src/domain/ports/entitlement-repository.port'
import type { IndependentEntitlementGrantWriter } from '../../src/domain/ports/independent-entitlement-grant.port'
import {
  FakeCatalogGateway,
  InMemoryCourseRepository,
  InMemoryEntitlementRepository,
  silentLogger,
} from '../fakes/in-memory'

/**
 * Lote 12 (Famílias e Escolas): TODOS os tipos de matrícula de hoje, gravados pelos MESMOS
 * caminhos de produção (`GrantEntitlementService` da compra e da assinatura, com as ofertas do
 * seed do catálogo, e `GrantManualEntitlementService` da equipe e do presente), mais os casos
 * novos da instituição e do plano pelo código. Usado pelo teste de não regressão
 * (`tests/unit/family-tier-regression.test.ts`) e pelo SQL real da coorte do ranking
 * (`tests/db/ranking-sql.test.ts`).
 *
 * `today` = a coorte do ranking/liga gerais pela régua de ANTES do lote 12 (matrícula ativa de
 * curso da audiência ou a chave-mestra dela). O esperado agora é `today && fullPlan`.
 */
export const FAMILY_TIER_NOW = new Date('2026-11-29T12:00:00.000Z')
const GRANTED_AT = new Date('2026-11-28T12:00:00.000Z')
const DAY = 86_400_000

export interface FamilyTierCase {
  name: string
  /** De onde o tipo de matrícula vem no código ou no catálogo. */
  source: string
  /** `existing` = existe hoje (não pode perder nada); `new` = degraus dos lotes 13, 16 e 29. */
  kind: 'existing' | 'new'
  accountId: string
  /** Todas as matrículas da conta (ativas ou não), como o banco guarda. */
  states: EntitlementState[]
  today: { kids: boolean; adult: boolean }
  tier: FamilyTier
}

/** Os cursos citados pelas ofertas (o join da coorte lê `courses.audience`). */
export const FAMILY_TIER_COURSES: { slug: string; audience: CourseAudience }[] = [
  { slug: 'desafio-primeiro-jogo', audience: 'kids' },
  { slug: 'cade-todo-mundo', audience: 'kids' },
  { slug: 'vilao-em-aliado', audience: 'kids' },
  { slug: 'cade-todo-mundo-adulto', audience: 'adult' },
  { slug: 'desafio-primeiro-jogo-adulto', audience: 'adult' },
]

function course(slug: string, audience: CourseAudience): Course {
  return {
    id: randomUUID(),
    version: 0,
    slug,
    title: slug,
    subtitle: null,
    description: null,
    coverImageUrl: null,
    status: 'published',
    audience,
    level: 'iniciante',
    track: '2d',
    careerSlot: null,
    journeyRole: 'reward',
    sequentialLock: false,
    videoBeforeActivity: false,
    workloadHours: 1,
    modality: 'recorded',
    learner: slug === 'vilao-em-aliado' ? 'parents' : 'child',
    metadata: null,
    createdAt: GRANTED_AT,
    updatedAt: GRANTED_AT,
  }
}

const item = (
  sku: string,
  fulfillment: FulfillmentSpec,
  opts: { primary?: boolean; kind?: string } = {},
): ResolvedOfferItem => ({
  productId: randomUUID(),
  sku,
  name: sku,
  kind: opts.kind ?? 'community',
  isPrimary: opts.primary ?? false,
  fulfillment,
})
const courseItem = (slug: string) =>
  item(slug, { accessType: 'course', courseRef: slug }, { primary: true, kind: 'course' })
const communityItem = (ref: string, kind = 'community') =>
  item(ref, { accessType: 'community', courseRef: ref }, { kind })
const KIDS_TOOLS = ['estudio-completo', 'pensa', 'pinta', 'molda'] as const
const ADULT_TOOLS = ['adult-estudio-completo', 'adult-pinta', 'adult-molda', 'adult-pensa'] as const

/** As ofertas do seed do catálogo (`catalog/scripts/catalog-seed-definitions.ts`) e as novas. */
function offers(): ResolvedOffer[] {
  const offer = (offerSlug: string, items: ResolvedOfferItem[]): ResolvedOffer => ({
    offerId: randomUUID(),
    offerSlug,
    items,
  })
  const kidsCommunity = () => [
    item(
      'todos-os-cursos-kids',
      { accessType: 'all_kids_courses', maxProfiles: 2 },
      { primary: true, kind: 'course' },
    ),
    communityItem('clube-dos-criadores'),
    communityItem('mural-dos-criadores'),
    ...KIDS_TOOLS.map((t) => communityItem(t, 'tool')),
  ]
  const codePlan = () => [
    item(
      'todos-os-cursos-kids',
      { accessType: 'all_kids_courses', maxProfiles: 2 },
      { primary: true, kind: 'course' },
    ),
    ...KIDS_TOOLS.map((t) => communityItem(t, 'tool')),
  ]
  return [
    offer('desafio-primeiro-jogo', [
      courseItem('desafio-primeiro-jogo'),
      communityItem('mural-dos-criadores'),
    ]),
    offer('desafio-primeiro-jogo-30-dias', [
      courseItem('desafio-primeiro-jogo'),
      communityItem('mural-dos-criadores'),
    ]),
    offer('cade-todo-mundo-7-dias', [
      courseItem('cade-todo-mundo'),
      communityItem('mural-dos-criadores'),
    ]),
    offer('cade-todo-mundo-adulto-7-dias', [
      courseItem('cade-todo-mundo-adulto'),
      communityItem('adult-mural-dos-criadores'),
    ]),
    offer('desafio-primeiro-jogo-adulto-30-dias', [
      courseItem('desafio-primeiro-jogo-adulto'),
      communityItem('adult-mural-dos-criadores'),
    ]),
    offer('guia-vilao-em-aliado', [courseItem('vilao-em-aliado')]),
    ...KIDS_TOOLS.map((t) => offer(t, [{ ...communityItem(t, 'tool'), isPrimary: true }])),
    offer('clube-dos-criadores', [{ ...communityItem('clube-dos-criadores'), isPrimary: true }]),
    offer('comunidade-dos-criadores-mensal', kidsCommunity()),
    offer('comunidade-dos-criadores-anual', kidsCommunity()),
    offer('comunidade-dos-criadores-adulto-mensal', [
      item(
        'todos-os-cursos-adultos',
        { accessType: 'all_courses' },
        { primary: true, kind: 'course' },
      ),
      communityItem('adult-clube-dos-criadores'),
      communityItem('adult-mural-dos-criadores'),
      ...ADULT_TOOLS.map((t) => communityItem(t, 'tool')),
    ]),
    // Lote 13: as duas ofertas do plano pelo código seguem a convenção `<SKU>-<período>`.
    offer(`${CODE_PLAN_PRODUCT_SKU}-mensal`, codePlan()),
    offer(`${CODE_PLAN_PRODUCT_SKU}-6-meses`, codePlan()),
    // Lote 13: o perfil extra (o seed do catálogo: produto `service`, chave `perfil-extra`, SOMA 1).
    offer('perfil-extra-mensal', [
      item(
        EXTRA_PROFILE_PRODUCT_SKU,
        { accessType: 'community', courseRef: 'perfil-extra', extraProfiles: 1 },
        { primary: true, kind: 'service' },
      ),
    ]),
  ]
}

type Step = (ctx: {
  accountId: string
  buy: (
    offerRef: string,
    how?: {
      subscription?: { intervalMonths: number }
      accessPolicy?: PurchasedAccessPolicy
      grantedAt?: Date
    },
  ) => Promise<void>
  manual: {
    execute(
      cmd: Parameters<GrantManualEntitlementService['execute']>[0],
    ): ReturnType<GrantManualEntitlementService['execute']>
  }
  entitlements: EntitlementRepository
}) => Promise<unknown>

const fixed = (durationValue: number, durationUnit: 'days' | 'months'): PurchasedAccessPolicy => ({
  mode: 'fixed',
  durationValue,
  durationUnit,
})
const in7Days = new Date(GRANTED_AT.getTime() + 7 * DAY)

/** Presente do referrals (S2S): curso `scholarship:` + o Mural de 7 dias e a visita permanente. */
const gift =
  (courseRef: string, audience: 'kids' | 'adult'): Step =>
  async ({ accountId, manual }) => {
    const sourceId = `scholarship:${randomUUID()}`
    await manual.execute({
      mode: 'course',
      userId: accountId,
      courseRef,
      expiresAt: in7Days,
      sourceId,
      requirePublishedAudience: audience,
    })
    await manual.execute({
      mode: 'mural_trial',
      userId: accountId,
      courseRef,
      sourceId,
      expiresAt: in7Days,
      audience,
    })
  }
const institution: Step = async ({ accountId, manual }) => {
  // Lotes 16 e 29: a chave-mestra Kids paga pela instituição, `institution:<id>:...`.
  await manual.execute({
    mode: 'all_kids_courses',
    userId: accountId,
    sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}:vaga`,
  })
}
const codePlanMonthly: Step = ({ buy }) =>
  buy(`${CODE_PLAN_PRODUCT_SKU}-mensal`, { subscription: { intervalMonths: 1 } })
const kidsCommunityMonthly: Step = ({ buy }) =>
  buy('comunidade-dos-criadores-mensal', { subscription: { intervalMonths: 1 } })
const extraProfileMonthly: Step = ({ buy }) =>
  buy('perfil-extra-mensal', { subscription: { intervalMonths: 1 } })

interface CaseSpec {
  name: string
  source: string
  kind: 'existing' | 'new'
  steps: Step[]
  today: { kids: boolean; adult: boolean }
  tier: FamilyTier
}

const KIDS = { kids: true, adult: false }
const ADULT = { kids: false, adult: true }
const NONE = { kids: false, adult: false }

const SPECS: CaseSpec[] = [
  // ── Compra única (`GrantEntitlementService`, `sourceKind: payment`) ──────────────────────
  {
    name: 'curso avulso vitalício com o Mural de bônus (Desafio do Primeiro Jogo, R$ 37)',
    source: 'catálogo: oferta desafio-primeiro-jogo (lifetime) + item mural-dos-criadores',
    kind: 'existing',
    steps: [({ buy }) => buy('desafio-primeiro-jogo')],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'Desafio de 30 dias (curso + Mural + visita permanente ao Mural)',
    source: 'catálogo: desafio-primeiro-jogo-30-dias (fixed 30 dias); permanentMuralVisitorGrant',
    kind: 'existing',
    steps: [({ buy }) => buy('desafio-primeiro-jogo-30-dias', { accessPolicy: fixed(30, 'days') })],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'Cadê Todo Mundo de 7 dias (curso avulso Kids)',
    source: 'catálogo: cade-todo-mundo-7-dias (fixed 7 dias) + Mural',
    kind: 'existing',
    steps: [({ buy }) => buy('cade-todo-mundo-7-dias', { accessPolicy: fixed(7, 'days') })],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'curso avulso adulto (Cadê adulto de 7 dias)',
    source: 'catálogo: cade-todo-mundo-adulto-7-dias + adult-mural-dos-criadores',
    kind: 'existing',
    steps: [({ buy }) => buy('cade-todo-mundo-adulto-7-dias', { accessPolicy: fixed(7, 'days') })],
    today: ADULT,
    tier: 'completo',
  },
  {
    name: 'Desafio adulto de 30 dias',
    source: 'catálogo: desafio-primeiro-jogo-adulto-30-dias',
    kind: 'existing',
    steps: [
      ({ buy }) => buy('desafio-primeiro-jogo-adulto-30-dias', { accessPolicy: fixed(30, 'days') }),
    ],
    today: ADULT,
    tier: 'completo',
  },
  {
    name: 'curso para pais (guia vendido na área dos pais)',
    source: 'members: curso learner parents (CLAUDE.md, "Oferta de venda do curso para pais")',
    kind: 'existing',
    steps: [({ buy }) => buy('guia-vilao-em-aliado')],
    today: KIDS,
    tier: 'completo',
  },
  ...KIDS_TOOLS.map(
    (tool): CaseSpec => ({
      name: `ferramenta avulsa: ${tool}`,
      source: `catálogo: produto tool ${tool} (community, courseRef = o slug)`,
      kind: 'existing',
      steps: [({ buy }) => buy(tool, { accessPolicy: fixed(12, 'months') })],
      today: NONE,
      tier: 'completo',
    }),
  ),
  {
    name: 'Clube dos Criadores avulso (comunidade)',
    source: 'catálogo: produto community clube-dos-criadores (oferta do painel)',
    kind: 'existing',
    steps: [({ buy }) => buy('clube-dos-criadores')],
    today: NONE,
    tier: 'completo',
  },
  // ── Assinatura (`GrantEntitlementService` com `subscription`) ─────────────────────────────
  {
    name: 'Comunidade dos Criadores Kids mensal (combo + visita permanente)',
    source: 'catálogo: comunidade-dos-criadores-mensal (7 componentes); subscription-visitor',
    kind: 'existing',
    steps: [kidsCommunityMonthly],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'Comunidade dos Criadores Kids anual',
    source: 'catálogo: comunidade-dos-criadores-anual (intervalo 12)',
    kind: 'existing',
    steps: [
      ({ buy }) => buy('comunidade-dos-criadores-anual', { subscription: { intervalMonths: 12 } }),
    ],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'Comunidade dos Criadores adulta (chave-mestra all_courses + ferramentas adultas)',
    source: 'catálogo: comunidade-dos-criadores-adulto-mensal',
    kind: 'existing',
    steps: [
      ({ buy }) =>
        buy('comunidade-dos-criadores-adulto-mensal', { subscription: { intervalMonths: 1 } }),
    ],
    today: ADULT,
    tier: 'completo',
  },
  // ── Concessão manual (`GrantManualEntitlementService`, `sourceKind: manual`) ──────────────
  {
    name: 'chave-mestra adulta pela equipe (all_courses)',
    source: 'GrantManualEntitlementService modo all_courses (Admin)',
    kind: 'existing',
    steps: [({ accountId, manual }) => manual.execute({ mode: 'all_courses', userId: accountId })],
    today: ADULT,
    tier: 'completo',
  },
  {
    name: 'chave-mestra Kids pela equipe (all_kids_courses)',
    source: 'GrantManualEntitlementService modo all_kids_courses (Admin, sourceId manual)',
    kind: 'existing',
    steps: [
      ({ accountId, manual }) => manual.execute({ mode: 'all_kids_courses', userId: accountId }),
    ],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'cortesia de curso pela equipe',
    source: 'GrantManualEntitlementService modo course (Admin)',
    kind: 'existing',
    steps: [
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'course',
          userId: accountId,
          courseRef: 'cade-todo-mundo',
          expiresAt: in7Days,
        }),
    ],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'cortesia de oferta pela equipe (a Comunidade de presente da equipe)',
    source: 'GrantManualEntitlementService modo offer (Admin)',
    kind: 'existing',
    steps: [
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'offer',
          userId: accountId,
          offerRef: 'comunidade-dos-criadores-mensal',
          expiresAt: in7Days,
        }),
    ],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'presente/bolsa Kids (curso scholarship: + Mural de 7 dias + visita permanente)',
    source: 'referrals → grant-manual S2S: modos course e mural_trial (sourceId scholarship:)',
    kind: 'existing',
    steps: [gift('cade-todo-mundo', 'kids')],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'presente da campanha pela oferta (prazo da própria oferta)',
    source: 'grant-manual modo offer com useOfferAccessPolicy (cade-todo-mundo-7-dias)',
    kind: 'existing',
    steps: [
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'offer',
          userId: accountId,
          offerRef: 'cade-todo-mundo-7-dias',
          sourceId: `scholarship:${randomUUID()}`,
          useOfferAccessPolicy: true,
          accessPolicy: fixed(7, 'days'),
          anchorAt: GRANTED_AT,
          audience: 'kids',
        }),
    ],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'presente adulto (curso + Mural adulto de 7 dias)',
    source: 'grant-manual S2S: course + mural_trial com audience adult',
    kind: 'existing',
    steps: [gift('cade-todo-mundo-adulto', 'adult')],
    today: ADULT,
    tier: 'completo',
  },
  {
    name: 'só a visita permanente ao Mural (o presente já acabou)',
    source: 'grant-manual modo mural_visitor (scholarship:): ver e jogar, nunca publicar',
    kind: 'existing',
    steps: [
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'mural_visitor',
          userId: accountId,
          sourceId: `scholarship:${randomUUID()}`,
        }),
    ],
    today: NONE,
    tier: 'nenhum',
  },
  {
    name: 'matrícula legada (accessType download, snapshot antigo)',
    source: 'members: ACCESS_TYPES tolerante de leitura (fulfillment.ts)',
    kind: 'existing',
    steps: [
      async ({ accountId, entitlements }) => {
        const productId = randomUUID()
        await entitlements.save(
          EntitlementAggregate.grant({
            id: randomUUID(),
            userId: accountId,
            productId,
            productKind: 'ebook',
            accessType: 'download',
            courseRef: null,
            offerId: null,
            snapshot: {
              offerId: 'legado',
              offerSlug: 'no-comando-da-ia',
              productId,
              sku: 'no-comando-da-ia',
              name: 'No Comando da IA',
              kind: 'ebook',
              accessType: 'download',
              courseRef: null,
              fulfillment: null,
              resolvedAt: GRANTED_AT.toISOString(),
            },
            sourceKind: 'payment',
            sourceId: randomUUID(),
            grantedAt: GRANTED_AT,
            idempotencyKey: `legado:${randomUUID()}`,
          }),
        )
      },
    ],
    today: NONE,
    tier: 'completo',
  },
  {
    name: 'assinatura da Comunidade vencida (nada ativo)',
    source: 'assinatura com validade passada: fora da régua e da coorte',
    kind: 'existing',
    steps: [
      ({ buy }) =>
        buy('comunidade-dos-criadores-mensal', {
          subscription: { intervalMonths: 1 },
          grantedAt: new Date('2026-09-28T12:00:00.000Z'),
        }),
    ],
    today: NONE,
    tier: 'nenhum',
  },
  // ── Casos novos (lotes 13, 16 e 29) ──────────────────────────────────────────────────────
  {
    name: 'só a instituição pagando (vaga ou grade)',
    source: 'lotes 16 e 29: all_kids_courses com sourceId institution:<id>:...',
    kind: 'new',
    steps: [institution],
    today: KIDS,
    tier: 'instituicao',
  },
  {
    name: 'só o plano pelo código mensal',
    source: 'lote 13: plano-familia-codigo-mensal (combo chave-mestra + ferramentas)',
    kind: 'new',
    steps: [codePlanMonthly],
    today: KIDS,
    tier: 'plano-pelo-codigo',
  },
  {
    name: 'só o plano pelo código de 6 meses (Pix)',
    source: 'lote 13: plano-familia-codigo-6-meses (fixed 6 meses)',
    kind: 'new',
    steps: [
      ({ buy }) => buy(`${CODE_PLAN_PRODUCT_SKU}-6-meses`, { accessPolicy: fixed(6, 'months') }),
    ],
    today: KIDS,
    tier: 'plano-pelo-codigo',
  },
  {
    name: 'cortesia do plano pelo código (a cada 20 famílias pagantes)',
    source: 'regra 3: grant-manual modo offer com a oferta do plano pelo código',
    kind: 'new',
    steps: [
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'offer',
          userId: accountId,
          offerRef: `${CODE_PLAN_PRODUCT_SKU}-mensal`,
          sourceId: `cortesia:${randomUUID()}`,
          expiresAt: new Date(GRANTED_AT.getTime() + 30 * DAY),
        }),
    ],
    today: KIDS,
    tier: 'plano-pelo-codigo',
  },
  {
    name: 'cortesia do lote 16 (institution:<inst>:cortesia:<cortesia>:<mês>)',
    source:
      'lote 16: o institutions libera cada mês pelo grant-manual (oferta do plano pelo código); o prefixo institution: vem primeiro',
    kind: 'new',
    steps: [
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'offer',
          userId: accountId,
          offerRef: `${CODE_PLAN_PRODUCT_SKU}-mensal`,
          sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}:cortesia:${randomUUID()}:2026-06`,
          expiresAt: new Date(GRANTED_AT.getTime() + 30 * DAY),
        }),
    ],
    today: KIDS,
    tier: 'instituicao',
  },
  {
    name: 'instituição + plano pelo código',
    source: 'a família da escola que assina pelo código (vale o maior, sem somar)',
    kind: 'new',
    steps: [institution, codePlanMonthly],
    today: KIDS,
    tier: 'plano-pelo-codigo',
  },
  {
    name: 'instituição + visita permanente ao Mural (a visita é neutra)',
    source: 'família que já ganhou um presente e entrou por uma escola',
    kind: 'new',
    steps: [
      institution,
      ({ accountId, manual }) =>
        manual.execute({
          mode: 'mural_visitor',
          userId: accountId,
          sourceId: `scholarship:${randomUUID()}`,
        }),
    ],
    today: KIDS,
    tier: 'instituicao',
  },
  {
    name: 'instituição + Comunidade de R$ 97 (o plano completo abre)',
    source: 'regra 4.1: quem paga R$ 97 e ganha um código continua nos R$ 97',
    kind: 'new',
    steps: [institution, kidsCommunityMonthly],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'instituição + curso avulso comprado antes (matrícula antiga continua abrindo)',
    source: 'trava negativa: Desafio vitalício + vaga da escola',
    kind: 'new',
    steps: [institution, ({ buy }) => buy('desafio-primeiro-jogo')],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'plano pelo código + Comunidade adulta do responsável (a régua é da conta)',
    source: 'trava negativa pela CONTA: qualquer outra matrícula ativa mantém tudo',
    kind: 'new',
    steps: [
      codePlanMonthly,
      ({ buy }) =>
        buy('comunidade-dos-criadores-adulto-mensal', { subscription: { intervalMonths: 1 } }),
    ],
    today: { kids: true, adult: true },
    tier: 'completo',
  },
  // ── Lote 13: o perfil extra é NEUTRO (soma uma criança e não abre nada) ──────────────────
  {
    name: 'só o perfil extra (sem plano)',
    source: 'lote 13: perfil-extra-mensal (produto service, chave perfil-extra, extraProfiles 1)',
    kind: 'new',
    steps: [extraProfileMonthly],
    today: NONE,
    tier: 'nenhum',
  },
  {
    name: 'plano pelo código + perfil extra (o terceiro filho não abre Arquipélago, ranking nem Mural)',
    source: 'lote 13: regra 5 com o plano pelo código',
    kind: 'new',
    steps: [codePlanMonthly, extraProfileMonthly],
    today: KIDS,
    tier: 'plano-pelo-codigo',
  },
  {
    name: 'instituição + perfil extra',
    source: 'lote 13: o perfil extra não muda o degrau da instituição',
    kind: 'new',
    steps: [institution, extraProfileMonthly],
    today: KIDS,
    tier: 'instituicao',
  },
  {
    name: 'Comunidade de R$ 97 + perfil extra (continua completo)',
    source: 'lote 13: regra 5 com o plano de R$ 97',
    kind: 'new',
    steps: [kidsCommunityMonthly, extraProfileMonthly],
    today: KIDS,
    tier: 'completo',
  },
  {
    name: 'vaga da instituição vencida (nada ativo)',
    source: 'fim do vínculo: a matrícula vence e deixa de contar',
    kind: 'new',
    steps: [
      async ({ accountId, manual }) => {
        // Concedida com validade que já passou em FAMILY_TIER_NOW (12 h depois da concessão).
        await manual.execute({
          mode: 'all_kids_courses',
          userId: accountId,
          sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}:vaga`,
          expiresAt: new Date(GRANTED_AT.getTime() + DAY / 2),
        })
      },
    ],
    today: NONE,
    tier: 'nenhum',
  },
]

/** Monta cada caso numa conta nova, pelos serviços de produção, com o catálogo do seed. */
export async function buildFamilyTierCases(
  options: {
    courseSuffix?: string
    evaluationAt?: Date
    persistence?: {
      entitlements: EntitlementRepository
      grantWriter: IndependentEntitlementGrantWriter
      purchase(cmd: GrantEntitlementCommand, catalog: FakeCatalogGateway): Promise<GrantResult>
    }
  } = {},
): Promise<FamilyTierCase[]> {
  const out: FamilyTierCase[] = []
  const courseRef = (ref: string) => (options.courseSuffix ? `${ref}-${options.courseSuffix}` : ref)
  const shiftDate = (date: Date) =>
    new Date(
      date.getTime() +
        (options.evaluationAt ? options.evaluationAt.getTime() - FAMILY_TIER_NOW.getTime() : 0),
    )
  for (const spec of SPECS) {
    const catalog = new FakeCatalogGateway()
    for (const o of offers())
      catalog.set(o.offerSlug, {
        ...o,
        items: o.items.map((item) => ({
          ...item,
          fulfillment:
            item.fulfillment?.accessType === 'course' && item.fulfillment.courseRef
              ? { ...item.fulfillment, courseRef: courseRef(item.fulfillment.courseRef) }
              : item.fulfillment,
        })),
      })
    const courses = new InMemoryCourseRepository()
    for (const c of FAMILY_TIER_COURSES)
      courses.courses.push({ ...course(c.slug, c.audience), slug: courseRef(c.slug) })
    const entitlements = options.persistence?.entitlements ?? new InMemoryEntitlementRepository()
    const grant = new GrantEntitlementService({
      catalog,
      entitlements,
      graceDays: 3,
      newId: () => randomUUID(),
      logger: silentLogger,
    })
    const manualService = new GrantManualEntitlementService({
      catalog,
      courses,
      entitlements,
      grantWriter: options.persistence?.grantWriter ?? {
        commit: async ({ items }) =>
          (await entitlements.saveMany([...items])) ? 'committed' : 'conflict',
      },
      newId: () => randomUUID(),
      clock: () => shiftDate(GRANTED_AT),
      logger: silentLogger,
    })
    const adminActorId = randomUUID(),
      manual = {
        execute: (input: Parameters<GrantManualEntitlementService['execute']>[0]) => {
          let cmd =
            'courseRef' in input
              ? { ...input, courseRef: courseRef(input.courseRef) }
              : { ...input }
          if ('expiresAt' in cmd && cmd.expiresAt)
            cmd = { ...cmd, expiresAt: shiftDate(cmd.expiresAt) }
          if (cmd.mode === 'offer' && cmd.anchorAt)
            cmd = { ...cmd, anchorAt: shiftDate(cmd.anchorAt) }
          return manualService.execute(cmd, { kind: 'admin', actorId: adminActorId })
        },
      }
    const accountId = randomUUID()
    const buy: Parameters<Step>[0]['buy'] = async (offerRef, how = {}) => {
      const cmd: GrantEntitlementCommand = {
        userId: accountId,
        offerRef,
        paymentId: randomUUID(),
        grantedAt: shiftDate(how.grantedAt ?? GRANTED_AT),
        ...(how.subscription
          ? { subscription: { subscriptionId: randomUUID(), ...how.subscription } }
          : {}),
        ...(how.accessPolicy ? { accessPolicy: how.accessPolicy } : {}),
      }
      const result = await (options.persistence
        ? options.persistence.purchase(cmd, catalog)
        : grant.execute(cmd))
      if (!result.offerFound || result.granted === 0)
        throw new Error(`a oferta ${offerRef} não concedeu nada`)
    }
    for (const step of spec.steps) await step({ accountId, buy, manual, entitlements })
    const states = (await entitlements.listByUserId(accountId)).map((e) => e.toSnapshot())
    if (states.length === 0) throw new Error(`o caso "${spec.name}" não gravou matrícula`)
    out.push({
      name: spec.name,
      source: spec.source,
      kind: spec.kind,
      accountId,
      states,
      today: spec.today,
      tier: spec.tier,
    })
  }
  return out
}
