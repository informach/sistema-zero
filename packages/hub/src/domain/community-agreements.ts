import {
  COMMUNITY_AGREEMENT,
  type CommunityAgreementCommand,
} from '@sistemazero/core/community-agreements'
import { z } from 'zod'
import type { HubActorIdentityContext } from './identity/hub-actor-identity'
import { HubActorIdentityDeniedError } from './identity/hub-actor-identity'
import { DomainError } from './shared/errors'
export class CommunityAgreementRequiredError extends DomainError {
  readonly code = 'COMMUNITY_AGREEMENT_REQUIRED'
  constructor() {
    super('Leia e aceite os combinados da Comunidade antes de participar.')
  }
}
export class CommunityAgreementConflictError extends DomainError {
  readonly code = 'COMMUNITY_AGREEMENT_CONFLICT'
  constructor() {
    super(
      'O aceite não corresponde às regras atuais ou à operação original. Leia novamente os combinados.',
    )
  }
}
export function communityAgreementSubject(context: HubActorIdentityContext) {
  context.assertCurrent()
  if (context.kind !== 'adult_account' || context.identity.kind !== 'adult_account')
    throw new HubActorIdentityDeniedError()
  return {
    kind: 'adult_account' as const,
    accountId: context.identity.accountId,
    authCreatedAtUTC6: z.iso.datetime({ precision: 6 }).parse(context.generationCreatedAt),
  }
}
export function assertCurrentCommunityAgreement(command: CommunityAgreementCommand) {
  if (
    command.version !== COMMUNITY_AGREEMENT.version ||
    command.documentHash !== COMMUNITY_AGREEMENT.documentHash
  )
    throw new CommunityAgreementConflictError()
}
