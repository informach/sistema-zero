import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyLearnerMaterializationCommandSchema,
  FamilyLearnerMaterializationReceiptSchema,
} from '@sistemazero/core/profile-admission'
import {
  InstitutionalProfileAdmissionCommandSchema,
  InstitutionalProfileAdmissionReceiptSchema,
  institutionalProfileAdmissionRequestHash,
} from '@sistemazero/core/profile-admission/institutional-admission'
import {
  LearnerMaterializationV2CommandSchema,
  LearnerMaterializationV2ReceiptSchema,
  learnerMaterializationV2RequestHash,
} from '@sistemazero/core/profile-admission/materialization-v2'
import type { InstitutionalFamilyAdmissionStore } from '../../domain/ports/institutional-family-admission.port'
import type {
  KidsJourneyOwner,
  KidsJourneyRepository,
} from '../../domain/ports/kids-journey-repository.port'

/**
 * Auth-only materialization. Input contains ownership, never milestones, ranks or capabilities.
 * Lote FC2: grava só o registro do perfil, sem depender da política da Jornada Kids.
 */
export class KidsProfileAdmissionService {
  constructor(
    private readonly journey: Pick<
      KidsJourneyRepository,
      'initializeProfile' | 'initializeLearner' | 'initializeLearnerV2'
    >,
    /** C3: sem a porta montada, a admissão do perfil assumido da escola fica pendente (202). */
    private readonly institutional?: InstitutionalFamilyAdmissionStore,
  ) {}

  /**
   * C3: o perfil que a família assumiu da escola. A origem é a da matrícula original (conta
   * criadora nula); a dona de agora só correlaciona o recibo. Nunca cai na materialização da conta.
   */
  async initializeInstitutional(input: unknown) {
    const command = InstitutionalProfileAdmissionCommandSchema.parse(input)
    if (!this.institutional) return null
    const result = await this.institutional.initialize(command)
    if (!result) return null
    return InstitutionalProfileAdmissionReceiptSchema.parse({
      purpose: command.purpose,
      profileId: command.profileId,
      accountUserId: command.accountUserId,
      institutionId: command.institutionId,
      registrationId: command.registrationId,
      authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
      requestHash: institutionalProfileAdmissionRequestHash(command),
      policyVersion: result.policyVersion,
      status: 'materialized',
    })
  }

  async initialize(input: KidsJourneyOwner & { authCreatedAtUTC6?: string }) {
    const owner = {
      userId: IdentityUuidSchema.parse(input.userId),
      accountId: IdentityUuidSchema.parse(input.accountId),
    }
    const registered = await this.journey.initializeProfile(owner, input.authCreatedAtUTC6)
    if (!registered) return null
    return {
      ...owner,
      ...(input.authCreatedAtUTC6 ? { authCreatedAtUTC6: input.authCreatedAtUTC6 } : {}),
      policyVersion: registered.version,
    }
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

  async initializeLearnerV2(input: unknown) {
    const command = LearnerMaterializationV2CommandSchema.parse(input),
      custody = command.learner.custody
    if (custody.kind !== 'family_account') throw new Error('Custódia de materialização inválida.')
    const result = await this.journey.initializeLearnerV2(command)
    if (!result) return null
    return LearnerMaterializationV2ReceiptSchema.parse({
      purpose: command.purpose,
      operationId: command.operationId,
      admissionAttemptId: command.admissionAttemptId,
      profileId: command.learner.profileId,
      familyId: custody.familyId,
      creatorAccountSnapshotId: command.creatorAccountSnapshotId,
      authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
      sourceHash: command.sourceHash,
      requestHash: learnerMaterializationV2RequestHash(command),
      policyVersion: result.policyVersion,
      status: 'materialized',
    })
  }
}
