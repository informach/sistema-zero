import { randomUUID } from 'node:crypto'
import { BuyAvatarPartService } from '../../src/application/avatar/buy-avatar-part.service'
import { EquipAvatarService } from '../../src/application/avatar/equip-avatar.service'
import { GetAvatarService } from '../../src/application/avatar/get-avatar.service'
import { SetAvatarPhotoService } from '../../src/application/avatar/set-avatar-photo.service'
import type { AwardGamificationService } from '../../src/application/gamification/award-gamification.service'
import {
  NativeOwnPersonaService,
  type NativeOwnPersonaStore,
} from '../../src/application/persona/native-own-persona.service'
import { BuyMoradaPieceService } from '../../src/application/room/buy-morada-piece.service'
import { BuyRoomItemService } from '../../src/application/room/buy-room-item.service'
import { GetRoomService } from '../../src/application/room/get-room.service'
import { MoradaHouseService } from '../../src/application/room/morada-house.service'
import { SaveRoomService } from '../../src/application/room/save-room.service'
import type { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import type { AvatarRepository } from '../../src/domain/ports/avatar-repository.port'
import type { CurrentLearningActorAuthority } from '../../src/domain/ports/current-learning-actor-authority.port'
import type { GamificationRepository } from '../../src/domain/ports/gamification-repository.port'
import type { RoomRepository } from '../../src/domain/ports/room-repository.port'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/** Dublê de protocolo HTTP; atomicidade/locks só são provadas pelo arquivo SQL separado. */
export function nativeOwnPersonaFixture(input: {
  avatar: AvatarRepository
  room: RoomRepository
  coins: GamificationRepository
  rewards: AwardGamificationService
  clock: () => Date
  morada?: MoradaHouseService
  creators: ReadonlyMap<string, string>
  authority?: CurrentLearningActorAuthority
}) {
  const morada =
    input.morada ??
    new MoradaHouseService(
      {
        get: async () => null,
        compareAndSwap: async () => {
          throw new Error('Casa não configurada nesta fixture.')
        },
      },
      input.room,
      input.clock,
    )
  const coordinates = (context: LearningCreationContext) => {
    context.assertCurrent()
    const identity = context.identity
    return identity.kind === 'learner_profile'
      ? {
          userId: identity.profileId,
          accountId: identity.creatorAccountSnapshotId,
          audience: 'kids' as const,
          privileged: false,
        }
      : {
          userId: identity.accountId,
          accountId: identity.accountId,
          audience: 'adult' as const,
          privileged: false,
        }
  }
  const store: NativeOwnPersonaStore = {
    avatar: (context) => {
      const s = coordinates(context)
      return new GetAvatarService(input.avatar, input.coins).execute(
        s.userId,
        s.audience,
        s.privileged,
      )
    },
    equip: (context, body) => {
      const s = coordinates(context)
      return new EquipAvatarService(input.avatar, input.clock).execute(
        s.userId,
        s.accountId,
        s.audience,
        body,
      )
    },
    photo: (context, url) => {
      const s = coordinates(context)
      return new SetAvatarPhotoService(input.avatar, input.clock).execute(
        s.userId,
        s.accountId,
        s.audience,
        url,
      )
    },
    room: (context) => {
      const s = coordinates(context)
      return new GetRoomService(input.room, input.coins, input.morada).execute(
        s.userId,
        s.audience,
        s.privileged,
      )
    },
    saveRoom: (context, body) => {
      const s = coordinates(context)
      return new SaveRoomService(input.room, input.clock, undefined, input.morada).execute(
        s.userId,
        s.accountId,
        s.audience,
        body,
      )
    },
    house: (context) => {
      const s = coordinates(context)
      return morada.read(s.userId, s.audience)
    },
    saveHouse: (context, body) => {
      const s = coordinates(context)
      return morada.save(s.userId, s.accountId, s.audience, body)
    },
    buyAvatar: (context, id) => {
      const s = coordinates(context)
      return new BuyAvatarPartService(
        input.avatar,
        input.coins,
        input.rewards,
        input.clock,
      ).execute(s.userId, s.audience, id, s.privileged)
    },
    buyRoom: (context, id) => {
      const s = coordinates(context)
      return new BuyRoomItemService(
        input.room,
        input.coins,
        input.rewards,
        input.clock,
        input.morada,
      ).execute(s.userId, s.audience, id, s.privileged)
    },
    buyHouse: (context, id) => {
      const s = coordinates(context)
      return new BuyMoradaPieceService(input.coins, input.rewards, input.clock, morada).execute(
        s.userId,
        s.audience,
        id,
        s.privileged,
      )
    },
  }
  return new NativeOwnPersonaService({
    store,
    clock: input.clock,
    actors: input.authority ?? {
      resolve: async (actor) =>
        actor.kind === 'owned_learner_profile'
          ? Promise.reject(new Error('Injete autoridade de titularidade explícita nesta fixture.'))
          : currentLearningActorFixture(
              actor.kind === 'adult_account'
                ? {
                    kind: 'adult_account',
                    deliveryActor: actor,
                    accountId: actor.accountId,
                    role: 'customer',
                    clock: input.clock,
                    authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
                  }
                : {
                    kind: 'learner_profile',
                    deliveryActor: actor,
                    profileId: actor.actor.profileId,
                    creatorAccountSnapshotId:
                      input.creators.get(actor.actor.profileId) ?? actor.actor.profileId,
                    authorizerAccountId: actor.actor.userId,
                    familyId: randomUUID(),
                    financialOriginAccountId: null,
                    clock: input.clock,
                    authCreatedAtUTC6: '2026-01-01T00:00:00.000002Z',
                  },
            ),
    },
  })
}
