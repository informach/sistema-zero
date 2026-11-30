import { createHash } from 'node:crypto'
import {
  type ExecutionDecision,
  studioPublicationOwnerMaterial,
} from '@sistemazero/core/multiplayer'
import type {
  StudioExecutionProofPort,
  StudioHostingPolicyRepository,
} from '../../domain/ports/studio-hosting-policy.port'
import { HostingSourceUnavailableError } from '../../domain/studio/hosting-source-state'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'
import type { PublicationBindingService } from './publication-binding.service'

/** Financial execution gate. A positive response never admits a participant or creates a room. */
export class HostingPolicyService {
  constructor(
    private readonly deps: {
      bindings: Pick<PublicationBindingService, 'resolvePublicationBinding'>
      revisions: StudioExecutionProofPort
      policies: StudioHostingPolicyRepository
      clock: () => Date
    },
  ) {}
  async authorizeExecution(input: {
    publicationId: string
    revision: string
    mode: 'individual' | 'multiplayer'
  }): Promise<ExecutionDecision> {
    const binding = await this.deps.bindings.resolvePublicationBinding(
      input.publicationId,
      input.revision,
    )
    const ownerHash = createHash('sha256')
      .update(studioPublicationOwnerMaterial(binding.profileId, binding.accountId))
      .digest('hex')
    const execution = await this.deps.revisions.readExecution({ ...input, ownerHash })
    if (!execution) throw new PublicationOwnershipUnresolvedError('revision-unverified')
    const decisions = await this.deps.policies.resolve(binding, this.deps.clock)
    const selected = decisions[input.mode]
    // A caller cannot choose the cheaper individual grace period for a Multiplayer publication.
    if (execution.mode !== input.mode)
      return { ...selected, allowed: false, reason: 'PROTOCOL_MISMATCH' }
    // This financial-only endpoint is not yet a scoped visibility/admission authority (MP-14).
    if (binding.space.kind !== 'public')
      return { ...selected, allowed: false, reason: 'SPACE_FORBIDDEN' }
    if (selected.reason === 'SERVICE_UNAVAILABLE') throw new HostingSourceUnavailableError()
    const now = this.deps.clock().getTime()
    if (
      selected.allowed &&
      selected.effectiveEnd !== null &&
      now >= Date.parse(selected.effectiveEnd)
    )
      return { ...selected, allowed: false, reason: 'ACCESS_ENDED' }
    if (!Number.isFinite(now) || Date.parse(selected.recheckAt) <= now)
      return { ...selected, allowed: false, reason: 'SERVICE_UNAVAILABLE' }
    return selected
  }
}
