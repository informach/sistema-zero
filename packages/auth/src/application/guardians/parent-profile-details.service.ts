import {
  type EditParentProfileDetailsCommand,
  EditParentProfileDetailsCommandSchema,
  type VerifiedActor,
  VerifiedActorSchema,
} from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ProfileAdministrationRepository } from '../../domain/ports/profile-administration-repository.port'
import { ProfileNotFoundError } from '../../domain/profile/profile.errors'

export class ParentProfileDetailsService {
  constructor(private readonly repository: ProfileAdministrationRepository) {}

  private parent(input: VerifiedActor) {
    const actor = VerifiedActorSchema.parse(input)
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a sessão do responsável para administrar o cadastro.')
    return actor
  }

  async read(input: VerifiedActor, targetId: string) {
    const result = await this.repository.read(
      this.parent(input),
      IdentityUuidSchema.parse(targetId),
    )
    if (!result) throw new ProfileNotFoundError()
    return result
  }

  async edit(input: VerifiedActor, targetId: string, command: EditParentProfileDetailsCommand) {
    const actor = this.parent(input),
      profileId = IdentityUuidSchema.parse(targetId),
      parsed = EditParentProfileDetailsCommandSchema.parse(command),
      requestHash = sha256Hex(JSON.stringify({ profileId, command: parsed }))
    const result = await this.repository.edit(actor, profileId, parsed, requestHash)
    if (!result) throw new ProfileNotFoundError()
    return result
  }
}
