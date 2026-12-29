import {
  type ProfileMergePeerPreview,
  type ProfileMergePeerReceipt,
  type ProfileMergePeerRequest,
  ProfileMergePeerRequestSchema,
  ProfileMergePurposeSchema,
  profileMergePurposeAllows,
} from '@sistemazero/core/profile-merge'
import {
  type ProfileMergePurposeGateway,
  profileMergePurposeMismatch,
  profileMergePurposeUnavailable,
} from '../../domain/profile-merge'
import type { DrizzleProfileMergeInstitutionsRepository } from '../../infrastructure/persistence/drizzle/profile-merge.repository'

type Repository = Pick<DrizzleProfileMergeInstitutionsRepository, 'preview' | 'apply' | 'revert'>

/**
 * Lote M do Sistema Zero Escola: o par do serviço das escolas na junção. Relê no Auth, pela borda, o
 * propósito (a junção autoriza exatamente esta ação, para este par, com este consentimento, este
 * inventário e estas escolhas) antes de prever, aplicar ou desfazer.
 */
export class ProfileMergeInstitutionsPeerService {
  constructor(
    private readonly deps: {
      repository: Repository
      gateway: ProfileMergePurposeGateway
      clock?: () => Date
    },
  ) {}

  private async authorize(request: ProfileMergePeerRequest) {
    const result = await this.deps.gateway.profileMergePurpose({
      purpose: 'profile_merge_purpose_v1',
      runId: request.runId,
      peer: 'institutions',
    })
    if (result.status !== 200) throw profileMergePurposeUnavailable()
    const parsed = ProfileMergePurposeSchema.safeParse(result.body)
    if (!parsed.success) throw profileMergePurposeUnavailable()
    const now = (this.deps.clock ?? (() => new Date()))()
    if (!profileMergePurposeAllows(parsed.data, request, now)) throw profileMergePurposeMismatch()
  }

  async preview(input: unknown): Promise<ProfileMergePeerPreview> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'preview' || request.peer !== 'institutions')
      throw profileMergePurposeMismatch()
    await this.authorize(request)
    return this.deps.repository.preview(request.runId, request.pair)
  }

  async apply(input: unknown): Promise<ProfileMergePeerReceipt> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'apply' || request.peer !== 'institutions')
      throw profileMergePurposeMismatch()
    await this.authorize(request)
    return this.deps.repository.apply(request)
  }

  async revert(input: unknown): Promise<ProfileMergePeerReceipt> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'revert' || request.peer !== 'institutions')
      throw profileMergePurposeMismatch()
    await this.authorize(request)
    return this.deps.repository.revert(request)
  }
}
