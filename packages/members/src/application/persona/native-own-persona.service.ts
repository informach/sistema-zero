import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { AvatarConfig } from '../../domain/avatar/avatar-config'
import type { CourseAudience } from '../../domain/course/course'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { RoomState } from '../../domain/room/room-catalog'
import type { BuyAvatarPartResult } from '../avatar/buy-avatar-part.service'
import type { EquipAvatarService } from '../avatar/equip-avatar.service'
import type { SetAvatarPhotoService } from '../avatar/set-avatar-photo.service'
import type { AvatarStateView, RoomEditorView } from '../mappers/views'
import type { BuyRoomItemResult } from '../room/buy-room-item.service'
import type { MoradaHouseEnvelope, MoradaHouseService } from '../room/morada-house.service'

export interface NativeOwnPersonaStore {
  avatar(context: LearningCreationContext): Promise<AvatarStateView>
  equip(
    context: LearningCreationContext,
    input: Parameters<EquipAvatarService['execute']>[3],
  ): Promise<AvatarConfig>
  photo(context: LearningCreationContext, url: string): ReturnType<SetAvatarPhotoService['execute']>
  room(context: LearningCreationContext): Promise<RoomEditorView>
  saveRoom(context: LearningCreationContext, input: RoomState): Promise<RoomState>
  house(context: LearningCreationContext): Promise<MoradaHouseEnvelope>
  saveHouse(
    context: LearningCreationContext,
    input: Parameters<MoradaHouseService['save']>[3],
  ): Promise<MoradaHouseEnvelope>
  buyAvatar(context: LearningCreationContext, id: string): Promise<BuyAvatarPartResult>
  buyRoom(context: LearningCreationContext, id: string): Promise<BuyRoomItemResult>
  buyHouse(context: LearningCreationContext, id: string): Promise<BuyRoomItemResult>
}

/** Identidade atual própria; avatar/quarto gratuitos não passam por licença comercial. */
export class NativeOwnPersonaService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      store: NativeOwnPersonaStore
      clock: () => Date
    },
  ) {}

  private async current(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    const source = await this.deps.actors.resolve(actor)
    source.assertCurrent()
    // Kids é apresentação da equipe regular, jamais namespace infantil para a conta.
    if (source.kind === 'learner_profile' && presentation === 'adult')
      throw new AccessDeniedError('Use a persona do seu perfil de estudo.')
    return LearningCreationContext.capture(source, this.deps.clock)
  }

  async avatar(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    return this.deps.store.avatar(await this.current(actor, presentation))
  }
  async equip(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    input: Parameters<EquipAvatarService['execute']>[3],
  ) {
    return this.deps.store.equip(await this.current(actor, presentation), input)
  }
  async photo(actor: LearningDeliveryActor, presentation: CourseAudience | undefined, url: string) {
    return this.deps.store.photo(await this.current(actor, presentation), url)
  }
  async room(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    return this.deps.store.room(await this.current(actor, presentation))
  }
  async saveRoom(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    input: RoomState,
  ) {
    return this.deps.store.saveRoom(await this.current(actor, presentation), input)
  }
  async house(actor: LearningDeliveryActor, presentation?: CourseAudience) {
    return this.deps.store.house(await this.current(actor, presentation))
  }
  async saveHouse(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    input: Parameters<MoradaHouseService['save']>[3],
  ) {
    return this.deps.store.saveHouse(await this.current(actor, presentation), input)
  }
  async buyAvatar(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    id: string,
  ) {
    return this.deps.store.buyAvatar(await this.current(actor, presentation), id)
  }
  async buyRoom(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    id: string,
  ) {
    return this.deps.store.buyRoom(await this.current(actor, presentation), id)
  }
  async buyHouse(
    actor: LearningDeliveryActor,
    presentation: CourseAudience | undefined,
    id: string,
  ) {
    return this.deps.store.buyHouse(await this.current(actor, presentation), id)
  }
}
