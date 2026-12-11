import { type VerifiedActor, VerifiedActorSchema } from '@sistemazero/core/family-identity'
import {
  GuardianGovernanceQuerySchema,
  LeaveGuardianshipSchema,
  RequestGuardianRemovalSchema,
  RespondGuardianRemovalSchema,
  WithdrawGuardianRemovalSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import { ForbiddenError } from '@sistemazero/core/http'
import type { GuardianGovernanceRepository } from '../../domain/ports/guardian-governance-repository.port'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

export class GuardianGovernanceService {
  constructor(private readonly repository: GuardianGovernanceRepository) {}

  view(input: VerifiedActor, query: unknown) {
    return this.repository.view(this.actor(input), GuardianGovernanceQuerySchema.parse(query))
  }
  request(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    const actor = this.writeActor(input, recentAuthentication),
      parsed = RequestGuardianRemovalSchema.parse(command)
    if (parsed.targetUserId === actor.userId)
      throw new ForbiddenError('Use a opção de sair da gestão para retirar seu próprio vínculo.')
    return this.repository.request(actor, parsed)
  }
  respond(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.respond(
      this.writeActor(input, recentAuthentication),
      RespondGuardianRemovalSchema.parse(command),
    )
  }
  withdraw(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.withdraw(
      this.writeActor(input, recentAuthentication),
      WithdrawGuardianRemovalSchema.parse(command),
    )
  }
  leave(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    return this.repository.leave(
      this.writeActor(input, recentAuthentication),
      LeaveGuardianshipSchema.parse(command),
    )
  }
  private writeActor(input: VerifiedActor, recentAuthentication: boolean) {
    const actor = this.actor(input)
    if (recentAuthentication !== true) throw new ParentReauthenticationRequiredError()
    return actor
  }
  private actor(input: VerifiedActor) {
    const actor = VerifiedActorSchema.parse(input)
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use sua própria sessão de responsável para esta alteração.')
    return { userId: actor.actorId, sessionId: actor.sessionId }
  }
}
