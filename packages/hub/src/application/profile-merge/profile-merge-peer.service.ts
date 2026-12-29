import {
  type ProfileMergePeerPreview,
  type ProfileMergePeerReceipt,
  type ProfileMergePeerRequest,
  ProfileMergePeerRequestSchema,
  type ProfileMergeTargetFacts,
  profileMergePurposeAllows,
} from '@sistemazero/core/profile-merge'
import { ProfileMergePurposeMismatchError } from '../../domain/profile-merge/errors'
import type { ProfileMergePurposeSource } from '../../infrastructure/gateways/profile-merge-purpose-http.gateway'
import type { DrizzleProfileMergeHubRepository } from '../../infrastructure/persistence/drizzle/profile-merge.repository'

type Repository = Pick<DrizzleProfileMergeHubRepository, 'preview' | 'apply' | 'revert'>

/**
 * Lote M do Sistema Zero Escola: o par Hub da junção. Relê no Auth o propósito (a junção autoriza
 * exatamente esta ação, para este par, com este consentimento, este inventário e estas escolhas)
 * antes de prever, aplicar ou desfazer.
 */
export class ProfileMergeHubPeerService {
  constructor(
    private readonly deps: {
      repository: Repository
      purpose: ProfileMergePurposeSource
      clock?: () => Date
    },
  ) {}

  private async target(request: ProfileMergePeerRequest): Promise<ProfileMergeTargetFacts> {
    const purpose = await this.deps.purpose.read({
      purpose: 'profile_merge_purpose_v1',
      runId: request.runId,
      peer: 'hub',
    })
    const now = (this.deps.clock ?? (() => new Date()))()
    if (!purpose.run || !profileMergePurposeAllows(purpose, request, now))
      throw new ProfileMergePurposeMismatchError()
    return purpose.run.target
  }

  async preview(input: unknown): Promise<ProfileMergePeerPreview> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'preview' || request.peer !== 'hub')
      throw new ProfileMergePurposeMismatchError()
    await this.target(request)
    return this.deps.repository.preview(request.runId, request.pair)
  }

  async apply(input: unknown): Promise<ProfileMergePeerReceipt> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'apply' || request.peer !== 'hub')
      throw new ProfileMergePurposeMismatchError()
    return this.deps.repository.apply(request, await this.target(request))
  }

  async revert(input: unknown): Promise<ProfileMergePeerReceipt> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'revert' || request.peer !== 'hub')
      throw new ProfileMergePurposeMismatchError()
    await this.target(request)
    return this.deps.repository.revert(request)
  }
}
