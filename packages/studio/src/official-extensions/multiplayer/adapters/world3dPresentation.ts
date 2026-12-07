/**
 * Apresentação do Mundo 3D no Multiplayer (MP-38): unidades, eixos e as formas das réplicas.
 *
 * - 1 unidade do kernel = 1 metro do mundo (`SZWorld3D`), y para cima, origem no centro do
 *   terreno, frente do avatar em +z; o quaternion `[x, y, z, w]` do kernel é o do `Object3D`;
 * - o TAMANHO vem só dos colliders das regras (as mesmas formas do Jogo 3D,
 *   `game3dReplicaShapes`); o avatar entra na altura da cápsula;
 * - as definições do MAPA PUBLICADO (o terreno e os chunks de obstáculos, que o `withWorld3dMap`
 *   põe depois das definições das regras) não viram réplica: o visual delas já é o mundo da
 *   criança. Por isso as formas são só das definições das regras, na mesma ordem (a chave `kind`).
 */
import { isWorld3dMapDefinition } from '../../world-3d/multiplayerMapIds'
import { type AdapterPresentationDescriptor, PresentationError } from '../adapter-runtime-contract'
import { type Game3dReplicaShape, game3dReplicaShapes } from './game3dPresentation'

export const WORLD_3D_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'world-3d',
  dimension: '3d',
  unitsPerKernelUnit: 1,
  verticalAxis: 'y-up',
  origin: 'world-origin',
})

export interface World3dReplicaShapes {
  /** As formas das definições das regras, na ordem de `rules.entities` (o `kind`). */
  readonly shapes: readonly Game3dReplicaShape[]
  /** Quantas definições são das regras; daí em diante vêm as do mapa. */
  readonly ruleDefinitions: number
}

/** As formas das réplicas; as definições do mapa precisam vir todas depois das das regras. */
export function world3dReplicaShapes(rules: unknown): World3dReplicaShapes {
  const shape = (rules ?? {}) as { entities?: readonly { id?: unknown }[] }
  if (!Array.isArray(shape.entities))
    throw new PresentationError('ENGINE_MISMATCH', 'O Mundo 3D só apresenta regras 3D.')
  const ids = shape.entities.map((entity) => (typeof entity.id === 'string' ? entity.id : ''))
  const first = ids.findIndex(isWorld3dMapDefinition)
  const ruleDefinitions = first < 0 ? ids.length : first
  if (ids.slice(ruleDefinitions).some((id) => !isWorld3dMapDefinition(id)))
    throw new PresentationError(
      'PRESENTATION_INVALID',
      'As definições do mapa precisam vir depois das definições das regras.',
    )
  const shapes = game3dReplicaShapes({
    ...(rules as Record<string, unknown>),
    entities: shape.entities.slice(0, ruleDefinitions),
  })
  return Object.freeze({ shapes, ruleDefinitions })
}
