import type { AgeBand } from '@sistemazero/core/age-bands'
import type { FamilyTierView } from '@sistemazero/core/family-tier'
import { parentRankingShown } from '@sistemazero/core/parent-controls'
import type { CourseAudience } from '../../domain/course/course'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import {
  RankingHiddenByParentError,
  RankingNotInPlanError,
} from '../../domain/gamification/gamification.errors'

/** Quem diz o degrau da família da conta (o `AccessCheckService`). */
export interface FamilyTierReader {
  familyTier(accountId: string): Promise<FamilyTierView>
}

export interface FamilyTierRefusalInput {
  familyTier: FamilyTierReader | undefined
  accountId: string
  /**
   * A conta teria acesso a ESTA vitrine sem a trava do degrau? (o
   * `hasActiveAudienceAccess(..., {ignoreFamilyTier: true})` da gamificação)
   */
  wouldHaveAccess: () => Promise<boolean>
}

/**
 * A conta está fora do ranking/liga GERAIS por causa do degrau da família (29/11/2026, Famílias e
 * Escolas, lote 12)? Só quando o degrau não é completo (só matrículas da instituição e/ou do plano
 * pelo código) E a conta teria acesso àquela vitrine sem a trava: a conta do plano pelo código
 * (Kids) pedindo o ranking adulto continua sem matrícula ali, não "fora do plano". Sem o leitor do
 * degrau, ou com alguma leitura fora, responde `false` (o motivo é cortesia da tela).
 */
export async function outsideRankingByFamilyTier(input: FamilyTierRefusalInput): Promise<boolean> {
  if (!input.familyTier) return false
  try {
    if ((await input.familyTier.familyTier(input.accountId)).fullPlan) return false
    return await input.wouldHaveAccess()
  } catch {
    return false
  }
}

/**
 * Por que a conta não entra no ranking/liga GERAIS. A coorte já exclui a conta sem o degrau
 * completo; aqui só se escolhe o MOTIVO da recusa: `RANKING_NOT_IN_PLAN` (a tela da criança mostra
 * um recado neutro, sem "tente de novo") ou o `ACCESS_DENIED` de sempre (sem matrícula na vitrine).
 */
export async function generalRankingRefusal(input: FamilyTierRefusalInput): Promise<Error> {
  return (await outsideRankingByFamilyTier(input))
    ? new RankingNotInPlanError()
    : new AccessDeniedError('Você não tem matrícula ativa nesta vitrine')
}

/** Quem lê as chaves dos pais do perfil (o `ParentControlsService`). */
export interface RankingVisibilityReader {
  forChild(userId: string): Promise<{ readonly ranking: boolean | null }>
}

/**
 * As duas faixas de quem vê o ranking e a liga: a efetiva (`band`: a turma, o piso ou a idade; decide
 * com quem a criança disputa) e a pela IDADE (`ageBand`: decide se ela aparece quando os pais não
 * escolheram, decisão de 07/12/2026). O adulto é Realizador nas duas.
 */
export interface RankingBands {
  readonly band: AgeBand | null
  readonly ageBand: AgeBand | null
}

/** Trilhas por faixa (G1): as faixas de quem vê o ranking e a liga. */
export interface RankingBandReader {
  bandsOf(userId: string, audience: CourseAudience): Promise<RankingBands>
}

/**
 * A chave dos pais "Deixar <nome> aparecer no ranking" (lote 12): desligada, a própria criança
 * recebe `RANKING_HIDDEN_BY_PARENT` no ranking e na liga gerais (a tela mostra um recado neutro);
 * para os outros, a coorte SQL já não a inclui. Só no Kids. Falha ao ler as chaves SOBE (a tela
 * mostra "Placar em pausa" e tenta de novo), como na leitura da gamificação.
 */
export async function assertShownInRanking(
  parentControls: RankingVisibilityReader | undefined,
  userId: string,
  audience: CourseAudience,
  /** A faixa pela IDADE (o padrão quando os pais não escolheram), nunca a efetiva. */
  ageBand: AgeBand | null,
): Promise<void> {
  if (!parentControls || audience !== 'kids') return
  if (!parentRankingShown(await parentControls.forChild(userId), ageBand))
    throw new RankingHiddenByParentError()
}
