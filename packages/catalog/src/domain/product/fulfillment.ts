/**
 * Como a área de membros libera o produto. Estruturado em JSON (coluna `jsonb`)
 * para evoluir sem migração. O catálogo é a fonte da verdade do "o que entregar";
 * a área de membros consome isto para liberar o acesso.
 *
 * Decisão (06/2026): a entrega é EXCLUSIVAMENTE via área de membros —
 * `course` libera UM curso (`courseRef` = slug), `all_courses` é a chave-mestra
 * ADULTA e `all_kids_courses` a chave-mestra KIDS (cada uma cobre todos os cursos
 * publicados da SUA audiência, atuais E futuros; a checagem no members vira "chave
 * do curso OU chave-mestra da audiência ativa"). Os antigos `download`/`external`/
 * `none` + `assets` foram removidos do cadastro (entregas mortas — criavam
 * acessos invisíveis ao aluno). `community` libera o ACESSO de uma comunidade
 * (`courseRef` = CHAVE da comunidade, casa com `communities[]` do espaço no hub —
 * Fase 2b, ligado ponta a ponta: o members concede o entitlement `community` e o
 * hub gateia `community_gated` por ela).
 */
import type { StudioHostingBenefits } from '@sistemazero/core/multiplayer'
/*
 * Ofertas familiares (`content.commerceModel = 'family_v2'`, fase 1) NÃO usam este manifesto:
 * a entrega vem dos benefícios por componente congelados na cotação (`FamilyPricingQuote`) e
 * é executada pelo checkout/entrega V2 (P1-05). Por isso seus produtos ficam com
 * `fulfillment = null`, `GetOfferService.getEntitlements` e a cotação legada recusam o modelo,
 * e nenhum `accessType` novo é criado aqui para o Members consumir por engano.
 */
export type ReleaseMode = 'immediate' | 'days_after_purchase' | 'fixed_date'

export interface ReleaseRule {
  mode: ReleaseMode
  /** Dias após a compra (quando `mode = days_after_purchase`). */
  days?: number
  /** Data fixa ISO-8601 (quando `mode = fixed_date`). */
  date?: string
}

export type AccessType = 'course' | 'all_courses' | 'all_kids_courses' | 'community'

export interface FulfillmentSpec {
  studioHosting?: StudioHostingBenefits
  /** Tipo de acesso que a área de membros deve conceder. */
  accessType: AccessType
  /**
   * Chave do recurso liberado: SLUG do curso (`accessType = course`) OU a CHAVE da
   * comunidade (`accessType = community` — casa com `communities[]` do espaço no hub).
   * Vazio nas chaves-mestra (`all_courses`/`all_kids_courses`).
   */
  courseRef?: string
  /** Regra de liberação (drip). Default implícito: imediata. ARMAZENADA, ainda não aplicada pelo members. */
  release?: ReleaseRule
}
