import type { Adapter, PythonPgzeroBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'
import { createReplicaAdapter } from './replicaAdapter'

export { PYTHON_PGZERO_PRESENTATION }

/**
 * Adaptador fino do Pygame Zero (MP-40): a base comum concilia o estado confirmado, a previsão, as
 * gerações, os efeitos e a entrada; a ponte tipada desenha na camada da partida do renderizador.
 */
export function createPythonPgzeroAdapter(bridge: PythonPgzeroBridge): Adapter {
  return createReplicaAdapter(
    bridge,
    PYTHON_PGZERO_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
