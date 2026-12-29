import type { Adapter, PythonPygameBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { PYTHON_PYGAME_PRESENTATION } from './pythonPygamePresentation'
import { createReplicaAdapter } from './replicaAdapter'

export { PYTHON_PYGAME_PRESENTATION }

/**
 * Adaptador fino do pygame-ce (MP-41): a base comum concilia o estado confirmado, a previsão, as
 * gerações, os efeitos e a entrada; a ponte de canvas comum desenha na camada da partida.
 */
export function createPythonPygameAdapter(bridge: PythonPygameBridge): Adapter {
  return createReplicaAdapter(
    bridge,
    PYTHON_PYGAME_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
