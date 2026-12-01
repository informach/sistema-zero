import type { EngineId, RulesArtifact } from '@sistemazero/core/multiplayer'

const ENGINES_2D: ReadonlySet<EngineId> = new Set<EngineId>([
  'game-2d',
  'game-2d-advanced',
  'python-turtle',
  'python-pgzero',
  'python-pygame',
  'python-raylib-2d',
])

/** A dimensão que as regras precisam ter em cada motor (compilador e leitor do projeto). */
export function multiplayerEngineDimension(engineId: EngineId): RulesArtifact['dimension'] {
  return ENGINES_2D.has(engineId) ? '2d' : '3d'
}
