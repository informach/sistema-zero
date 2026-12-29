import type { Adapter, PythonRaylib3dBridge } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { PYTHON_RAYLIB3D_PRESENTATION } from './pythonRaylibPresentation'
import { createReplicaAdapter } from './replicaAdapter'

export { PYTHON_RAYLIB3D_PRESENTATION }

/**
 * Adaptador fino do Raylib 3D (MP-43): a mesma base comum, com o descritor 3D (unidades do mundo,
 * y para cima). Câmera, modelo e material são locais; quaternion, collider e dono vêm do kernel, e
 * nenhuma conta do raymath prevê entidade compartilhada.
 */
export function createPythonRaylib3dAdapter(bridge: PythonRaylib3dBridge): Adapter {
  return createReplicaAdapter(
    bridge,
    PYTHON_RAYLIB3D_PRESENTATION,
    (rules) => simulatorControls(rules).movement,
  )
}
