import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LearningAppearanceReader } from '../../../domain/ports/learning-appearance-reader.port'
import {
  readAvatarConfiguration,
  readRoomConfiguration,
  readRoomInventory,
} from './appearance-store'
import type { Database } from './db'
import { withLearningStorageRead } from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'

export class DrizzleLearningAppearanceReader implements LearningAppearanceReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async avatar(context: LearningStorageContext) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity),
        row = await readAvatarConfiguration(tx, owner.userId, learningAudience(identity.kind))
      if (row && row.accountId !== owner.accountId) throw new LearningConflictError()
      return row?.equipped ?? null
    })
  }

  async room(context: LearningStorageContext) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity),
        audience = learningAudience(identity.kind),
        row = await readRoomConfiguration(tx, owner.userId, audience)
      if (row && row.accountId !== owner.accountId) throw new LearningConflictError()
      return {
        state: row?.state ?? null,
        inventory: await readRoomInventory(tx, owner.userId, audience),
      }
    })
  }
}
