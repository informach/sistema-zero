import type { SpaceViewMode } from './kids-space-view-client'

export const WALL_CHANNEL_SLUG = 'parede'

/**
 * O canal que abre o espaço. No mural, o `parede` (o Mural dos Criadores, a clínica e o projeto)
 * ou, sem ele, o primeiro canal: no mural da escola o hub só devolve o canal do segmento da criança
 * (lote 17). Nenhum canal (a criança da escola sem ano) = `null`.
 */
export function pickInitialChannel<T extends { slug: string }>(
  channels: T[],
  mode: SpaceViewMode,
): T | null {
  if (mode === 'wall')
    return channels.find((channel) => channel.slug === WALL_CHANNEL_SLUG) ?? channels[0] ?? null
  return channels[0] ?? null
}
