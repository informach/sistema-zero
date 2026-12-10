/**
 * O adaptador fino do Jogo 3D Avançado (MP-37) sobre a base comum: descritor, motor, entrada real
 * e as recusas da base (motor trocado, regras 2D, estado de outra vaga). A integração com o kernel
 * nos três modos e no híbrido está em `game3dAdvancedKernel.test.ts`.
 */
import { describe, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import {
  encodeParticipantState,
  type Game3dAdvancedRuntimeBridge,
  PresentationError,
} from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { simulatorControls } from '../simulator/rulesControls'
import { GAME_3D_ADVANCED_APPEARANCE } from './__fixtures__/game3dAdvanced/appearance'
import { createKitWindow, settle } from './__fixtures__/game3dAdvanced/kitWindow'
import { openGame3dAdvancedAdapterRoom } from './__fixtures__/game3dAdvanced/room'
import {
  compileGame3dAdvancedRules,
  game3dAdvancedRules,
} from './__fixtures__/game3dAdvanced/rules'
import { createGame3dAdvancedAdapter } from './game3dAdvanced'
import { GAME_3D_ADVANCED_PRESENTATION } from './game3dAdvancedPresentation'
import { createGame3dAdvancedRuntimeBridge } from './game3dAdvancedRuntimeBridge'

const RULES = game3dAdvancedRules('competitive-action')

async function attached() {
  const window = createKitWindow()
  const bridge = createGame3dAdvancedRuntimeBridge({
    api: window.api,
    events: window.events,
    rules: RULES,
    appearance: GAME_3D_ADVANCED_APPEARANCE,
    descriptor: GAME_3D_ADVANCED_PRESENTATION,
    controls: simulatorControls(RULES),
    hud: window.hud,
  })
  window.run()
  await settle()
  const adapter = createGame3dAdvancedAdapter(bridge)
  await adapter.attach({ playerSlot: 1, rules: RULES })
  return { window, bridge, adapter }
}

const codeOf = async (work: () => unknown) => {
  try {
    await work()
  } catch (error) {
    return error instanceof PresentationError ? error.code : String(error)
  }
  return 'ok'
}

describe('adaptador do Jogo 3D Avançado', () => {
  test('pausar cancela o tiro ainda não enviado e não o executa ao retomar', async () => {
    const { adapter, window } = await attached()
    try {
      window.key('Enter', 'keydown')
      window.api.pause()
      await settle()
      expect(adapter.collectInput(1).some((input) => input.action === 'fire')).toBe(false)
      window.api.resume()
      await settle()
      expect(adapter.collectInput(2).some((input) => input.action === 'fire')).toBe(false)
      window.key('Enter', 'keydown')
      expect(adapter.collectInput(3).some((input) => input.action === 'fire')).toBe(true)
    } finally {
      adapter.detach()
      window.api.disposeAll()
    }
  })

  test('declara o motor, as unidades e os eixos: 1 bloco por unidade, y para cima, origem no centro', async () => {
    const { adapter, window } = await attached()
    expect(adapter.engineId).toBe('game-3d-advanced')
    expect(adapter.descriptor).toEqual({
      engineId: 'game-3d-advanced',
      dimension: '3d',
      unitsPerKernelUnit: 1,
      verticalAxis: 'y-up',
      origin: 'world-origin',
    })
    adapter.detach()
    window.api.disposeAll()
  })

  test('entrada real: x e z contínuos e o pulo como pulso de um tick; botões nas ações sem argumento', async () => {
    const { adapter, window } = await attached()
    window.key('KeyD', 'keydown')
    window.key('Space', 'keydown')
    window.key('Enter', 'keydown')
    const first = adapter.collectInput(1) as PlayerInput[]
    expect(first.map((input) => [input.action, ...input.values])).toEqual([
      ['move', 1, 0, 1],
      ['fire'],
    ])
    // O pulo vale um tick; andar continua enquanto a tecla está segurada.
    const second = adapter.collectInput(2) as PlayerInput[]
    expect(second.map((input) => [input.action, ...input.values])).toEqual([['move', 1, 0, 0]])
    expect(second.every((input) => input.tick === 2)).toBe(true)
    adapter.detach()
    window.api.disposeAll()
  })

  test('recusa ponte de outro motor e regras 2D', async () => {
    const { bridge, window } = await attached()
    const other = { ...bridge, engineId: 'game-3d' } as unknown as Game3dAdvancedRuntimeBridge
    expect(
      await codeOf(() =>
        createGame3dAdvancedAdapter(other).attach({ playerSlot: 1, rules: RULES }),
      ),
    ).toBe('ENGINE_MISMATCH')
    expect(
      await codeOf(() =>
        createGame3dAdvancedAdapter(bridge).attach({
          playerSlot: 1,
          rules: { ...RULES, dimension: '2d' },
        }),
      ),
    ).toBe('ENGINE_MISMATCH')
    window.api.disposeAll()
  })

  test('o estado de outra vaga é recusado: nada privado de outro jogador chega à cena', async () => {
    const kernel = await qualifiedKernel()
    const { rules } = await compileGame3dAdvancedRules('cooperative', kernel.hash)
    const match = await openGame3dAdvancedAdapterRoom({
      rules,
      kernel,
      windows: () => createKitWindow(),
    })
    try {
      await match.step(31)
      const foreign = match.seat(2).view.current().confirmed!
      const seat = match.seat(1)
      const before = seat.window.api.currentScene()!.scene.getObjectByName('sz-apresentacao')!
        .children.length
      expect(
        await codeOf(() => seat.adapter!.applyConfirmed(encodeParticipantState(foreign), [])),
      ).toBe('STATE_INVALID')
      expect(
        seat.window.api.currentScene()!.scene.getObjectByName('sz-apresentacao')!.children.length,
      ).toBe(before)
    } finally {
      await match.close()
    }
  })
})
