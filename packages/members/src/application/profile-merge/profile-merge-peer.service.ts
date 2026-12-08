import {
  type ProfileMergePeerPreview,
  type ProfileMergePeerReceipt,
  type ProfileMergePeerRequest,
  ProfileMergePeerRequestSchema,
  type ProfileMergePurpose,
  type ProfileMergeTargetFacts,
  profileMergePurposeAllows,
} from '@sistemazero/core/profile-merge'
import type { ProfileMergeObjectCopier } from '../../domain/ports/profile-merge-objects.port'
import {
  ProfileMergeChangedError,
  ProfileMergePurposeMismatchError,
  ProfileMergePurposeUnavailableError,
  ProfileMergeStorageUnavailableError,
} from '../../domain/profile-merge/errors'
import type { ProfileMergePurposeSource } from '../../infrastructure/gateways/profile-merge-purpose-http.gateway'
import type { DrizzleProfileMergeRepository } from '../../infrastructure/persistence/drizzle/profile-merge.repository'

type Repository = Pick<
  DrizzleProfileMergeRepository,
  'preview' | 'objectPlan' | 'apply' | 'revert' | 'storedReceipt'
>

/**
 * Lote M do Sistema Zero Escola: o par Members da junção. Antes de qualquer coisa, relê no Auth o
 * propósito (a junção autoriza exatamente esta ação, para este par, com este consentimento, este
 * inventário e estas escolhas). Na aplicação, copia os bytes das criações de S para as chaves de F
 * ANTES da transação; a transação confere que o conjunto copiado é o que as linhas pedem.
 */
export class ProfileMergePeerService {
  constructor(
    private readonly deps: {
      repository: Repository
      purpose: ProfileMergePurposeSource
      /** Sem o R2 das criações, a junção não copia: a prévia diz que não está disponível. */
      objects: ProfileMergeObjectCopier | null
      clock?: () => Date
    },
  ) {}

  private now() {
    return (this.deps.clock ?? (() => new Date()))()
  }

  private async authorized(request: ProfileMergePeerRequest): Promise<{
    purpose: ProfileMergePurpose
    target: ProfileMergeTargetFacts
    assertCurrent: () => void
  }> {
    const purpose = await this.deps.purpose.read({
      purpose: 'profile_merge_purpose_v1',
      runId: request.runId,
      peer: 'members',
    })
    if (!profileMergePurposeAllows(purpose, request, this.now()) || !purpose.run)
      throw new ProfileMergePurposeMismatchError()
    const validUntil = Date.parse(purpose.validUntil)
    return {
      purpose,
      target: purpose.run.target,
      // A janela do propósito vale para a leitura; a transação confere só que não passou do prazo
      // antes de começar a escrever (o recibo segura o resto, como na exclusão da criança).
      assertCurrent: () => {
        if (Number.isNaN(validUntil)) throw new ProfileMergePurposeUnavailableError()
      },
    }
  }

  async preview(input: unknown): Promise<ProfileMergePeerPreview> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'preview' || request.peer !== 'members')
      throw new ProfileMergePurposeMismatchError()
    const { target } = await this.authorized(request)
    const preview = await this.deps.repository.preview(request.runId, request.pair, target)
    if (!this.deps.objects && preview.moves.learning_creations)
      throw new ProfileMergeStorageUnavailableError()
    return preview
  }

  async apply(input: unknown): Promise<ProfileMergePeerReceipt> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'apply' || request.peer !== 'members')
      throw new ProfileMergePurposeMismatchError()
    const { target, assertCurrent } = await this.authorized(request)
    // A repetição de uma aplicação já feita devolve o recibo antes de copiar qualquer byte (a
    // escolha "Escola" de um rascunho pediria uma revisão nova, que ficaria solta no R2).
    const stored = await this.deps.repository.storedReceipt(
      request.runId,
      'apply',
      request.consentHash,
    )
    if (stored) return stored
    const plan = await this.deps.repository.objectPlan(request.pair, target, request.choices)
    const copied = new Set<string>()
    if (plan.length) {
      const objects = this.deps.objects
      if (!objects) throw new ProfileMergeStorageUnavailableError()
      for (const object of plan) {
        const result = await objects.copy(object)
        // O objeto de S que sumiu ou o destino com outros bytes: a junção volta (mudou).
        if (result.state === 'missing' || result.state === 'conflict')
          throw new ProfileMergeChangedError()
        copied.add(object.targetKey)
      }
    }
    return this.deps.repository.apply(request, target, copied, assertCurrent)
  }

  async revert(input: unknown): Promise<ProfileMergePeerReceipt> {
    const request = ProfileMergePeerRequestSchema.parse(input)
    if (request.action !== 'revert' || request.peer !== 'members')
      throw new ProfileMergePurposeMismatchError()
    const { target, assertCurrent } = await this.authorized(request)
    return this.deps.repository.revert(request, target, assertCurrent)
  }
}
