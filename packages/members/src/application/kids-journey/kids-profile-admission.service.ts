import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyLearnerMaterializationCommandSchema,
  FamilyLearnerMaterializationReceiptSchema,
} from '@sistemazero/core/profile-admission'
import type {
  KidsJourneyOwner,
  KidsJourneyRepository,
} from '../../domain/ports/kids-journey-repository.port'

/** Auth-only materialization. Input contains ownership, never milestones, ranks or capabilities. */
export class KidsProfileAdmissionService {
  constructor(
    private readonly journey: Pick<
      KidsJourneyRepository,
      'initializeProfile' | 'initializeLearner'
    >,
  ) {}

  async initialize(input: KidsJourneyOwner) {
    const owner = {
      userId: IdentityUuidSchema.parse(input.userId),
      accountId: IdentityUuidSchema.parse(input.accountId),
    }
    const policy = await this.journey.initializeProfile(owner)
    if (!policy) return null
    return { ...owner, policyVersion: policy.version }
  }

  async initializeLearner(input: unknown) {
    const command = FamilyLearnerMaterializationCommandSchema.parse(input),
      custody = command.learner.custody
    if (custody.kind !== 'family_account') throw new Error('Custódia de materialização inválida.')
    const policy = await this.journey.initializeLearner(command)
    if (!policy) return null
    return FamilyLearnerMaterializationReceiptSchema.parse({
      operationId: command.operationId,
      profileId: command.learner.profileId,
      familyId: custody.familyId,
      creatorAccountSnapshotId: command.creatorAccountSnapshotId,
      policyVersion: policy.version,
      status: 'materialized',
    })
  }
}
