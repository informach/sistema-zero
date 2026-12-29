/**
 * Composição oficial da execução do Jogo 3D Avançado com vínculo nativo (Etapa 3.3): a composição
 * comum dos motores 3D (`nativeReplicaSession.ts`) com a ponte de réplicas da MP-37. O personagem
 * que a criança faz nascer ("Nascer") vira o jogador; os outros jogadores continuam como réplicas
 * na camada de apresentação.
 */
import type {
  Game3dAdvancedEntity,
  Game3dAdvancedNativePresentation,
} from '../../game-3d-advanced/runtimeContract'
import { createGame3dAdvancedAdapter } from './game3dAdvanced'
import {
  createGame3dAdvancedRuntimeBridge,
  type Game3dAdvancedBridgeOptions,
} from './game3dAdvancedRuntimeBridge'
import {
  type NativeReplicaSessionOptions,
  prepareNativeReplicaSession,
} from './nativeReplicaSession'

export interface Game3dAdvancedAuthoringSessionOptions
  extends NativeReplicaSessionOptions<Game3dAdvancedEntity, Game3dAdvancedNativePresentation> {
  readonly engine: Omit<Game3dAdvancedBridgeOptions, 'rules'>
}

export function prepareGame3dAdvancedAuthoringSession(
  options: Game3dAdvancedAuthoringSessionOptions,
) {
  return prepareNativeReplicaSession(
    {
      engineId: 'game-3d-advanced',
      createBase: (rules) => createGame3dAdvancedRuntimeBridge({ ...options.engine, rules }),
      createAdapter: createGame3dAdvancedAdapter,
    },
    options,
  )
}
