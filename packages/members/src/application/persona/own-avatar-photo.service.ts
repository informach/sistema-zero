import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import {
  OwnAvatarPhotoProofSchema,
  OwnAvatarPhotoRequestSchema,
} from '@sistemazero/core/own-persona-photo'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { OwnAvatarPhotoRepository } from '../../domain/ports/own-avatar-photo-repository.port'

/** Native persona only. The private BFF supplies measured bytes; it cannot choose the namespace. */
export class OwnAvatarPhotoService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      repository: OwnAvatarPhotoRepository
      clock: () => Date
    },
  ) {}
  private async current(input: LearningDeliveryActor) {
    const actor = LearningDeliveryActorSchema.parse(input),
      source = await this.deps.actors.resolve(actor)
    source.assertCurrent()
    return LearningCreationContext.capture(source, this.deps.clock)
  }
  async reserve(actor: LearningDeliveryActor, input: unknown) {
    const request = OwnAvatarPhotoRequestSchema.parse(input),
      context = await this.current(actor),
      result = await this.deps.repository.reserve(context, request)
    context.assertCurrent()
    return result
  }
  async inspect(actor: LearningDeliveryActor, input: string) {
    const operationId = IdentityUuidSchema.parse(input),
      context = await this.current(actor),
      result = await this.deps.repository.inspect(context, operationId)
    context.assertCurrent()
    if (!result) throw new ContentNotFoundError('Envio do avatar não encontrado.')
    return result
  }
  async confirm(actor: LearningDeliveryActor, input: unknown) {
    const proof = OwnAvatarPhotoProofSchema.parse(input),
      context = await this.current(actor),
      ack = await this.deps.repository.confirm(context, proof)
    context.assertCurrent()
    return ack
  }
}
