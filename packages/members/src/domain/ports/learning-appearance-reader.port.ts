import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { AvatarConfig } from '../avatar/avatar-config'
import type { RoomState } from '../room/room-catalog'

/** Private profile state used by server lesson checks, separate from commerce and reporting authority. */
export interface LearningAppearanceReader {
  avatar(context: LearningStorageContext): Promise<AvatarConfig | null>
  room(context: LearningStorageContext): Promise<{ state: RoomState | null; inventory: string[] }>
}
