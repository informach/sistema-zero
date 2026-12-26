/** Real Mundo 3D driver. Static collision entities already exist in the published world. */
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { createKitWindow } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/kitWindow'
import { WORLD_3D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/world3dPresentation'
import { createWorld3dRuntimeBridge } from '../../src/official-extensions/multiplayer/adapters/world3dRuntimeBridge'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import { world3dPhotoMeasure } from '../../src/official-extensions/world-3d/multiplayerField'
import {
  compileWorld3dMap,
  isWorld3dMapDefinition,
} from '../../src/official-extensions/world-3d/multiplayerMap'
import { FAMILY_APPEARANCE, type HarnessPresentation } from './harness-core'
import { createThreeObserver } from './threeObservation'
import { WORLD_FAMILY_SOURCE } from './world3dProject'

export async function createWorldPresentation(
  rules: unknown,
  runtime?: string,
): Promise<HarnessPresentation> {
  const window = createKitWindow({ source: WORLD_FAMILY_SOURCE, runtime })
  // A medida do script da foto (lote D): a grade do chão, antes do código da criança.
  const measure = world3dPhotoMeasure(window.api)
  await window.run()
  await window.loaded()
  const baseline = window.listenerCount()
  const photo = window.api.exportCollisionMap()
  if (!photo.ok) throw new Error(photo.code)
  const shape = rules as {
    entities: readonly { id: string }[]
    initialState: { entities: readonly { entityId: number; definitionId: string }[] }
  }
  const ground = shape.initialState.entities.find((entity) =>
    entity.definitionId.startsWith('terreno-'),
  )
  if (!ground) throw new Error('The compiled world has no terrain.')
  const mapped = await compileWorld3dMap(measure.finish(photo.map), {
    firstEntityId: ground.entityId,
  })
  if (!mapped.ok) throw new Error(JSON.stringify(mapped.issues))
  const expectedPhoto = canonicalJson(photo)
  const controls = simulatorControls(rules)
  const host = createWorld3dRuntimeBridge({
    api: window.api,
    events: window.events,
    rules,
    map: mapped.map,
    descriptor: WORLD_3D_PRESENTATION,
    controls,
    appearance: shape.entities.map((entity) => {
      const item = FAMILY_APPEARANCE[entity.id]
      if (!item && !isWorld3dMapDefinition(entity.id))
        throw new Error(`No appearance for ${entity.id}`)
      return {
        color: item?.color ?? '#94a3b8',
        ownColor: item?.ownColor,
        hiddenWhen: item?.hiddenWhen,
        followCamera: entity.id === 'hero',
      }
    }),
    hud: window.hud,
  })
  const scene = window.api.currentScene()?.scene
  const native = createThreeObserver()
  const roots = () =>
    window.api.currentScene()?.scene.getObjectByName('sz-apresentacao')?.children ?? []
  return {
    host: {
      ...host,
      stop: () => window.api.pause(),
      resume: () => window.api.resume(),
      restart: () => host.clear(),
    },
    baseline,
    controlAction: controls.movement?.action ?? null,
    actionKey: 'Enter',
    window: {
      key: window.key,
      frame: window.frame,
      listenerCount: window.listenerCount,
      global: (name) => (name === 'cenario' ? window.api.currentScene()?.scene : undefined),
      get errors() {
        return window.warnings
      },
    },
    stage: () => ({ width: 480, height: 270 }),
    restartProject: () => window.api.restart(),
    release: () => window.api.disposeAll(),
    observed: {
      liveReplicas: () => roots().map(native),
      liveSprites: () => roots().map(native),
      lastReplica: () => {
        const root = roots().at(-1)
        return root ? native(root) : null
      },
      destroyed: (object) => window.api.currentScene()?.scene !== object,
      publishedWorld: {
        entities: new Set(mapped.map.initialState.map((entity) => entity.entityId)),
        intact: () =>
          window.api.currentScene()?.scene === scene &&
          canonicalJson(window.api.exportCollisionMap()) === expectedPhoto,
      },
    },
  }
}
