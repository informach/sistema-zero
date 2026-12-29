import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { RoomRepository } from '../../../domain/ports/room-repository.port'
import type { RoomState } from '../../../domain/room/room-catalog'
import { readRoomConfiguration, readRoomInventory } from './appearance-store'
import type { Database } from './db'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
import { roomInventory, roomState } from './schema'

export class DrizzleRoomRepository implements RoomRepository {
  constructor(
    private readonly db: Pick<Database, 'select' | 'insert'>,
    private readonly beforeSql: () => Promise<void> = async () => {},
  ) {}

  async getState(userId: string, audience: CourseAudience): Promise<RoomState | null> {
    const row = await readRoomConfiguration(this.db, userId, audience, this.beforeSql)
    return row?.state ?? null
  }

  async upsertState(
    userId: string,
    accountId: string | null,
    audience: CourseAudience,
    state: RoomState,
    now: Date,
  ): Promise<void> {
    await this.beforeSql()
    const saved = await this.db
      .insert(roomState)
      .values({
        id: randomUUID(),
        userId,
        accountId,
        ...(await institutionalProfileOriginOn(this.db, userId, accountId)),
        audience,
        state,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [roomState.userId, roomState.audience],
        // `accountId` fica de fora do update: IMUTÁVEL por perfil (só no INSERT).
        set: { state, updatedAt: now },
        where: sql`${roomState.accountId} is not distinct from ${accountId}::uuid`,
      })
      .returning({ id: roomState.id })
    if (!saved.length) throw new LearningConflictError()
  }

  async listInventory(userId: string, audience: CourseAudience): Promise<string[]> {
    return readRoomInventory(this.db, userId, audience, this.beforeSql)
  }

  async addToInventory(
    userId: string,
    audience: CourseAudience,
    itemId: string,
    now: Date,
  ): Promise<{ added: boolean }> {
    await this.beforeSql()
    const inserted = await this.db
      .insert(roomInventory)
      .values({ id: randomUUID(), userId, audience, itemId, acquiredAt: now })
      .onConflictDoNothing({
        target: [roomInventory.userId, roomInventory.audience, roomInventory.itemId],
      })
      .returning({ id: roomInventory.id })
    return { added: inserted.length > 0 }
  }
}
