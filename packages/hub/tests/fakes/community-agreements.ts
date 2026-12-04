import {
  COMMUNITY_AGREEMENT,
  type CommunityAgreementCommand,
  type CommunityAgreementReceipt,
} from '@sistemazero/core/community-agreements'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  assertCurrentCommunityAgreement,
  CommunityAgreementConflictError,
  CommunityAgreementRequiredError,
  communityAgreementSubject,
} from '../../src/domain/community-agreements'
import type { HubActorIdentityContext } from '../../src/domain/identity/hub-actor-identity'
import type { CommunityAgreementsRepository } from '../../src/domain/ports/community-agreements-repository.port'
/** Dublê explícito do recibo Hub; HTTP não prova transação/autoridade Auth. */
export class ProtocolCommunityAgreements implements CommunityAgreementsRepository {
  private readonly rows = new Map<
    string,
    { key: string; command: CommunityAgreementCommand; receipt: CommunityAgreementReceipt }
  >()
  async read(context: HubActorIdentityContext) {
    const key = canonicalJson(communityAgreementSubject(context))
    return (
      [...this.rows.values()].find(
        (r) =>
          r.key === key &&
          r.command.version === COMMUNITY_AGREEMENT.version &&
          r.command.documentHash === COMMUNITY_AGREEMENT.documentHash,
      )?.receipt ?? null
    )
  }
  async accept(context: HubActorIdentityContext, command: CommunityAgreementCommand) {
    assertCurrentCommunityAgreement(command)
    const key = canonicalJson(communityAgreementSubject(context)),
      previous = this.rows.get(command.operationId)
    if (previous) {
      if (previous.key !== key || canonicalJson(previous.command) !== canonicalJson(command))
        throw new CommunityAgreementConflictError()
      return previous.receipt
    }
    const receipt = { ...command, acceptedAt: new Date(context.assertCurrent()).toISOString() }
    this.rows.set(command.operationId, { key, command, receipt })
    return receipt
  }
  async require(context: HubActorIdentityContext | undefined) {
    if (!context || !(await this.read(context))) throw new CommunityAgreementRequiredError()
  }
}
