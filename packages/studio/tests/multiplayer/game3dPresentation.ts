/** Observe actual scene objects, independently of the adapter's recorded requests. Bun only. */
import { Box3, type Object3D, Vector3 } from 'three'
import {
  createGame3dWindow,
  settle,
} from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/game3dWindow'
import { GAME_3D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dPresentation'
import { createGame3dRuntimeBridge } from '../../src/official-extensions/multiplayer/adapters/game3dRuntimeBridge'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import type { NativeReplica } from './contract'
import { FAMILY_APPEARANCE, type HarnessPresentation } from './harness-core'

export async function createThreePresentation(rules: unknown): Promise<HarnessPresentation> {
  const window = createGame3dWindow()
  window.run()
  await settle()
  const baseline = window.listenerCount()
  const original = window.scene()?._objects[0]
  if (!original) throw new Error('O projeto individual não criou seu cenário.')
  const shape = rules as { entities: readonly { id: string }[] }
  const controls = simulatorControls(rules)
  const host = createGame3dRuntimeBridge({
    api: window.api,
    events: window.events,
    rules,
    descriptor: GAME_3D_PRESENTATION,
    controls,
    appearance: shape.entities.map((entity) => {
      const appearance = FAMILY_APPEARANCE[entity.id]
      if (!appearance) throw new Error(`Sem aparência para ${entity.id}.`)
      return {
        color: appearance.color ?? '#94a3b8',
        ownColor: appearance.ownColor,
        hiddenWhen: appearance.hiddenWhen,
      }
    }),
    approvedAsset: () => false,
    hud: window.hud,
  })
  const cache = new WeakMap<Object3D, NativeReplica>()
  const native = (object: Object3D): NativeReplica => {
    const existing = cache.get(object)
    if (existing) return existing
    const result: NativeReplica = {
      get x() {
        return object.position.x
      },
      get y() {
        return object.position.y
      },
      get z() {
        return object.position.z
      },
      get quaternion(): readonly [number, number, number, number] {
        return [object.quaternion.x, object.quaternion.y, object.quaternion.z, object.quaternion.w]
      },
      get w() {
        return new Box3().setFromObject(object).getSize(new Vector3()).x
      },
      get h() {
        return new Box3().setFromObject(object).getSize(new Vector3()).y
      },
      get opacity() {
        return object.visible ? 1 : 0
      },
    }
    cache.set(object, result)
    return result
  }
  const roots = () => window.scene()?.scene.getObjectByName('sz-apresentacao')?.children ?? []
  const restart = () =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        unsubscribe()
        reject(new Error('O runtime não confirmou o recomeço do projeto.'))
      }, 3000)
      const unsubscribe = window.api.onLifecycle((event) => {
        if (event.type !== 'restart') return
        clearTimeout(timer)
        unsubscribe()
        resolve()
      })
      window.api.restart()
    })
  return {
    host: { ...host, stop: () => window.api.pause(), resume: () => window.api.resume(), restart },
    baseline,
    controlAction: controls.movement?.action ?? null,
    actionKey: 'Enter',
    window: {
      key: window.key,
      frame: window.frame,
      listenerCount: window.listenerCount,
      get errors() {
        return window.warnings
      },
      global: (name) => (name === 'cenario' ? window.scene()?._objects[0] : undefined),
    },
    stage: () => ({ width: 480, height: 270 }),
    restartProject: restart,
    release: () => window.api.disposeAll(),
    observed: {
      liveReplicas: () => roots().map(native),
      liveSprites: () => roots().map(native),
      lastReplica: () => {
        const root = roots().at(-1)
        return root ? native(root) : null
      },
      destroyed: (object) => !window.scene()?._objects.some((current) => current === object),
    },
  }
}
