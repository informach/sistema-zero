import type { SpaceViewMode } from './kids-space-view-client'

// Só na apresentação do Clube enquanto o Arquipélago está em validação.
// O perfil infantil não herda o papel administrativo do responsável.
export function podeVerFotosDoArquipelago(
  session: {
    role?: string | null
    activeProfile?: unknown
    kids?: unknown
  } | null,
) {
  return Boolean(
    session &&
      !session.kids &&
      !session.activeProfile &&
      (session.role === 'admin' || session.role === 'superadmin'),
  )
}

export function canaisVisiveis<T extends { slug: string }>(
  channels: T[],
  space: string,
  podeVerFotos: boolean,
): T[] {
  if (space !== 'clube-dos-criadores' || podeVerFotos) return channels
  return channels.filter((item) => item.slug !== 'fotos-do-arquipelago')
}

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
