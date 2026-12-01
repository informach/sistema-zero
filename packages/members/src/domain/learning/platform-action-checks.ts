import type { PlatformActionResult } from '@sistemazero/core/learning'
import type { PalettePreference } from '@sistemazero/core/palette'
import { type AvatarConfig, canonicalizeAvatarConfig } from '../avatar/avatar-config'
import {
  canonicalizeRoomState,
  DEFAULT_ROOM_FLOOR,
  DEFAULT_ROOM_LIGHTING,
  DEFAULT_ROOM_THEME,
  DEFAULT_ROOM_WALL_COLORS,
  type RoomState,
} from '../room/room-catalog'

export function checkAvatarCustomization(
  raw: AvatarConfig | null,
  userId: string,
): PlatformActionResult {
  const saved = canonicalizeAvatarConfig(raw, userId),
    passed = saved.customized === true
  return {
    action: 'customize-avatar',
    passed,
    feedback: passed
      ? 'Seu avatar está com a sua cara!'
      : 'Seu avatar ainda está no padrão. Escolha uma peça ou uma cor diferente e salve.',
    ...(passed ? { avatarSlots: saved.slots } : {}),
  }
}

export function checkRoomCustomization(
  raw: RoomState | null,
  inventory: readonly string[],
): PlatformActionResult {
  const saved = canonicalizeRoomState(raw, new Set(inventory))
  const passed =
    saved.theme !== DEFAULT_ROOM_THEME ||
    saved.placedItems.length > 0 ||
    saved.pet !== null ||
    Boolean(
      saved.wallColors?.left &&
        saved.wallColors.left.toLowerCase() !== DEFAULT_ROOM_WALL_COLORS.left,
    ) ||
    Boolean(
      saved.wallColors?.right &&
        saved.wallColors.right.toLowerCase() !== DEFAULT_ROOM_WALL_COLORS.right,
    ) ||
    Boolean(saved.floor && saved.floor !== DEFAULT_ROOM_FLOOR) ||
    Boolean(saved.lighting && saved.lighting !== DEFAULT_ROOM_LIGHTING)
  return {
    action: 'customize-room',
    passed,
    feedback: passed
      ? 'Seu quarto já tem o seu toque!'
      : 'Decore seu quarto com um item ou uma nova aparência e salve antes de verificar.',
  }
}

export function checkPaletteCustomization(palette: PalettePreference): PlatformActionResult {
  const passed = palette !== null
  return {
    action: 'change-theme',
    passed,
    feedback: passed
      ? 'Sua cor está guardada no seu perfil!'
      : 'Vá em Meu perfil, escolha a sua cor e volte aqui para eu conferir.',
    ...(palette ? { palette } : {}),
  }
}
