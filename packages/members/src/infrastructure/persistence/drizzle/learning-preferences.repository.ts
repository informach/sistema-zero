import { ValidationError } from '@sistemazero/core/errors'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { isPalette, type PalettePreference, readPalette } from '@sistemazero/core/palette'
import { and, eq } from 'drizzle-orm'
import type { LearningPreferencesRepository } from '../../../domain/ports/learning-preferences-repository.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningPreferences } from './schema'

function key(identity: LearningStorageIdentity) {
  return {
    subjectKind: identity.kind,
    subjectId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
  }
}

/** Subject namespace is part of the key; no origin/account-based fallback or data-copy adapter. */
export class DrizzleLearningPreferencesRepository implements LearningPreferencesRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async getPalette(context: LearningStorageContext) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const subject = key(identity)
      const [row] = await tx
        .select({ palette: learningPreferences.palette })
        .from(learningPreferences)
        .where(
          and(
            eq(learningPreferences.subjectKind, subject.subjectKind),
            eq(learningPreferences.subjectId, subject.subjectId),
          ),
        )
        .limit(1)
      return readPalette(row?.palette)
    })
  }
  async setPalette(context: LearningStorageContext, palette: PalettePreference) {
    if (palette !== null && !isPalette(palette))
      throw new ValidationError('Escolha uma cor disponível.')
    await withLearningStorageWrite(this.db, context, this.clock, async (tx, identity, at) => {
      await tx
        .insert(learningPreferences)
        .values({ ...key(identity), palette, updatedAt: at })
        .onConflictDoUpdate({
          target: [learningPreferences.subjectKind, learningPreferences.subjectId],
          set: { palette, updatedAt: at },
        })
    })
  }
}
