/**
 * Os nomes das definições do mapa publicado do Mundo 3D nas regras (MP-38), sem o compilador do
 * mapa: quem só APRESENTA a partida (a ponte de réplicas e o início oficial da partida, que tem teto
 * de tamanho) reconhece o terreno e os obstáculos sem levar o zod e a geometria de colisão. O
 * compilador fica em `multiplayerMap.ts`, que reexporta estes nomes.
 */

/** Prefixo da definição do terreno nas regras; o resto do id são 40 caracteres do hash. */
export const WORLD_3D_TERRAIN_PREFIX = 'terreno-'

/** O começo (40 caracteres) do hash do terreno embutido nas regras, ou `null` sem mapa. */
export function world3dMapHashOf(rules: unknown): string | null {
  const entities = (rules as { entities?: readonly { id?: unknown }[] } | null)?.entities
  if (!Array.isArray(entities)) return null
  const terrain = entities.filter(
    (definition) =>
      typeof definition?.id === 'string' && definition.id.startsWith(WORLD_3D_TERRAIN_PREFIX),
  )
  if (terrain.length !== 1) return null
  const id = terrain[0]?.id
  return typeof id === 'string' && /^terreno-[0-9a-f]{40}$/.test(id)
    ? id.slice(WORLD_3D_TERRAIN_PREFIX.length)
    : null
}

/** As definições do mapa (terreno e obstáculos) não viram réplica: o visual já está no mundo. */
export function isWorld3dMapDefinition(definitionId: string): boolean {
  return definitionId.startsWith(WORLD_3D_TERRAIN_PREFIX) || definitionId.startsWith('map-')
}
