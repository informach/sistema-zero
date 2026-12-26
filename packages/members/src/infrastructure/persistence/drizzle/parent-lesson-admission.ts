import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../../domain/ports/current-learning-actor-authority.port'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import { readCreationSubjectGenerationOn } from './creation-subject-generation-sql'
import type { Database } from './db'
import { withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { hasUnanchoredSubjectHistoryOn } from './unanchored-subject-history'

/**
 * A primeira aula de um curso do Família pode ser o primeiro fato do adulto. Sem a
 * geração do Auth antes desse fato, a gamificação passa a vê-lo como legado.
 * A admissão é independente da conclusão e não concede acesso ao curso.
 */
export function parentLessonAdmission(
  db: Database,
  actors: CurrentLearningActorAuthority,
  clock: () => Date,
) {
  return async (
    actor: Extract<LearningDeliveryActor, { kind: 'adult_account' }>,
    assertLesson: () => number,
  ) => {
    const identity = { kind: 'adult_account' as const, accountId: actor.accountId }
    return withPrivateLearningStorage(async () => {
      assertLesson()
      // O caminho comum não precisa de outra ida ao Auth nem de travas.
      if (
        await readCreationSubjectGenerationOn(db, identity, async () => {
          assertLesson()
        })
      )
        return
      const context = LearningCreationContext.capture(await actors.resolve(actor), clock)
      if (
        context.identity.kind !== 'adult_account' ||
        context.identity.accountId !== actor.accountId ||
        context.authenticatedSessionId !== actor.sessionId
      )
        throw new LearningIdentityUnavailableError()
      assertLesson()
      await withLearningStorageWrite(db, context.storage, clock, async (tx, _, _at, budget) => {
        const beforeSql = async () => {
          assertLesson()
          await budget(context.validUntil)
        }
        // Reconfere sob as travas da conta. Histórico anterior sem origem permanece
        // para revisão explícita, sem alterar o acesso já autorizado às aulas.
        if (await readCreationSubjectGenerationOn(tx, identity, beforeSql)) return
        if (await hasUnanchoredSubjectHistoryOn(tx, identity, beforeSql)) return
        await qualifyCreationSubjectGeneration(tx, context, true, beforeSql, 'learning')
        assertLesson()
      })
    })
  }
}
