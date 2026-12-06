import { TEAM_ROLES } from '@sistemazero/core/identity'
import { and, eq, sql } from 'drizzle-orm'
import { BuyAvatarPartService } from '../../../application/avatar/buy-avatar-part.service'
import { EquipAvatarService } from '../../../application/avatar/equip-avatar.service'
import { GetAvatarService } from '../../../application/avatar/get-avatar.service'
import { SetAvatarPhotoService } from '../../../application/avatar/set-avatar-photo.service'
import { toGamificationDeltaView } from '../../../application/mappers/views'
import type { NativeOwnPersonaStore } from '../../../application/persona/native-own-persona.service'
import { BuyMoradaPieceService } from '../../../application/room/buy-morada-piece.service'
import { BuyRoomItemService } from '../../../application/room/buy-room-item.service'
import { GetRoomService } from '../../../application/room/get-room.service'
import { MoradaHouseService } from '../../../application/room/morada-house.service'
import { SaveRoomService } from '../../../application/room/save-room.service'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import { avatarPartBuyEvents, roomItemBuyEvents } from '../../../domain/gamification/persona-awards'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { GamificationRepository } from '../../../domain/ports/gamification-repository.port'
import { DrizzleAvatarRepository } from './avatar.repository'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { DrizzleGamificationRepository, spendCoinsInTransaction } from './gamification.repository'
import {
  type LearningStorageSqlBudget,
  withLearningStorageRead,
  withLearningStorageWrite,
} from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { DrizzleMoradaHouseRepository } from './morada-house.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import { DrizzleRoomRepository } from './room.repository'
import { gamificationProfiles } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Serviços e stores existentes, sob uma única identidade/janela/transação. */
export class DrizzleNativeOwnPersonaRepository implements NativeOwnPersonaStore {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly photoPrefixes: readonly string[] = [],
  ) {}

  private async qualify(
    tx: Transaction,
    context: LearningCreationContext,
    write: boolean,
    budget: LearningStorageSqlBudget,
  ) {
    const owner = learningSubjectCoordinates(context.identity),
      audience = learningAudience(context.identity.kind)
    await budget()
    const [state] = await tx.execute<{
      historical: boolean
      divergent: boolean
      anchored: boolean
    }>(sql`
      with owned as (
        select account_id as origin from members.avatar_configs where user_id=${owner.userId}::uuid and audience=${audience}
        union all select account_id from members.room_state where user_id=${owner.userId}::uuid and audience=${audience}
        union all select account_id from members.morada_houses where user_id=${owner.userId}::uuid and audience=${audience}
        union all select account_id from members.gamification_profiles where user_id=${owner.userId}::uuid and audience=${audience}
      ) select (exists(select 1 from owned)
        or exists(select 1 from members.avatar_inventory where user_id=${owner.userId}::uuid and audience=${audience})
        or exists(select 1 from members.room_inventory where user_id=${owner.userId}::uuid and audience=${audience})) as historical,
        exists(select 1 from owned where origin is distinct from ${owner.accountId}::uuid) as divergent,
        exists(select 1 from members.creation_subject_generations where subject_kind=${context.identity.kind}
          and subject_id=${owner.userId}::uuid) as anchored`)
    if (!state || state.divergent || (state.historical && !state.anchored))
      throw new LearningSubjectClassificationRequiredError()
    await qualifyCreationSubjectGeneration(tx, context, write, budget, 'persona')
  }

  private async run<T>(
    context: LearningCreationContext,
    write: boolean,
    operation: (services: ReturnType<DrizzleNativeOwnPersonaRepository['services']>) => Promise<T>,
  ): Promise<T> {
    context.assertCurrent()
    const work = async (tx: Transaction, budget: LearningStorageSqlBudget) => {
      const beforeSql = async () => {
        context.assertCurrent()
        await budget()
        context.assertCurrent()
      }
      await this.qualify(tx, context, write, beforeSql)
      const result = await operation(this.services(tx, context, beforeSql))
      context.assertCurrent()
      return result
    }
    return withPrivateLearningStorage(() =>
      write
        ? withLearningStorageWrite(
            this.db,
            context.storage,
            this.clock,
            (tx, _identity, _at, budget) => work(tx, budget),
          )
        : withLearningStorageRead(this.db, context.storage, this.clock, (tx, _identity, budget) =>
            work(tx, budget),
          ),
    )
  }

  private services(
    tx: Transaction,
    context: LearningCreationContext,
    beforeSql: LearningStorageSqlBudget,
  ) {
    const identity = context.identity,
      owner = learningSubjectCoordinates(identity),
      audience = learningAudience(identity.kind),
      privileged =
        identity.kind === 'adult_account' &&
        TEAM_ROLES.some((role) => role === context.currentRole),
      avatar = new DrizzleAvatarRepository(tx, beforeSql),
      room = new DrizzleRoomRepository(tx, beforeSql),
      houses = new DrizzleMoradaHouseRepository(tx, beforeSql),
      morada = new MoradaHouseService(houses, room, this.clock),
      coins: Pick<GamificationRepository, 'getBalance' | 'spendCoins'> = {
        getBalance: async (userId, targetAudience) => {
          await beforeSql()
          const [row] = await tx
            .select({ balance: gamificationProfiles.coinBalance })
            .from(gamificationProfiles)
            .where(
              and(
                eq(gamificationProfiles.userId, userId),
                eq(gamificationProfiles.audience, targetAudience),
              ),
            )
            .limit(1)
          return row?.balance ?? 0
        },
        spendCoins: (input) => spendCoinsInTransaction(tx, input, beforeSql),
      },
      award = async (events: ReturnType<typeof roomItemBuyEvents>) => {
        const now = new Date(context.assertCurrent()),
          result = await new DrizzleGamificationRepository(
            this.db,
            this.clock,
          ).awardForSubjectInTransaction(
            tx,
            identity,
            {
              userId: owner.userId,
              accountId: owner.accountId,
              audience,
              events,
              now,
              today: localDateSaoPaulo(now),
              privileged,
            },
            beforeSql,
          )
        return toGamificationDeltaView(result)
      },
      rewards = {
        awardRoomItemBuy: (input: { itemId: string }) => award(roomItemBuyEvents(input.itemId)),
        awardAvatarPartBuy: (input: { partId: string }) => award(avatarPartBuyEvents(input.partId)),
      }
    return {
      owner,
      audience,
      privileged,
      avatar: new GetAvatarService(avatar, coins),
      equip: new EquipAvatarService(avatar, this.clock),
      photo: new SetAvatarPhotoService(avatar, this.clock, this.photoPrefixes),
      room: new GetRoomService(room, coins, morada),
      saveRoom: new SaveRoomService(room, this.clock, undefined, morada),
      morada,
      buyAvatar: new BuyAvatarPartService(avatar, coins, rewards, this.clock),
      buyRoom: new BuyRoomItemService(room, coins, rewards, this.clock, morada),
      buyHouse: new BuyMoradaPieceService(coins, rewards, this.clock, morada),
    }
  }

  avatar(context: LearningCreationContext) {
    return this.run(context, false, (s) =>
      s.avatar.execute(s.owner.userId, s.audience, s.privileged),
    )
  }
  equip(context: LearningCreationContext, input: Parameters<EquipAvatarService['execute']>[3]) {
    return this.run(context, true, (s) =>
      s.equip.execute(s.owner.userId, s.owner.accountId, s.audience, input),
    )
  }
  photo(context: LearningCreationContext, url: string) {
    return this.run(context, true, (s) =>
      s.photo.execute(s.owner.userId, s.owner.accountId, s.audience, url),
    )
  }
  room(context: LearningCreationContext) {
    return this.run(context, false, (s) => s.room.execute(s.owner.userId, s.audience, s.privileged))
  }
  saveRoom(context: LearningCreationContext, input: Parameters<SaveRoomService['execute']>[3]) {
    return this.run(context, true, (s) =>
      s.saveRoom.execute(s.owner.userId, s.owner.accountId, s.audience, input),
    )
  }
  house(context: LearningCreationContext) {
    return this.run(context, false, (s) => s.morada.read(s.owner.userId, s.audience))
  }
  saveHouse(context: LearningCreationContext, input: Parameters<MoradaHouseService['save']>[3]) {
    return this.run(context, true, (s) =>
      s.morada.save(s.owner.userId, s.owner.accountId, s.audience, input),
    )
  }
  buyAvatar(context: LearningCreationContext, id: string) {
    return this.run(context, true, (s) =>
      s.buyAvatar.execute(s.owner.userId, s.audience, id, s.privileged),
    )
  }
  buyRoom(context: LearningCreationContext, id: string) {
    return this.run(context, true, (s) =>
      s.buyRoom.execute(s.owner.userId, s.audience, id, s.privileged),
    )
  }
  buyHouse(context: LearningCreationContext, id: string) {
    return this.run(context, true, (s) =>
      s.buyHouse.execute(s.owner.userId, s.audience, id, s.privileged),
    )
  }
}
