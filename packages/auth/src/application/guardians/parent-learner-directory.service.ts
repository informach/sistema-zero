import {
  type FamilyPageRequest,
  FamilyPageRequestSchema,
  type VerifiedActor,
  VerifiedActorSchema,
} from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ParentLearnerDirectoryRepository } from '../../domain/ports/parent-learner-directory.port'
import { ProfileNotFoundError } from '../../domain/profile/profile.errors'

export class ParentLearnerDirectoryService {
  constructor(private readonly repository: ParentLearnerDirectoryRepository) {}

  private parent(input: VerifiedActor) {
    const actor = VerifiedActorSchema.parse(input)
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a própria sessão do responsável para consultar as crianças.')
    return actor
  }

  list(input: VerifiedActor, page: FamilyPageRequest) {
    return this.repository.list(this.parent(input), FamilyPageRequestSchema.parse(page))
  }

  async read(input: VerifiedActor, target: string) {
    const entry = await this.repository.read(this.parent(input), IdentityUuidSchema.parse(target))
    if (!entry) throw new ProfileNotFoundError()
    return entry
  }
}
