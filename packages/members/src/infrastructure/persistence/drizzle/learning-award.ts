import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import type { AwardXpEventInput } from '../../../domain/ports/gamification-repository.port'
import type { Database } from './db'
import { DrizzleGamificationRepository } from './gamification.repository'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O efeito e seu prêmio compartilham os locks, o rollback e a janela original do chamador. */
export async function awardLearningEvents(
  tx: Transaction,
  identity: LearningStorageIdentity,
  events: AwardXpEventInput[],
  at: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  if (!events.length) return null
  return new DrizzleGamificationRepository(tx).awardForSubjectInTransaction(
    tx,
    identity,
    {
      ...learningSubjectCoordinates(identity),
      audience: learningAudience(identity.kind),
      events,
      today: localDateSaoPaulo(at),
      now: at,
      privileged: false,
    },
    beforeSql,
  )
}
