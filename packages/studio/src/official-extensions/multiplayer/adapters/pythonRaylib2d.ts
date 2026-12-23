import type { Adapter, PythonRaylib2dBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { PYTHON_RAYLIB2D_PRESENTATION } from './pythonRaylibPresentation'
import { createReplicaAdapter } from './replicaAdapter'

export { PYTHON_RAYLIB2D_PRESENTATION }

/**
 * Adaptador fino do Raylib 2D (MP-42): a base comum concilia o estado confirmado, a previsão, as
 * gerações, os efeitos e a entrada; a ponte de canvas comum desenha na camada da partida, por cima
 * do WebGL do Raylib. Posição e collider são da entidade do kernel; o desenho é do jogo.
 */
export function createPythonRaylib2dAdapter(bridge: PythonRaylib2dBridge): Adapter {
  return createReplicaAdapter(
    bridge,
    PYTHON_RAYLIB2D_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
