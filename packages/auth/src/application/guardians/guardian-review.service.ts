import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  AcceptGuardianReviewSchema,
  DecideGuardianReviewSchema,
  GuardianReviewLookupQuerySchema,
  GuardianReviewPageQuerySchema,
  GuardianReviewPreviewQuerySchema,
  GuardianReviewReferenceSchema,
  OpenGuardianDisputeSchema,
  OpenGuardianRecoverySchema,
  OwnGuardianReviewQuerySchema,
  PrepareGuardianReviewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { requireOwnRegularActor } from '../../domain/guardian-session/own-regular-session'
import type { GuardianReviewRepository } from '../../domain/ports/guardian-review-repository.port'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

export class GuardianReviewService {
  constructor(private readonly repository: GuardianReviewRepository) {}

  lookup(input: VerifiedActor, query: unknown) {
    return this.repository.lookup(
      requireOwnRegularActor(input),
      GuardianReviewLookupQuerySchema.parse(query),
    )
  }
  preview(input: VerifiedActor, query: unknown, recentAuthentication: boolean) {
    return this.repository.preview(
      this.writer(input, recentAuthentication),
      GuardianReviewPreviewQuerySchema.parse(query),
    )
  }

  dispute(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.dispute(
      this.writer(input, recentAuthentication),
      OpenGuardianDisputeSchema.parse(command),
    )
  }
  recover(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.recover(
      this.writer(input, recentAuthentication),
      OpenGuardianRecoverySchema.parse(command),
    )
  }
  prepare(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.prepare(
      this.writer(input, recentAuthentication),
      PrepareGuardianReviewSchema.parse(command),
    )
  }
  own(input: VerifiedActor, caseId: unknown) {
    const reference = GuardianReviewReferenceSchema.parse({ caseId })
    return this.repository.own(requireOwnRegularActor(input), reference.caseId)
  }
  ownPage(input: VerifiedActor, query: unknown) {
    return this.repository.ownPage(
      requireOwnRegularActor(input),
      OwnGuardianReviewQuerySchema.parse(query),
    )
  }
  queue(input: VerifiedActor, query: unknown) {
    return this.repository.queue(
      requireOwnRegularActor(input),
      GuardianReviewPageQuerySchema.parse(query),
    )
  }
  inspect(input: VerifiedActor, caseId: unknown, recentAuthentication: boolean) {
    const reference = GuardianReviewReferenceSchema.parse({ caseId })
    return this.repository.inspect(this.writer(input, recentAuthentication), reference.caseId)
  }
  decide(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.decide(
      this.writer(input, recentAuthentication),
      DecideGuardianReviewSchema.parse(command),
    )
  }
  accept(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.accept(
      this.writer(input, recentAuthentication),
      AcceptGuardianReviewSchema.parse(command),
    )
  }
  private writer(input: VerifiedActor, recentAuthentication: boolean) {
    const actor = requireOwnRegularActor(input)
    if (recentAuthentication !== true) throw new ParentReauthenticationRequiredError()
    return actor
  }
}
