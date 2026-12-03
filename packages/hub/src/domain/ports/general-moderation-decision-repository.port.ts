import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import type {
  GeneralModerationCommand,
  GeneralModerationIntent,
  GeneralModerationResult,
  GeneralReportDecisionCommand,
  GeneralReportDecisionResult,
  GeneralRestrictionCommand,
  GeneralRestrictionResult,
} from '../moderation/general-moderation-decision'
import type { HubModerationTarget } from './hub-moderation-target-source.port'
export interface GeneralModerationDecisionRepository {
  accepted(
    operator: HubActorIdentityContext,
    intent: GeneralModerationIntent,
  ): Promise<GeneralModerationResult | null>
  acceptedReport(
    operator: HubActorIdentityContext,
    command: GeneralReportDecisionCommand,
  ): Promise<GeneralReportDecisionResult | null>
  acceptedRestriction(
    operator: HubActorIdentityContext,
    command: GeneralRestrictionCommand,
  ): Promise<GeneralRestrictionResult | null>
  resolveReport(
    operator: HubActorIdentityContext,
    target: HubModerationTarget | null,
    command: GeneralReportDecisionCommand,
    at: Date,
  ): Promise<GeneralReportDecisionResult>
  restrict(
    operator: HubActorIdentityContext,
    target: HubModerationTarget,
    command: GeneralRestrictionCommand,
    at: Date,
  ): Promise<GeneralRestrictionResult>
  decide(
    operator: HubActorIdentityContext,
    target: HubModerationTarget | null,
    command: GeneralModerationCommand,
    at: Date,
  ): Promise<GeneralModerationResult>
}
