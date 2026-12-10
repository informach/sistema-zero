/**
 * Início oficial da partida do Mundo 3D (Etapa 3.4): o início comum dos motores em módulo
 * (`moduleEngineBootstrap.ts`) com a porta `registerWorld3D`, o global `SZWorld3D` e a sessão do
 * Mundo 3D. O mapa publicado da sala chega pelos dados do motor (`engineData`), preparados por quem
 * executa a partida: a ponte confere o hash dele contra as regras e a foto do próprio mundo contra
 * ele, antes de mostrar qualquer réplica.
 */
import type { World3dPublishedMap } from '../../world-3d/multiplayerMap'
import {
  WORLD_3D_HOST_API_KEYS,
  type World3dHostApi,
  type World3dNativePresentation,
} from '../../world-3d/runtimeContract'
import { prepareWorld3dAuthoringSession } from '../adapters/world3dAuthoringSession'
import { WORLD_3D_PRESENTATION } from '../adapters/world3dPresentation'
import type { World3dReplicaAppearance } from '../adapters/world3dRuntimeBridge'
import {
  installModuleEngineBootstrap,
  type ModuleEngineBootstrapSpec,
  type ModuleEngineMultiplayerPreludeData,
  type ModuleEngineReplicaAppearance,
} from './moduleEngineBootstrap'

/** Os mesmos dados preparados dos outros motores, com o mapa publicado em `engineData`. */
export type World3dMultiplayerPreludeData = ModuleEngineMultiplayerPreludeData

const isArray = Array.isArray
const freeze = Object.freeze

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) deepFreeze(item)
    freeze(value)
  }
  return value
}

/**
 * O mapa publicado que veio de quem executa a partida, conferido na forma (os valores são da ponte,
 * que compara o hash com as regras e a foto do mundo com o mapa) e congelado.
 */
export function preparedWorld3dMap(raw: unknown): World3dPublishedMap {
  const map = raw as Partial<Record<keyof World3dPublishedMap, unknown>> | null
  const bounds = map?.bounds as Partial<Record<string, unknown>> | null | undefined
  if (
    !map ||
    typeof map !== 'object' ||
    map.version !== 1 ||
    map.engineId !== 'world-3d' ||
    typeof map.terrainHash !== 'string' ||
    typeof map.geometryHash !== 'string' ||
    typeof map.worldSize !== 'number' ||
    !bounds ||
    typeof bounds !== 'object' ||
    !['minX', 'maxX', 'minZ', 'maxZ'].every((key) => typeof bounds[key] === 'number') ||
    !isArray(map.assets) ||
    !isArray(map.entities) ||
    !isArray(map.initialState) ||
    !isArray(map.colliders) ||
    !map.budget ||
    typeof map.budget !== 'object'
  )
    throw new Error('A partida precisa do mapa publicado do Mundo 3D para abrir.')
  return deepFreeze(structuredClone(map) as World3dPublishedMap)
}

/**
 * A aparência das réplicas pelas cores preparadas: o jogador usa o visual do personagem da criança
 * (o avatar com o anel do dono, na altura da cápsula das regras), e a câmera o acompanha enquanto
 * a criança não liga o personagem dela; o resto usa as primitivas da forma.
 */
export function world3dAppearance(
  appearance: readonly ModuleEngineReplicaAppearance[],
): World3dReplicaAppearance[] {
  return appearance.map((entry) =>
    entry.ownColor === undefined
      ? { color: entry.color }
      : {
          avatar: true,
          marker: true,
          color: entry.color,
          ownColor: entry.ownColor,
          followCamera: true,
        },
  )
}

const WORLD_3D_BOOTSTRAP: ModuleEngineBootstrapSpec<World3dNativePresentation> = {
  registration: 'registerWorld3D',
  globalName: 'SZWorld3D',
  hostApiKeys: WORLD_3D_HOST_API_KEYS,
  prepare: ({ api, events, appearance, controls, hud, ...session }, engineData) =>
    prepareWorld3dAuthoringSession({
      ...session,
      engine: {
        api: api as World3dHostApi,
        events,
        map: preparedWorld3dMap(engineData),
        appearance: world3dAppearance(appearance),
        descriptor: WORLD_3D_PRESENTATION,
        controls,
        hud,
      },
    }),
}

/** Devolve só o descarte; a abertura fecha quando o motor entrega a porta. */
export function installWorld3dMultiplayerBootstrap(
  data: World3dMultiplayerPreludeData,
  scope: Window = window,
) {
  return installModuleEngineBootstrap(WORLD_3D_BOOTSTRAP, data, scope)
}
