import {
  COMMUNITY_AGREEMENT,
  CommunityAgreementCommandSchema,
  type CommunityAgreementState,
} from '@sistemazero/core/community-agreements'
import {
  assertCurrentCommunityAgreement,
  communityAgreementSubject,
} from '../domain/community-agreements'
import type { CommunityAgreementsRepository } from '../domain/ports/community-agreements-repository.port'
import type { Actor } from './access/access-resolution.service'
import { requireHubGeneralActor } from './access/general-actor'
export class CommunityAgreementsService {
  constructor(private readonly repository: CommunityAgreementsRepository) {}
  async read(actor: Actor): Promise<CommunityAgreementState> {
    const current = requireHubGeneralActor(actor)
    communityAgreementSubject(current)
    const receipt = await this.repository.read(current)
    current.assertCurrent()
    return { document: COMMUNITY_AGREEMENT, receipt }
  }
  async accept(actor: Actor, input: unknown): Promise<CommunityAgreementState> {
    const current = requireHubGeneralActor(actor),
      command = CommunityAgreementCommandSchema.parse(input)
    communityAgreementSubject(current)
    assertCurrentCommunityAgreement(command)
    const receipt = await this.repository.accept(current, command)
    current.assertCurrent()
    return { document: COMMUNITY_AGREEMENT, receipt }
  }
}
