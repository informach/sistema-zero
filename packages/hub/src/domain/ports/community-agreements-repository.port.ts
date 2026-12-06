import type {
  CommunityAgreementCommand,
  CommunityAgreementReceipt,
} from '@sistemazero/core/community-agreements'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
export interface CommunityAgreementsRepository {
  read(context: HubActorIdentityContext): Promise<CommunityAgreementReceipt | null>
  accept(
    context: HubActorIdentityContext,
    command: CommunityAgreementCommand,
  ): Promise<CommunityAgreementReceipt>
}
