/**
 * Composição oficial da execução do Mundo 3D com vínculo nativo (Etapa 3.4): a composição comum
 * dos motores 3D (`nativeReplicaSession.ts`) com a ponte de réplicas da MP-38. O personagem a pé
 * que a criança cria ("Criar o personagem a pé") vira o jogador; os outros jogadores continuam como
 * réplicas na camada de apresentação, sobre o mapa publicado da sala.
 */
import type { World3dNativePresentation, World3dPersonToken } from '../../world-3d/runtimeContract'
import type { Game3dReplicaShape } from './game3dPresentation'
import {
  type NativeReplicaSessionOptions,
  prepareNativeReplicaSession,
} from './nativeReplicaSession'
import { createWorld3dAdapter } from './world3d'
import { world3dReplicaShapes } from './world3dPresentation'
import { createWorld3dRuntimeBridge, type World3dBridgeOptions } from './world3dRuntimeBridge'

export interface World3dAuthoringSessionOptions
  extends NativeReplicaSessionOptions<World3dPersonToken, World3dNativePresentation> {
  readonly engine: Omit<World3dBridgeOptions, 'rules'>
}

/** O personagem tem a origem nos pés: o fundo da forma das regras, no centro dela. */
export function world3dNativeAnchor(shape: Game3dReplicaShape): readonly [number, number, number] {
  return [shape.center[0], shape.center[1] - shape.size[1] / 2, shape.center[2]]
}

export function prepareWorld3dAuthoringSession(options: World3dAuthoringSessionOptions) {
  return prepareNativeReplicaSession(
    {
      engineId: 'world-3d',
      createBase: (rules) => createWorld3dRuntimeBridge({ ...options.engine, rules }),
      createAdapter: createWorld3dAdapter,
      // Só as definições das regras viram personagem; as do mapa publicado ficam no mundo.
      shapes: (rules) => world3dReplicaShapes(rules).shapes,
      anchor: world3dNativeAnchor,
    },
    options,
  )
}
