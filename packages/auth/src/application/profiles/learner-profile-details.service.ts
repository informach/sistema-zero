import {
  type EditLearnerProfileDetailsCommand,
  EditLearnerProfileDetailsCommandSchema,
  LearnerProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import type { LearnerProfileRepository } from '../../domain/ports/learner-profile-repository.port'
import type { AccessTokenClaims } from '../../domain/ports/token-issuer.port'

/** A criança altera sua identidade pública; o cadastro privado continua com o principal. */
export class LearnerProfileDetailsService {
  constructor(private readonly repository: LearnerProfileRepository) {}

  private actor(claims: AccessTokenClaims) {
    if (claims.kids?.kind !== 'student' || !claims.pfl || claims.act || claims.desktop)
      throw new ForbiddenError('Use o seu acesso de estudo para editar o perfil.')
    return LearnerProfileActorSchema.parse({
      userId: claims.pfl.accountId,
      profileId: claims.sub,
      sessionId: claims.kids.sessionId,
    })
  }

  read(claims: AccessTokenClaims) {
    return this.repository.read(this.actor(claims))
  }

  edit(claims: AccessTokenClaims, command: EditLearnerProfileDetailsCommand) {
    const actor = this.actor(claims),
      parsed = EditLearnerProfileDetailsCommandSchema.parse(command),
      requestHash = sha256Hex(
        JSON.stringify({
          kind: 'learner_profile_details',
          profileId: actor.profileId,
          command: parsed,
        }),
      )
    return this.repository.edit(actor, parsed, requestHash)
  }
}
