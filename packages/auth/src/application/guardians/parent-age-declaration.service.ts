import {
  type DeclareExistingProfileAgeCommand,
  DeclareExistingProfileAgeCommandSchema,
} from '@sistemazero/core/assurance/parent-age-declaration'
import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ParentAgeDeclarationRepository } from '../../domain/ports/parent-age-declaration.port'
import { ProfileNotFoundError } from '../../domain/profile/profile.errors'

export class ParentAgeDeclarationService {
  constructor(private readonly repository: ParentAgeDeclarationRepository) {}
  private parent(input: VerifiedActor) {
    const actor = VerifiedActorSchema.parse(input)
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a sessão própria do responsável para conferir o cadastro.')
    return actor
  }
  async review(input: VerifiedActor, targetId: string) {
    const result = await this.repository.review(
      this.parent(input),
      IdentityUuidSchema.parse(targetId),
    )
    if (!result) throw new ProfileNotFoundError()
    return result
  }
  async declare(input: VerifiedActor, targetId: string, command: DeclareExistingProfileAgeCommand) {
    const actor = this.parent(input),
      profileId = IdentityUuidSchema.parse(targetId)
    const parsed = DeclareExistingProfileAgeCommandSchema.parse(command)
    const requestHash = sha256Hex(
      JSON.stringify({ operation: 'existing_profile_age_declaration', profileId, command: parsed }),
    )
    const result = await this.repository.declare(actor, profileId, parsed, requestHash)
    if (!result) throw new ProfileNotFoundError()
    return result
  }
}
