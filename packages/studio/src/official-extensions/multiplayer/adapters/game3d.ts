/** Jogo 3D: the canonical reconciliation owns bindings, input, privacy and effect deduplication. */
import type { Game3dRuntimeBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { GAME_3D_PRESENTATION } from './game3dPresentation'
import { createReplicaAdapter } from './replicaAdapter'

export function createGame3dAdapter(runtime: Game3dRuntimeBridge) {
  return createReplicaAdapter(
    runtime,
    GAME_3D_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
