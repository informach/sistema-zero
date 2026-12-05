import { resolveActivityStudioObjective } from '@sistemazero/core/activity-library'
import type { DrizzleActivityLibraryRepository } from '../../infrastructure/persistence/drizzle/activity-library.repository'
import type { ActivityRuleSource } from './activity-attempt.service'

/**
 * Regra executável do `native_check` (P1-11 F3): o `ruleRef` `studio-objective:<id>` aponta para
 * um objetivo do Estúdio guardado na variante da revisão FIXADA pela tentativa. Lida sempre da
 * revisão salva (nunca do conteúdo vigente nem do navegador); a régua de associação é do Core.
 * Revisão antiga sem objetivo resolve `null`, que a conferência trata como indisponível.
 */
export class PinnedRevisionActivityRules implements ActivityRuleSource {
  constructor(private readonly library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>) {}

  async resolve(
    input: Readonly<{
      revisionId: string
      variantId: string
      criterionId: string
      ruleRef: string
    }>,
  ) {
    const pinned = await this.library.pinnedRevision(input.revisionId)
    if (!pinned) return null
    return resolveActivityStudioObjective(pinned.content, input)
  }
}
