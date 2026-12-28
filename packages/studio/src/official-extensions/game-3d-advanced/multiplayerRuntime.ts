import {
  gameKit3DMultiplayerCamera,
  gameKit3DMultiplayerCreated,
  gameKit3DMultiplayerDeclare,
  gameKit3DMultiplayerDisposed,
  gameKit3DMultiplayerFrame,
  gameKit3DMultiplayerHostRuntime,
  gameKit3DMultiplayerReleased,
  gameKit3DMultiplayerRemoved,
  gameKit3DMultiplayerRendererCatch,
  gameKit3DMultiplayerRendererTry,
  gameKit3DMultiplayerReset,
} from './multiplayerHost'
import {
  composeGameKit3DRuntimeForVariant,
  type GameKit3DNativeHostHooks,
  gameKit3DRuntimeForVariant,
} from './runtime'
import { GAME_KIT_3D_WITHOUT_SCENE_VARIANT } from './sceneVariant'

/** Os ganchos privados que só a variante Multiplayer recebe. */
export const GAME_KIT_3D_MULTIPLAYER_HOOKS: GameKit3DNativeHostHooks = Object.freeze({
  declare: gameKit3DMultiplayerDeclare,
  rendererTry: gameKit3DMultiplayerRendererTry,
  rendererCatch: gameKit3DMultiplayerRendererCatch,
  created: gameKit3DMultiplayerCreated,
  removed: gameKit3DMultiplayerRemoved,
  released: gameKit3DMultiplayerReleased,
  frame: gameKit3DMultiplayerFrame,
  disposed: gameKit3DMultiplayerDisposed,
  host: gameKit3DMultiplayerHostRuntime,
  reset: gameKit3DMultiplayerReset,
  camera: gameKit3DMultiplayerCamera,
})

/**
 * As variantes que a prévia Multiplayer aceita, sem a aba Investigar: a sem o cenário do Molda e,
 * desde a MP-37 (28/12/2026), a completa, com o cenário (a colisão do cenário está no kernel e o
 * documento da partida leva o módulo das cenas). A primeira é a de antes.
 */
export const GAME_KIT_3D_MULTIPLAYER_VARIANTS: readonly string[] = Object.freeze([
  GAME_KIT_3D_WITHOUT_SCENE_VARIANT,
  '',
])

const composed = new Map<string, string>()

/** Carregado só pelo executor Multiplayer, separado do chunk dos jogos individuais. */
export function gameKit3DMultiplayerRuntimeForVariant(variant: string): string {
  const cached = composed.get(variant)
  if (cached !== undefined) return cached
  const runtime = composeGameKit3DRuntimeForVariant(variant, GAME_KIT_3D_MULTIPLAYER_HOOKS)
  composed.set(variant, runtime)
  return runtime
}

/**
 * A variante Multiplayer do runtime individual que a prévia acabou de carregar, ou `null` quando
 * ele não é uma das variantes aceitas (por exemplo, o motor com a aba Investigar).
 */
export function gameKit3DMultiplayerRuntimeFor(individual: string): string | null {
  for (const variant of GAME_KIT_3D_MULTIPLAYER_VARIANTS)
    if (gameKit3DRuntimeForVariant(variant) === individual)
      return gameKit3DMultiplayerRuntimeForVariant(variant)
  return null
}

/**
 * A mesma troca, só para a variante SEM o cenário do Molda: a do projeto de Código (Pro), cujo
 * executor ainda não leva o módulo das cenas (MP-44; a tabela das cópias do Pro não muda), como
 * `gameThreeDMultiplayerRuntimeWithoutSceneFor` no Jogo 3D.
 */
export function gameKit3DMultiplayerRuntimeWithoutSceneFor(individual: string): string | null {
  return gameKit3DRuntimeForVariant(GAME_KIT_3D_WITHOUT_SCENE_VARIANT) === individual
    ? gameKit3DMultiplayerRuntimeForVariant(GAME_KIT_3D_WITHOUT_SCENE_VARIANT)
    : null
}
