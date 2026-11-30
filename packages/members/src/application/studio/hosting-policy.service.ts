import { createHash } from 'node:crypto'
import {
  type ExecutionDecision,
  studioPublicationOwnerMaterial,
} from '@sistemazero/core/multiplayer'
import type { HostingFinancialRefreshPort } from '../../domain/ports/hosting-financial-refresh.port'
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
      financialRefresh?: HostingFinancialRefreshPort
      clock: () => Date
    },
  ) {}
  async authorizeExecution(
    input: {
      publicationId: string
      revision: string
      mode: 'individual' | 'multiplayer'
    },
    options?: { signal?: AbortSignal },
  ): Promise<ExecutionDecision> {
    input = { publicationId: input.publicationId, revision: input.revision, mode: input.mode }
    const signal = options?.signal
    signal?.throwIfAborted()
    const binding = await this.deps.bindings.resolvePublicationBinding(
      input.publicationId,
      input.revision,
    )
    const ownerHash = createHash('sha256')
      .update(studioPublicationOwnerMaterial(binding.profileId, binding.accountId))
      .digest('hex')
    const execution = await this.deps.revisions.readExecution({ ...input, ownerHash })
    if (!execution) throw new PublicationOwnershipUnresolvedError('revision-unverified')
    signal?.throwIfAborted()
    if (execution.mode === input.mode && binding.space.kind === 'public') {
      try {
        await this.deps.financialRefresh?.execute(binding, { signal })
      } catch {
        // Policy reads actual fresh source proofs, including independent manual/license authority.
        // A failed refresh never substitutes a positive cached decision or a blanket denial.
      }
    }
    signal?.throwIfAborted()
    const decisions = await this.deps.policies.resolve(binding, this.deps.clock)
    signal?.throwIfAborted()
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
