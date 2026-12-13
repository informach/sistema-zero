import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  GuardianGovernanceQuerySchema,
  LeaveGuardianshipSchema,
  RequestGuardianPermissionsSchema,
  RequestGuardianRemovalSchema,
  RespondGuardianRemovalSchema,
  WithdrawGuardianRemovalSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import { ForbiddenError } from '@sistemazero/core/http'
import { requireOwnRegularActor } from '../../domain/guardian-session/own-regular-session'
import type { GuardianGovernanceRepository } from '../../domain/ports/guardian-governance-repository.port'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

export class GuardianGovernanceService {
  constructor(private readonly repository: GuardianGovernanceRepository) {}

  requestPermissions(input: VerifiedActor, command: unknown, recentAuthentication: boolean) {
    const actor = this.writeActor(input, recentAuthentication)
    const parsed = RequestGuardianPermissionsSchema.parse(command)
    if (parsed.guardianUserId === actor.userId)
      throw new ForbiddenError('A mudança precisa da concordância de outro responsável.')
    return this.repository.requestPermissions(actor, parsed)
  }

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
    return requireOwnRegularActor(input)
  }
}
