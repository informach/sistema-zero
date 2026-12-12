import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningStorageContext,
  learningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq, inArray } from 'drizzle-orm'
import type { SubmissionBlockKind } from '../../../domain/course/lesson-block'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type {
  LearningLessonDraftReader,
  LessonDraftTool,
} from '../../../domain/ports/learning-lesson-draft-reader.port'
import { readCreationDraftStateRows } from './creation-draft-state-store'
import { subjectCreationReadSelection } from './creation-source-gate'
import type { Database } from './db'
import { withLearningLessonRead } from './learning-lesson-context'
import { learningAudience } from './learning-subject-coordinates'
import { activeLessonBlocks as lessonBlocks } from './schema'

const blockKind: Record<LessonDraftTool, SubmissionBlockKind | 'pensa'> = {
  'lesson-studio': 'studio',
  'lesson-pinta': 'pinta',
  'lesson-molda': 'molda',
  'lesson-pensa': 'pensa',
}

export class DrizzleLearningLessonDraftReader implements LearningLessonDraftReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(
    context: LearningStorageContext,
    lessonId: string,
    tool: LessonDraftTool,
    blockIds: readonly string[],
    options: { schoolProfile?: 'canonical' | 'legacy' } = {},
  ) {
    const requested = [...new Set(blockIds.map((id) => IdentityUuidSchema.parse(id)))],
      audience = learningAudience(learningStorageIdentity(context).kind)
    return withLearningLessonRead(
      this.db,
      context,
      lessonId,
      this.clock,
      async (tx, owner, metadata) => {
        if (!requested.length) return []
        const blocks = await tx
          .select({ id: lessonBlocks.id })
          .from(lessonBlocks)
          .where(
            and(
              eq(lessonBlocks.lessonId, lessonId),
              eq(lessonBlocks.kind, blockKind[tool]),
              inArray(lessonBlocks.id, requested),
            ),
          )
        if (blocks.length !== requested.length) throw new LearningConflictError()
        // Virada, lote V5: o V1 em `legacy` e `frozen` (como hoje); em `canonical`, o canônico da
        // família e do adulto.
        const rows = await readCreationDraftStateRows(
          tx,
          owner.userId,
          tool,
          blocks.map((block) => block.id),
          audience,
          // Lote V6: a verificação de projeto lê o canônico do perfil da escola; a guarda do envio
          // antigo do Pinta pede a régua antiga (`schoolProfile: 'legacy'`; desde o lote V8, a de
          // todo perfil, o canônico com a fonte em `canonical`).
          await subjectCreationReadSelection(tx, metadata.identity, undefined, {
            schoolProfile: options.schoolProfile ?? 'canonical',
          }),
        )
        if (rows.some((row) => row.accountId !== owner.accountId)) throw new LearningConflictError()
        return rows.map((row) => ({
          itemId: row.itemId,
          fingerprint: row.fingerprint,
          formatVersion: row.formatVersion,
          syncedAt: row.syncedAt,
        }))
      },
    )
  }
}
