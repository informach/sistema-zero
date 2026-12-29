import type { SpaceViewMode } from './kids-space-view-client'

export const WALL_CHANNEL_SLUG = 'parede'

/**
 * O canal que abre o espaço. No mural, o `parede` (o Mural dos Criadores) ou, sem ele, o primeiro
 * canal que o hub devolveu. Nenhum canal = `null`.
 */
export function pickInitialChannel<T extends { slug: string }>(
  channels: T[],
  mode: SpaceViewMode,
): T | null {
  if (mode === 'wall')
    return channels.find((channel) => channel.slug === WALL_CHANNEL_SLUG) ?? channels[0] ?? null
  return channels[0] ?? null
}
