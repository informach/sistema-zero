import type { Adapter, PythonTurtleBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { PYTHON_TURTLE_PRESENTATION } from './pythonTurtlePresentation'
import { createReplicaAdapter } from './replicaAdapter'

export { PYTHON_TURTLE_PRESENTATION }

/**
 * Adaptador fino do Turtle (MP-39): a base comum concilia o estado confirmado, a previsão, as
 * gerações, os efeitos e a entrada; a ponte tipada desenha na camada da partida do renderizador.
 */
export function createPythonTurtleAdapter(bridge: PythonTurtleBridge): Adapter {
  return createReplicaAdapter(
    bridge,
    PYTHON_TURTLE_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
