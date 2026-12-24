/** Observe actual scene objects, independently of the adapter's recorded requests. Bun only. */
import { createKitWindow } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/kitWindow'
import { GAME_3D_ADVANCED_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dAdvancedPresentation'
import { createGame3dAdvancedRuntimeBridge } from '../../src/official-extensions/multiplayer/adapters/game3dAdvancedRuntimeBridge'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import { FAMILY_APPEARANCE, type HarnessPresentation } from './harness-core'
import { createThreeObserver } from './threeObservation'

export async function createThreeAdvancedPresentation(
  rules: unknown,
  runtime?: string,
): Promise<HarnessPresentation> {
  const window = createKitWindow({ runtime })
  window.run()
  await window.loaded()
  window.api.setState('jogando')
  await Promise.resolve()
  const baseline = window.listenerCount()
  const solo = () => {
    let current: unknown
    window.api.forEachAlive('estrela', (entity) => {
      current = entity
    })
    return current
  }
  const original = solo()
  if (!original) throw new Error('O projeto individual não criou seu cenário.')
  const shape = rules as { entities: readonly { id: string }[] }
  const controls = simulatorControls(rules)
  const host = createGame3dAdvancedRuntimeBridge({
    api: window.api,
    events: window.events,
    rules,
    descriptor: GAME_3D_ADVANCED_PRESENTATION,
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
    hud: window.hud,
  })
  const native = createThreeObserver()
  const roots = () =>
    window.api.currentScene()?.scene.getObjectByName('sz-apresentacao')?.children ?? []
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
      global: (name) => (name === 'cenario' ? solo() : undefined),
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
      destroyed: (object) => solo() !== object,
    },
  }
}
