/**
 * Composição oficial da execução do Jogo 3D com vínculo nativo (Etapa 3.2): a composição comum
 * dos motores 3D (`nativeReplicaSession.ts`) com a ponte de réplicas da MP-36.
 */
import type { Object3D } from 'three'
import type { Game3dNativePresentation } from '../../game-3d/runtimeContract'
import { createGame3dAdapter } from './game3d'
import { createGame3dRuntimeBridge, type Game3dBridgeOptions } from './game3dRuntimeBridge'
import {
  type NativeReplicaSessionOptions,
  prepareNativeReplicaSession,
} from './nativeReplicaSession'

export { game3dNativePose } from './nativeReplicaSession'

export interface Game3dAuthoringSessionOptions
  extends NativeReplicaSessionOptions<Object3D, Game3dNativePresentation> {
  readonly engine: Omit<Game3dBridgeOptions, 'rules'>
}

export function prepareGame3dAuthoringSession(options: Game3dAuthoringSessionOptions) {
  return prepareNativeReplicaSession(
    {
      engineId: 'game-3d',
      createBase: (rules) => createGame3dRuntimeBridge({ ...options.engine, rules }),
      createAdapter: createGame3dAdapter,
    },
    options,
  )
}
