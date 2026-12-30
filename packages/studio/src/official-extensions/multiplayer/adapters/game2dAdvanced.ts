/** Jogo 2D Avançado: horizontal movement is continuous; jumping is one tick (top-down: x and y). */
import type { Game2dAdvancedRuntimeBridge } from '../adapter-runtime-contract'
import { GAME_2D_ADVANCED_PRESENTATION } from './game2dAdvancedPhysics'
import { game2dAdvancedControls } from './game2dAdvancedRuntimeBridge'
import { createReplicaAdapter } from './replicaAdapter'

export function createGame2dAdvancedAdapter(runtime: Game2dAdvancedRuntimeBridge) {
  return createReplicaAdapter(runtime, GAME_2D_ADVANCED_PRESENTATION, (rules) => {
    const movement = game2dAdvancedControls(rules).movement
    // Na aventura, andar, cima/baixo, correr e o pulo segurado são contínuos; o aperto é o pulso.
    // Visto de cima, os dois eixos são contínuos e não há pulo.
    return movement
      ? { action: movement.action, axes: movement.campaign ? 4 : movement.topDown ? 2 : 1 }
      : null
  })
}
