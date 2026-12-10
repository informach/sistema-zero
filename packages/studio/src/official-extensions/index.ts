import type { ExtensionDefinition } from '#extensions'
import { cenaVivaExtension } from './cena-viva'
import { gameTwoDExtension } from './game-2d'
import { gameKitExtension } from './game-2d-advanced'
import { gameThreeDExtension } from './game-3d'
import { gameKit3DExtension } from './game-3d-advanced'
import { multiplayerExtension } from './multiplayer'
import { trainingGameExtension } from './training-game'
import { worldThreeDExtension } from './world-3d'

/**
 * Catálogo oficial de extensões. É a única fonte da verdade: manifestos,
 * blocos e contratos de lifecycle são síncronos; runtimes e exemplos são chunks
 * locais carregados pelos providers compartilhados. Não há fetch remoto nem
 * marketplace. Para adicionar
 * uma extensão nova, edite este array E passe pelo processo de revisão descrito
 * em docs/EXTENSIONS.md.
 */
export const OFFICIAL_CATALOG: readonly ExtensionDefinition[] = Object.freeze([
  gameTwoDExtension,
  gameKitExtension,
  gameThreeDExtension,
  gameKit3DExtension,
  worldThreeDExtension,
  // Complemento (não é motor): oculto na loja até a partida online existir.
  multiplayerExtension,
  trainingGameExtension,
  // Blocos só com figura para as faixas Faísca e Explorador (liberada no C7b-a).
  cenaVivaExtension,
])

export function findExtension(id: string): ExtensionDefinition | undefined {
  return OFFICIAL_CATALOG.find((e) => e.manifest.id === id)
}

export * from './cena-viva'
export * from './game-2d'
export * from './game-2d-advanced'
export * from './game-3d'
export * from './game-3d-advanced'
export * from './multiplayer'
export * from './training-game'
export * from './world-3d'
