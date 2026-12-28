import {
  gameThreeDMultiplayerCreated,
  gameThreeDMultiplayerDeclare,
  gameThreeDMultiplayerFrame,
  gameThreeDMultiplayerHostRuntime,
  gameThreeDMultiplayerRemoved,
  gameThreeDMultiplayerRendererCatch,
  gameThreeDMultiplayerRendererTry,
  gameThreeDMultiplayerReset,
  gameThreeDMultiplayerWorldDisposed,
} from './multiplayerHost'
import { GAME_3D_WITHOUT_PLATFORM_VARIANT } from './platformKitVariant'
import {
  composeGameThreeDRuntimeForVariant,
  type GameThreeDNativeHostHooks,
  gameThreeDRuntimeForVariant,
} from './runtime'
import { GAME_3D_WITHOUT_SCENE_VARIANT } from './sceneVariant'

/** Os ganchos privados que só a variante Multiplayer recebe. */
export const GAME_3D_MULTIPLAYER_HOOKS: GameThreeDNativeHostHooks = Object.freeze({
  declare: gameThreeDMultiplayerDeclare,
  created: gameThreeDMultiplayerCreated,
  removed: gameThreeDMultiplayerRemoved,
  worldDisposed: gameThreeDMultiplayerWorldDisposed,
  frame: gameThreeDMultiplayerFrame,
  reset: gameThreeDMultiplayerReset,
  rendererTry: gameThreeDMultiplayerRendererTry,
  rendererCatch: gameThreeDMultiplayerRendererCatch,
  host: gameThreeDMultiplayerHostRuntime,
})

/**
 * As variantes que a prévia Multiplayer aceita: com ou sem o Kit Plataforma, e com ou sem o
 * cenário do Molda (MP-36, 28/12/2026: a colisão do cenário está no kernel e o documento da partida
 * leva o módulo das cenas). As duas primeiras são as de antes, na mesma ordem.
 */
export const GAME_3D_MULTIPLAYER_VARIANTS: readonly string[] = Object.freeze([
  GAME_3D_WITHOUT_SCENE_VARIANT,
  `${GAME_3D_WITHOUT_PLATFORM_VARIANT}+${GAME_3D_WITHOUT_SCENE_VARIANT}`,
  '',
  GAME_3D_WITHOUT_PLATFORM_VARIANT,
])

const composed = new Map<string, string>()

/** Carregado só pelo executor Multiplayer, separado do chunk dos jogos individuais. */
export function gameThreeDMultiplayerRuntimeForVariant(variant: string): string {
  const cached = composed.get(variant)
  if (cached !== undefined) return cached
  const runtime = composeGameThreeDRuntimeForVariant(variant, GAME_3D_MULTIPLAYER_HOOKS)
  composed.set(variant, runtime)
  return runtime
}

/**
 * A variante Multiplayer do runtime individual que a prévia acabou de carregar, ou `null` quando
 * ele não é uma das variantes aceitas.
 */
export function gameThreeDMultiplayerRuntimeFor(individual: string): string | null {
  for (const variant of GAME_3D_MULTIPLAYER_VARIANTS)
    if (gameThreeDRuntimeForVariant(variant) === individual)
      return gameThreeDMultiplayerRuntimeForVariant(variant)
  return null
}

/**
 * A mesma troca, só para as variantes SEM o cenário do Molda: a do projeto de Código (Pro), cujo
 * executor ainda não leva o módulo das cenas (MP-44; a tabela das cópias do Pro não muda).
 */
export function gameThreeDMultiplayerRuntimeWithoutSceneFor(individual: string): string | null {
  for (const variant of GAME_3D_MULTIPLAYER_VARIANTS.slice(0, 2))
    if (gameThreeDRuntimeForVariant(variant) === individual)
      return gameThreeDMultiplayerRuntimeForVariant(variant)
  return null
}
