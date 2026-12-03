import type { CourseAudience } from '../../domain/course/course'
import { InsufficientCoinsError } from '../../domain/gamification/coins.errors'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { RoomRepository } from '../../domain/ports/room-repository.port'
import {
  RoomItemFreeError,
  RoomItemNotFoundError,
  RoomItemNotPurchasableError,
} from '../../domain/room/room.errors'
import {
  ROOM_FLOORS_BY_ID,
  ROOM_ITEMS_BY_ID,
  ROOM_LIGHTINGS_BY_ID,
  ROOM_THEMES_BY_ID,
} from '../../domain/room/room-catalog'
import type { AwardGamificationService } from '../gamification/award-gamification.service'
import type { MoradaHouseService } from './morada-house.service'

export interface BuyRoomItemResult {
  alreadyOwned: boolean
  balance: number
  /** `true` = equipe (passe livre): moedas virtuais ilimitadas — a UI mostra ∞. */
  unlimited?: boolean
}

/** Item, tema, piso OU luz do quarto (catálogos distintos, ids sem colisão). */
function roomThing(id: string): { tier: 'free' | 'coins' | 'trophy'; price: number } | null {
  const found =
    ROOM_ITEMS_BY_ID.get(id) ??
    ROOM_THEMES_BY_ID.get(id) ??
    ROOM_FLOORS_BY_ID.get(id) ??
    ROOM_LIGHTINGS_BY_ID.get(id)
  return found ? { tier: found.tier, price: found.price } : null
}

/**
 * Compra um item OU tema PAGO do quarto com moedas Zappy. Robusto a duplo-clique:
 * cobra ANTES (idempotente por `room-buy:<user>:<id>`) e garante o inventário depois.
 * Já possuído → no-op (não cobra). Cosmético puro. Espelha o `BuyAvatarPartService`.
 */
export class BuyRoomItemService {
  constructor(
    private readonly room: RoomRepository,
    private readonly coins: Pick<GamificationRepository, 'getBalance' | 'spendCoins'>,
    private readonly gamification: Pick<AwardGamificationService, 'awardRoomItemBuy'>,
    private readonly clock: () => Date,
    private readonly morada?: Pick<MoradaHouseService, 'assertLegacyWritable'>,
  ) {}

  async execute(
    userId: string,
    audience: CourseAudience,
    itemId: string,
    privileged = false,
  ): Promise<BuyRoomItemResult> {
    await this.morada?.assertLegacyWritable(userId, audience)
    const thing = roomThing(itemId)
    if (!thing) throw new RoomItemNotFoundError()
    if (thing.tier === 'free') throw new RoomItemFreeError()
    // Troféu é GANHO por conquista, nunca comprado (07/2026).
    if (thing.tier === 'trophy') throw new RoomItemNotPurchasableError()

    const owned = await this.room.listInventory(userId, audience)
    if (owned.includes(itemId)) {
      return {
        alreadyOwned: true,
        balance: await this.coins.getBalance(userId, audience),
        ...(privileged ? { unlimited: true } : {}),
      }
    }

    const now = this.clock()
    // Débito + posse na MESMA transação (atômico): `grantInventory` grava o item junto com o
    // gasto — nunca cobra sem entregar. Recupera a posse no caminho ALREADY_SPENT (retry).
    // Equipe (passe livre): `amount: 0` entrega o item sem debitar — moedas virtuais ilimitadas.
    const spend = await this.coins.spendCoins({
      userId,
      audience,
      amount: privileged ? 0 : thing.price,
      reason: 'spend_room',
      idempotencyKey: `room-buy:${userId}:${itemId}`,
      now,
      grantInventory: { scope: 'room', itemId },
    })
    if (!spend.ok && spend.code === 'INSUFFICIENT_BALANCE') throw new InsufficientCoinsError()
    // Marco de missão "decorar o quarto" (amount 0, idempotente por item → sem loop
    // de moeda: a missão dá só XP no claim, e re-comprar o mesmo item não refarma).
    await this.gamification.awardRoomItemBuy({
      userId,
      accountId: userId,
      itemId,
      audience,
      privileged,
    })
    return {
      alreadyOwned: false,
      balance: spend.ok ? spend.balanceAfter : spend.balance,
      ...(privileged ? { unlimited: true } : {}),
    }
  }
}
