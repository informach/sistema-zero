/**
 * Apresentação do Jogo 3D Avançado no Multiplayer (MP-37): unidades, eixos e o encaixe de um molde
 * da criança no collider das regras.
 *
 * - 1 unidade do kernel = 1 bloco do motor (`SZGameKit3D`), y para cima, origem no centro do mundo,
 *   frente do molde em +z; o quaternion `[x, y, z, w]` do kernel é o do `Object3D` do Three;
 * - o TAMANHO vem só dos colliders das regras (as mesmas formas do Jogo 3D,
 *   `game3dReplicaShapes`): o estado do kernel não tem escala e nenhum modelo define colisão;
 * - um molde é encaixado pela caixa DECLARADA das peças (`moldBox`, que não muda quando um .glb
 *   chega): escala por eixo para a caixa do collider e centro no centro dela. Um modelo atrasado,
 *   ausente ou quebrado muda só a aparência, nunca o tamanho nem a colisão.
 */
import type { Game3dAdvancedMoldBox } from '../../game-3d-advanced/runtimeContract'
import { type AdapterPresentationDescriptor, PresentationError } from '../adapter-runtime-contract'
import type { Game3dReplicaShape, Vector3 } from './game3dPresentation'

export const GAME_3D_ADVANCED_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'game-3d-advanced',
  dimension: '3d',
  unitsPerKernelUnit: 1,
  verticalAxis: 'y-up',
  origin: 'world-origin',
})

/** Menor medida de um eixo da caixa do molde: um molde achatado (um plano) não vira divisão por 0. */
const MIN_MOLD_SIDE = 0.05

export interface MoldFit {
  /** Escala por eixo da instância do molde. */
  readonly scale: Vector3
  /** Onde fica a origem (pés) da instância, no espaço da entidade. */
  readonly offset: Vector3
}

/** A escala e o deslocamento que levam a caixa declarada do molde à caixa do collider. */
export function fitMoldToShape(box: Game3dAdvancedMoldBox, shape: Game3dReplicaShape): MoldFit {
  const side = (axis: 0 | 1 | 2) => Math.max(MIN_MOLD_SIDE, box.max[axis] - box.min[axis])
  const middle = (axis: 0 | 1 | 2) => (box.max[axis] + box.min[axis]) / 2
  const scale: Vector3 = [shape.size[0] / side(0), shape.size[1] / side(1), shape.size[2] / side(2)]
  if (!scale.every((value) => Number.isFinite(value) && value > 0))
    throw new PresentationError('PRESENTATION_INVALID', 'A forma das regras não tem medida válida.')
  return {
    scale,
    offset: [
      shape.center[0] - scale[0] * middle(0),
      shape.center[1] - scale[1] * middle(1),
      shape.center[2] - scale[2] * middle(2),
    ],
  }
}
