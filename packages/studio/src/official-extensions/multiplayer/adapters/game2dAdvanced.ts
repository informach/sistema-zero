/** Jogo 2D Avançado: horizontal movement is continuous; jumping is one tick. */
import type { Game2dAdvancedRuntimeBridge } from '../adapter-runtime-contract'
import { GAME_2D_ADVANCED_PRESENTATION } from './game2dAdvancedPhysics'
import { game2dAdvancedControls } from './game2dAdvancedRuntimeBridge'
import { createReplicaAdapter } from './replicaAdapter'

export function createGame2dAdvancedAdapter(runtime: Game2dAdvancedRuntimeBridge) {
  return createReplicaAdapter(runtime, GAME_2D_ADVANCED_PRESENTATION, (rules) => {
    const movement = game2dAdvancedControls(rules).movement
    return movement ? { action: movement.action, axes: 1 } : null
  })
}
