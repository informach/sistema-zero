import { randomUUID } from 'node:crypto'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { type AvatarConfig, defaultAvatarConfig } from '../../../domain/avatar/avatar-config'
import type { CourseAudience } from '../../../domain/course/course'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { AvatarRepository } from '../../../domain/ports/avatar-repository.port'
import { readAvatarConfiguration } from './appearance-store'
import type { Database } from './db'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
import { avatarConfigs, avatarInventory } from './schema'

export class DrizzleAvatarRepository implements AvatarRepository {
  constructor(
    private readonly db: Pick<Database, 'select' | 'insert'>,
    private readonly beforeSql: () => Promise<void> = async () => {},
  ) {}

  async getConfig(userId: string, audience: CourseAudience): Promise<AvatarConfig | null> {
    const row = await readAvatarConfiguration(this.db, userId, audience, this.beforeSql)
    return row?.equipped ?? null
  }

  async upsertConfig(
    userId: string,
    accountId: string | null,
    audience: CourseAudience,
    config: AvatarConfig,
    now: Date,
  ): Promise<void> {
    await this.beforeSql()
    const saved = await this.db
      .insert(avatarConfigs)
      .values({
        id: randomUUID(),
        userId,
        accountId,
        ...(await institutionalProfileOriginOn(this.db, userId, accountId)),
        audience,
        equipped: config,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [avatarConfigs.userId, avatarConfigs.audience],
        // `accountId` fica de fora do update: IMUTÁVEL por perfil (gravado só no INSERT).
        set: { equipped: config, updatedAt: now },
        where: sql`${avatarConfigs.accountId} is not distinct from ${accountId}::uuid`,
      })
      .returning({ id: avatarConfigs.id })
    if (!saved.length) throw new LearningConflictError()
  }

  async listInventory(userId: string, audience: CourseAudience): Promise<string[]> {
    await this.beforeSql()
    const rows = await this.db
      .select({ partId: avatarInventory.partId })
      .from(avatarInventory)
      .where(and(eq(avatarInventory.userId, userId), eq(avatarInventory.audience, audience)))
    return rows.map((r) => r.partId)
  }

  async addToInventory(
    userId: string,
    audience: CourseAudience,
    partId: string,
    now: Date,
  ): Promise<{ added: boolean }> {
    await this.beforeSql()
    const inserted = await this.db
      .insert(avatarInventory)
      .values({ id: randomUUID(), userId, audience, partId, acquiredAt: now })
      .onConflictDoNothing({
        target: [avatarInventory.userId, avatarInventory.audience, avatarInventory.partId],
      })
      .returning({ id: avatarInventory.id })
    return { added: inserted.length > 0 }
  }

  async getPhotoUrl(userId: string, audience: CourseAudience): Promise<string | null> {
    await this.beforeSql()
    const [row] = await this.db
      .select({ photoUrl: avatarConfigs.photoUrl })
      .from(avatarConfigs)
      .where(and(eq(avatarConfigs.userId, userId), eq(avatarConfigs.audience, audience)))
      .limit(1)
    return row?.photoUrl ?? null
  }

  async listPhotoUrlsByProfileIds(
    profileIds: string[],
    audience: CourseAudience,
  ): Promise<Map<string, string>> {
    const map = new Map<string, string>()
    if (profileIds.length === 0) return map
    await this.beforeSql()
    const rows = await this.db
      .select({ userId: avatarConfigs.userId, photoUrl: avatarConfigs.photoUrl })
      .from(avatarConfigs)
      .where(and(inArray(avatarConfigs.userId, profileIds), eq(avatarConfigs.audience, audience)))
    for (const row of rows) if (row.photoUrl) map.set(row.userId, row.photoUrl)
    return map
  }

  async setPhotoUrl(
    userId: string,
    accountId: string | null,
    audience: CourseAudience,
    photoUrl: string,
    now: Date,
  ): Promise<void> {
    await this.beforeSql()
    const saved = await this.db
      .insert(avatarConfigs)
      .values({
        id: randomUUID(),
        userId,
        accountId,
        ...(await institutionalProfileOriginOn(this.db, userId, accountId)),
        audience,
        // A linha pode nascer pela FOTO (antes de equipar) → semeia a config default.
        equipped: defaultAvatarConfig(userId),
        photoUrl,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [avatarConfigs.userId, avatarConfigs.audience],
        // Só a foto: NÃO toca `equipped` (preserva o que a criança montou) nem `accountId`.
        set: { photoUrl, updatedAt: now },
        where: sql`${avatarConfigs.accountId} is not distinct from ${accountId}::uuid`,
      })
      .returning({ id: avatarConfigs.id })
    if (!saved.length) throw new LearningConflictError()
  }
}
