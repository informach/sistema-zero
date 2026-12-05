/** Jogo 2D: canonical presentation units and input layout. */
import type {
  AdapterPresentationDescriptor,
  Game2dRuntimeBridge,
} from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { createReplicaAdapter } from './replicaAdapter'

export const GAME_2D_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'game-2d',
  dimension: '2d',
  unitsPerKernelUnit: 12,
  verticalAxis: 'y-down',
  origin: 'stage-center',
})

export function createGame2dAdapter(runtime: Game2dRuntimeBridge) {
  return createReplicaAdapter(
    runtime,
    GAME_2D_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
