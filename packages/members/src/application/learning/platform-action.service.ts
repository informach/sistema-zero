import type { PlatformAction, PlatformActionResult } from '@sistemazero/core/learning'
import type { CourseAudience } from '../../domain/course/course'
import {
  checkAvatarCustomization,
  checkPaletteCustomization,
  checkRoomCustomization,
} from '../../domain/learning/platform-action-checks'
import type { AvatarRepository } from '../../domain/ports/avatar-repository.port'
import type { ProfilePreferencesRepository } from '../../domain/ports/profile-preferences-repository.port'
import type { RoomRepository } from '../../domain/ports/room-repository.port'

export class PlatformActionService {
  constructor(
    private readonly avatars: AvatarRepository,
    private readonly rooms: RoomRepository,
    private readonly preferences: ProfilePreferencesRepository,
  ) {}

  async check(
    userId: string,
    audience: CourseAudience,
    action: PlatformAction,
  ): Promise<PlatformActionResult> {
    if (action === 'customize-avatar')
      return checkAvatarCustomization(await this.avatars.getConfig(userId, audience), userId)
    if (action === 'customize-room') {
      const [raw, inventory] = await Promise.all([
        this.rooms.getState(userId, audience),
        this.rooms.listInventory(userId, audience),
      ])
      return checkRoomCustomization(raw, inventory)
    }
    // ⭐ A régua é "ESCOLHEU uma cor", não "escolheu a cor X": ela sobrevive a paleta nova, a
    // paleta que sai do catálogo e ao fim do tema Pink. Antes ela cobrava `theme === 'pink'`, o
    // que um seletor de cores quebraria em silêncio — a criança escolheria roxo e a aula diria
    // que ela não fez nada. `null` = nunca escolheu.
    const palette = await this.preferences.getPalette(userId)
    return checkPaletteCustomization(palette)
  }
}
