import {
  world3DMultiplayerDeclare,
  world3DMultiplayerDisposed,
  world3DMultiplayerFrame,
  world3DMultiplayerHostRuntime,
  world3DMultiplayerPerson,
  world3DMultiplayerPersonPlace,
  world3DMultiplayerRendererCatch,
  world3DMultiplayerRendererTry,
  world3DMultiplayerShown,
} from './multiplayerHost'
import {
  composeWorld3DRuntimeForVariant,
  type World3DNativeHostHooks,
  world3DRuntimeForVariant,
} from './runtime'
import { WORLD_3D_WITHOUT_SCENE_VARIANT } from './sceneVariant'

/** Os ganchos privados que só a variante Multiplayer recebe. */
export const WORLD_3D_MULTIPLAYER_HOOKS: World3DNativeHostHooks = Object.freeze({
  declare: world3DMultiplayerDeclare,
  rendererTry: world3DMultiplayerRendererTry,
  rendererCatch: world3DMultiplayerRendererCatch,
  frame: world3DMultiplayerFrame,
  disposed: world3DMultiplayerDisposed,
  person: world3DMultiplayerPerson,
  personPlace: world3DMultiplayerPersonPlace,
  shown: world3DMultiplayerShown,
  host: world3DMultiplayerHostRuntime,
})

/**
 * As variantes que a prévia Multiplayer aceita: a sem o cenário do Molda (a de antes) e, desde a
 * MP-38 (29/12/2026), a completa, com o cenário (o chão, a água e a queda do cenário estão no mapa
 * publicado e o documento da partida leva o módulo das cenas). A primeira é a de antes.
 */
export const WORLD_3D_MULTIPLAYER_VARIANTS: readonly string[] = Object.freeze([
  WORLD_3D_WITHOUT_SCENE_VARIANT,
  '',
])

const composed = new Map<string, string>()

/** Carregado só pelo executor Multiplayer, separado do chunk dos jogos individuais. */
export function world3DMultiplayerRuntimeForVariant(variant: string): string {
  const cached = composed.get(variant)
  if (cached !== undefined) return cached
  const runtime = composeWorld3DRuntimeForVariant(variant, WORLD_3D_MULTIPLAYER_HOOKS)
  composed.set(variant, runtime)
  return runtime
}

/**
 * A variante Multiplayer do runtime individual que a prévia acabou de carregar, ou `null` quando
 * ele não é uma das variantes aceitas.
 */
export function world3DMultiplayerRuntimeFor(individual: string): string | null {
  for (const variant of WORLD_3D_MULTIPLAYER_VARIANTS)
    if (world3DRuntimeForVariant(variant) === individual)
      return world3DMultiplayerRuntimeForVariant(variant)
  return null
}
