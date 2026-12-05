import { CreationHistoryUnavailableError } from '../../../domain/creations/creation-history'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { SchoolLearningContext } from '../../../domain/learning/school-learning-context'
import type { SchoolLearningAdmissionStore } from '../../../domain/ports/school-learning-admission.port'
import { readCreationSourceState } from './creation-source-control'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { initializeQualifiedKidsProfileOn } from './kids-journey.repository'
import { withLearningStorageWrite } from './learning-storage-context'
import { assertLessonCreationSource } from './lesson-creation-sql-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { initializeEmptySubjectDomainOn } from './subject-domain-origin'

export class DrizzleSchoolLearningAdmissionRepository implements SchoolLearningAdmissionStore {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  initialize(source: SchoolLearningContext) {
    const context = LearningCreationContext.captureSchool(source, this.clock),
      identity = source.identity
    return withPrivateLearningStorage(() =>
      withLearningStorageWrite(
        this.db,
        context.storage,
        this.clock,
        async (tx, _identity, _at, budget) => {
          await qualifyCreationSubjectGeneration(tx, context, true, budget)
          const state = await readCreationSourceState(tx, { beforeSql: () => budget() }, 'share')
          if (state.mode === 'frozen') throw new CreationHistoryUnavailableError()
          const creationSource =
            identity.creatorAccountSnapshotId === null || state.mode === 'canonical'
              ? ('canonical' as const)
              : ('legacy_bound' as const)
          if (creationSource === 'canonical')
            await assertLessonCreationSource(tx, budget, true, context)
          // Each empty-domain receipt precedes the first fact. Replays reuse immutable receipts.
          for (const domain of [
            'learning',
            'curriculum',
            'gamification',
            'creations',
            'persona',
          ] as const)
            await initializeEmptySubjectDomainOn(tx, context, domain, budget)
          await initializeQualifiedKidsProfileOn(
            tx,
            {
              userId: identity.profileId,
              accountId: identity.creatorAccountSnapshotId,
            },
            budget,
          )
          context.assertCurrent()
          return {
            profileId: identity.profileId,
            generationCreatedAt: context.authCreatedAtUTC6,
            creationSource,
          }
        },
      ),
    )
  }
}
