import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import {
  type PensaBoardPageRequest,
  PensaBoardPageRequestSchema,
  type PensaBoardSave,
} from '@sistemazero/core/pensa'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { PensaBoardRepository } from '../../domain/ports/pensa-board-repository.port'
import type { FreeToolAccessService } from '../creations/free-tool-access.service'

/** Manual thought uses the canonical commerce and lifecycle authority, independently of AI. */
export class PensaBoardService {
  constructor(
    private readonly deps: {
      access: Pick<FreeToolAccessService, 'authorize'>
      store: PensaBoardRepository
    },
  ) {}
  private async current(
    actor: LearningDeliveryActor,
    audience: 'kids' | 'adult',
    operation: 'read_own' | 'reserve' | 'remove_own',
  ) {
    if ((actor.kind === 'learner_profile') !== (audience === 'kids'))
      throw new AccessDeniedError('Abra o Pensa no seu perfil.')
    const qualified = await this.deps.access.authorize({
      purpose: 'free_tool_access_v1',
      actor: structuredClone(actor),
      selection: {
        resource: { kind: 'free_tool', tool: 'pensa' },
        operation,
        catalogAudience: audience,
      },
    })
    return qualified.creationContext(operation)
  }
  async list(actor: LearningDeliveryActor, audience: 'kids' | 'adult') {
    return this.deps.store.list(await this.current(actor, audience, 'read_own'))
  }
  async page(
    actor: LearningDeliveryActor,
    audience: 'kids' | 'adult',
    input: Partial<PensaBoardPageRequest>,
  ) {
    const request = PensaBoardPageRequestSchema.parse(input)
    return this.deps.store.page(await this.current(actor, audience, 'read_own'), request)
  }
  async openQuestions(actor: LearningDeliveryActor, audience: 'kids' | 'adult') {
    return this.deps.store.openQuestions(await this.current(actor, audience, 'read_own'))
  }
  async get(actor: LearningDeliveryActor, audience: 'kids' | 'adult', id: string) {
    return this.deps.store.get(await this.current(actor, audience, 'read_own'), id)
  }
  async history(actor: LearningDeliveryActor, audience: 'kids' | 'adult', id: string) {
    return this.deps.store.history(await this.current(actor, audience, 'read_own'), id)
  }
  async version(
    actor: LearningDeliveryActor,
    audience: 'kids' | 'adult',
    id: string,
    revision: number,
  ) {
    return this.deps.store.version(await this.current(actor, audience, 'read_own'), id, revision)
  }
  async save(
    actor: LearningDeliveryActor,
    audience: 'kids' | 'adult',
    id: string,
    input: PensaBoardSave,
  ) {
    return this.deps.store.save(await this.current(actor, audience, 'reserve'), id, input)
  }
  async delete(actor: LearningDeliveryActor, audience: 'kids' | 'adult', id: string) {
    await this.deps.store.delete(await this.current(actor, audience, 'remove_own'), id)
    return { deleted: true }
  }
}
