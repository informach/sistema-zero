/**
 * O adaptador fino do Mundo 3D (MP-38) sobre a base comum: descritor, motor, entrada real com as
 * ferramentas pessoais e as recusas da base (motor trocado, regras 2D). A integração com o kernel
 * nos três modos e no híbrido está em `world3dKernel.test.ts`.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import { PresentationError, type World3dRuntimeBridge } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { simulatorControls } from '../simulator/rulesControls'
import { WORLD_3D_APPEARANCE, WORLD_3D_TOOLS } from './__fixtures__/world3d/appearance'
import {
  createKitWindow,
  type KitWindow,
  photographWorld,
  settle,
} from './__fixtures__/world3d/kitWindow'
import { compileWorld3dRules } from './__fixtures__/world3d/rules'
import { createWorld3dAdapter } from './world3d'
import { WORLD_3D_PRESENTATION } from './world3dPresentation'
import { createWorld3dRuntimeBridge } from './world3dRuntimeBridge'

const windows: KitWindow[] = []
afterEach(() => {
  for (const window of windows.splice(0)) window.api.disposeAll()
})

let compiled: ReturnType<typeof compileWorld3dRules> | null = null

async function attached() {
  const kernel = await qualifiedKernel()
  compiled ??= photographWorld().then((photo) =>
    compileWorld3dRules('competitive-action', kernel.hash, photo),
  )
  const { rules, map } = await compiled
  const window = createKitWindow()
  windows.push(window)
  const bridge = createWorld3dRuntimeBridge({
    api: window.api,
    events: window.events,
    rules,
    map,
    appearance: WORLD_3D_APPEARANCE,
    tools: WORLD_3D_TOOLS,
    descriptor: WORLD_3D_PRESENTATION,
    controls: simulatorControls(rules),
    hud: window.hud,
  })
  await window.run()
  await window.loaded()
  await settle()
  const adapter = createWorld3dAdapter(bridge)
  await adapter.attach({ playerSlot: 1, rules })
  return { window, bridge, adapter, rules }
}

const codeOf = async (work: () => unknown) => {
  try {
    await work()
  } catch (error) {
    return error instanceof PresentationError ? error.code : String(error)
  }
  return 'ok'
}

describe('adaptador do Mundo 3D', () => {
  test('pausar cancela a ferramenta ainda não enviada e não a usa ao retomar', async () => {
    const { adapter, window } = await attached()
    try {
      window.key('KeyE', 'keydown')
      window.api.pause()
      await settle()
      expect(adapter.collectInput(1).some((input) => input.action === 'quebrar')).toBe(false)
      window.api.resume()
      await settle()
      expect(adapter.collectInput(2).some((input) => input.action === 'quebrar')).toBe(false)
      window.key('KeyE', 'keydown')
      expect(adapter.collectInput(3).some((input) => input.action === 'quebrar')).toBe(true)
    } finally {
      adapter.detach()
    }
  })

  test('declara o motor, as unidades e os eixos: 1 metro por unidade, y para cima, origem no centro', async () => {
    const { adapter } = await attached()
    expect(adapter.engineId).toBe('world-3d')
    expect(adapter.descriptor).toEqual({
      engineId: 'world-3d',
      dimension: '3d',
      unitsPerKernelUnit: 1,
      verticalAxis: 'y-up',
      origin: 'world-origin',
    })
    adapter.detach()
  })

  test('entrada real: x e z contínuos, pulo de um tick, a ferramenta no E e os botões que sobram', async () => {
    const { adapter, window } = await attached()
    window.key('KeyD', 'keydown')
    window.key('Space', 'keydown')
    window.key('KeyE', 'keydown')
    window.key('Enter', 'keydown')
    const first = adapter.collectInput(1) as PlayerInput[]
    expect(first.map((input) => [input.action, ...input.values])).toEqual([
      ['move', 1, 0, 1],
      ['quebrar'],
      ['acenar'],
    ])
    window.key('Digit2', 'keydown')
    window.key('KeyE', 'keydown')
    const second = adapter.collectInput(2) as PlayerInput[]
    const secondValues = second.map((input) => [input.action, ...input.values])
    expect(secondValues).toHaveLength(2)
    expect(secondValues).toContainEqual(['move', 1, 0, 0])
    expect(secondValues).toContainEqual(['bandeira'])
    // Câmera e escolha são pessoais: não viram entrada.
    window.key('KeyC', 'keydown')
    window.key('Tab', 'keydown')
    const third = adapter.collectInput(3) as PlayerInput[]
    expect(third.map((input) => input.action)).toEqual(['move'])
    adapter.detach()
  })

  test('recusa ponte de outro motor e regras 2D', async () => {
    const { bridge, rules } = await attached()
    const other = { ...bridge, engineId: 'game-3d' } as unknown as World3dRuntimeBridge
    expect(await codeOf(() => createWorld3dAdapter(other).attach({ playerSlot: 1, rules }))).toBe(
      'ENGINE_MISMATCH',
    )
    expect(
      await codeOf(() =>
        createWorld3dAdapter(bridge).attach({
          playerSlot: 1,
          rules: { ...(rules as object), dimension: '2d' },
        }),
      ),
    ).toBe('ENGINE_MISMATCH')
  })
})
