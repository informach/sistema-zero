import { and, eq } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { Database } from './db'
import { avatarConfigs, roomInventory, roomState } from './schema'

type Store = Pick<Database, 'select'>

export async function readAvatarConfiguration(
  store: Store,
  userId: string,
  audience: CourseAudience,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [row] = await store
    .select({ equipped: avatarConfigs.equipped, accountId: avatarConfigs.accountId })
    .from(avatarConfigs)
    .where(and(eq(avatarConfigs.userId, userId), eq(avatarConfigs.audience, audience)))
    .limit(1)
  return row ?? null
}

export async function readRoomConfiguration(
  store: Store,
  userId: string,
  audience: CourseAudience,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [row] = await store
    .select({ state: roomState.state, accountId: roomState.accountId })
    .from(roomState)
    .where(and(eq(roomState.userId, userId), eq(roomState.audience, audience)))
    .limit(1)
  return row ?? null
}

export async function readRoomInventory(
  store: Store,
  userId: string,
  audience: CourseAudience,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const rows = await store
    .select({ itemId: roomInventory.itemId })
    .from(roomInventory)
    .where(and(eq(roomInventory.userId, userId), eq(roomInventory.audience, audience)))
  return rows.map((row) => row.itemId)
}
