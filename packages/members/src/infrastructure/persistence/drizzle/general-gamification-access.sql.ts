import { AGE_BANDS, rankingVisibleByDefault } from '@sistemazero/core/age-bands'
import {
  CODE_PLAN_OFFER_SLUG_PREFIX,
  CODE_PLAN_PRODUCT_SKU,
  FAMILY_TIER_NEUTRAL_COMMUNITY_REFS,
  FAMILY_TIER_NEUTRAL_PRODUCT_SKUS,
  INSTITUTION_SOURCE_PREFIX,
} from '@sistemazero/core/family-tier'
import {
  and,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  ne,
  notInArray,
  notLike,
  or,
  sql,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { CourseAudience } from '../../../domain/course/course'
import { learnerBandSnapshots } from './learner-band.schema'
import {
  courses,
  entitlements,
  type gamificationProfiles,
  type leagueMembership,
  parentControls,
} from './schema'

function masterAccessType(audience: CourseAudience): 'all_courses' | 'all_kids_courses' {
  return audience === 'adult' ? 'all_courses' : 'all_kids_courses'
}

export function entitlementInAudience(audience: CourseAudience) {
  return and(eq(courses.slug, entitlements.courseRef), eq(courses.audience, audience))
}

/**
 * A coorte do ranking e da liga GERAIS: a matrícula ativa que dá acesso à audiência (curso da
 * audiência ou a chave-mestra dela) E, desde o lote 12 (Famílias e Escolas), a CONTA com o degrau
 * completo (`accountHasFullPlan`). O ranking da escola (lote 32) não passa por aqui.
 * `ignoreFamilyTier` tira só a trava do degrau: é a pergunta "a conta teria acesso a esta vitrine
 * sem a trava?", que escolhe entre `RANKING_NOT_IN_PLAN` e `ACCESS_DENIED`.
 */
export function activeAudienceAccessPredicate(
  audience: CourseAudience,
  now: Date,
  options: { ignoreFamilyTier?: boolean } = {},
) {
  return and(
    eq(entitlements.status, 'active'),
    or(isNull(entitlements.expiresAt), gt(entitlements.expiresAt, now)),
    or(
      and(eq(entitlements.accessType, 'course'), isNotNull(courses.id)),
      eq(entitlements.accessType, masterAccessType(audience)),
    ),
    options.ignoreFamilyTier ? undefined : accountHasFullPlan(entitlements.userId, now),
  )
}

/** Outra leitura da mesma tabela, para a régua do degrau dentro das consultas da coorte. */
export const FULL_PLAN_ALIAS = 'full_plan_entitlements'
export const fullPlanEntitlements = alias(entitlements, FULL_PLAN_ALIAS)

/**
 * ⚠️ ESPELHO SQL de `familyTierOrigin` (`@sistemazero/core/family-tier`): a matrícula conta como
 * "outra" (o degrau fica completo, nada fecha) quando NÃO é paga pela instituição (`sourceId`
 * `institution:...`), NÃO é do plano pelo código (SKU ou oferta do snapshot), NÃO é uma visita
 * neutra ao Mural e NÃO é de um produto neutro pelo SKU (o perfil extra, lote 13). Mudou a régua
 * no core, mude aqui; `tests/db/ranking-sql.test.ts` confere os dois.
 */
export function countsAsOtherEntitlement(t: typeof fullPlanEntitlements) {
  // Só o valor TEXTO conta, como no TypeScript (`typeof snapshot.sku === 'string'`): snapshot
  // antigo com outro tipo (ou um snapshot que nem é objeto) vira '' e a matrícula conta como outra.
  const textField = (field: 'sku' | 'offerSlug') =>
    sql<string>`(case when jsonb_typeof(${t.snapshot} -> ${sql.raw(`'${field}'`)}) = 'string' then ${t.snapshot} ->> ${sql.raw(`'${field}'`)} else '' end)`
  const sku = textField('sku')
  const offerSlug = textField('offerSlug')
  return and(
    notLike(t.sourceId, `${INSTITUTION_SOURCE_PREFIX}%`),
    sql<boolean>`${sku} <> ${CODE_PLAN_PRODUCT_SKU}`,
    sql<boolean>`${offerSlug} <> ${CODE_PLAN_PRODUCT_SKU}`,
    sql<boolean>`${offerSlug} not like ${`${CODE_PLAN_OFFER_SLUG_PREFIX}%`}`,
    or(
      ne(t.accessType, 'community'),
      isNull(t.courseRef),
      notInArray(t.courseRef, [...FAMILY_TIER_NEUTRAL_COMMUNITY_REFS]),
    ),
    // O SKU não-texto vira '' e fica fora da lista: conta como outra, como no TypeScript.
    notInArray(sku, [...FAMILY_TIER_NEUTRAL_PRODUCT_SKUS]),
  )
}

/**
 * A CONTA tem o degrau completo (trava NEGATIVA do lote 12): alguma matrícula ativa que conta
 * como "outra". Só a conta com APENAS matrículas da instituição e/ou do plano pelo código sai da
 * coorte; o perfil do Kids herda o degrau da conta (`gamification_profiles.account_id`).
 */
export function accountHasFullPlan(accountId: typeof entitlements.userId, now: Date) {
  // O alias dentro do `sql` cru sai só com o nome: o FROM escreve a tabela de verdade e o apelido.
  return sql<boolean>`exists (select 1 from ${entitlements} as ${sql.identifier(FULL_PLAN_ALIAS)} where ${and(
    eq(fullPlanEntitlements.userId, accountId),
    eq(fullPlanEntitlements.status, 'active'),
    or(isNull(fullPlanEntitlements.expiresAt), gt(fullPlanEntitlements.expiresAt, now)),
    countsAsOtherEntitlement(fullPlanEntitlements),
  )})`
}

/** As faixas em que a criança aparece no ranking quando os pais não escolheram (fora a Faísca). */
const RANKING_DEFAULT_BANDS = AGE_BANDS.filter((band) => rankingVisibleByDefault(band))

/**
 * O padrão do ranking da criança quando os pais não escolheram: a faixa pela IDADE do retrato
 * (`learner_band_snapshots.age_band`) liga por padrão. Nunca a faixa efetiva: a turma decide com
 * quem a criança disputa, não se ela aparece (decisão de 07/12/2026, proteção do menor). Sem retrato
 * ou sem idade conhecida, desligado. A régua é a mesma de `rankingVisibleByDefault` do core.
 */
export function rankingDefaultOn(
  profileId: typeof gamificationProfiles.userId | typeof leagueMembership.userId,
) {
  return sql<boolean>`(${profileId} in (select ${learnerBandSnapshots.profileId} from ${learnerBandSnapshots} where ${inArray(learnerBandSnapshots.ageBand, RANKING_DEFAULT_BANDS)}))`
}

/**
 * A chave dos pais "Deixar <nome> aparecer no ranking" (lote 12) com o padrão pela faixa da idade
 * (trilhas por faixa, G1; a idade desde 07/12/2026): o perfil Kids aparece no ranking e na liga
 * GERAIS quando os pais ligaram (`ranking = true`) ou, sem escolha (`null` ou sem linha), quando a
 * faixa da idade do retrato guardado liga por padrão (`rankingDefaultOn`); `ranking = false` sempre
 * tira. A regra é a mesma da `parentRankingShown` do core. Só no Kids: o perfil-padrão das contas
 * antigas tem o id da própria conta, e a chave dele não pode tirar o adulto do ranking adulto.
 * Subconsultas sem correlação: as colunas de dentro são de cada tabela, então o nome sem a tabela
 * também se resolve nela.
 */
export function shownInRanking(
  profileId: typeof gamificationProfiles.userId | typeof leagueMembership.userId,
  audience: CourseAudience,
) {
  if (audience !== 'kids') return undefined
  return sql<boolean>`(${profileId} not in (select ${parentControls.userId} from ${parentControls} where ${parentControls.ranking} = false) and (${profileId} in (select ${parentControls.userId} from ${parentControls} where ${parentControls.ranking} = true) or ${rankingDefaultOn(profileId)}))`
}
