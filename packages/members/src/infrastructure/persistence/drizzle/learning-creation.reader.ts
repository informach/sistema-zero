import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CreationTool } from '../../../domain/creations/creation'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LearningCreationReader } from '../../../domain/ports/learning-creation-reader.port'
import { subjectCreationReadSelection } from './creation-source-gate'
import { readCreationRecord } from './creations.repository'
import type { Database } from './db'
import { withLearningStorageRead } from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { readCommittedPintaItem } from './pinta-causal-store'
import { withPrivateLearningStorage } from './private-learning-storage'

/** Leitura por sujeito atestado: conta do criador é proveniência, nunca uma cerca da criança. */
export class DrizzleLearningCreationReader implements LearningCreationReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  get(context: LearningStorageContext, tool: CreationTool, itemId: string) {
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
        // Virada, lote V6: a galeria e a entrega do desenho da aula leem o armazenamento da fonte
        // (o V1 em `legacy` e `frozen`, como hoje; o canônico em `canonical`), na mesma fotografia.
        const owner = learningSubjectCoordinates(identity),
          row = await readCreationRecord(
            tx,
            owner.userId,
            tool,
            itemId,
            learningAudience(identity.kind),
            await subjectCreationReadSelection(tx, identity),
          )
        if (row && row.accountId !== owner.accountId) throw new LearningConflictError()
        return row
      }),
    )
  }
  pintaHead(context: LearningStorageContext, item: { itemId: string; revision: number }) {
    const query = { ...item }
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(this.db, context, this.clock, async (tx, identity) =>
        readCommittedPintaItem(
          tx,
          { ...learningSubjectCoordinates(identity), audience: learningAudience(identity.kind) },
          query,
          'archive',
          await subjectCreationReadSelection(tx, identity),
        ),
      ),
    )
  }
}
