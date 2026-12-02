import { afterAll, describe, expect, spyOn, test } from 'bun:test'
import fixture from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { createGame2dWindow, FAMILY_GAME_SCRIPT } from '../../../../tests/multiplayer/game2dWindow'
import { simulatorControls } from '../simulator/rulesControls'
import {
  createGameKitWindow,
  restoreGameKitCanvas,
} from './__fixtures__/game2dAdvanced/gameKitWindow'
import { advancedRules } from './__fixtures__/game2dAdvanced/rules'
import { createGame2dAdapter, GAME_2D_PRESENTATION } from './game2d'
import { createGame2dAdvancedAdapter } from './game2dAdvanced'
import { GAME_2D_ADVANCED_PRESENTATION } from './game2dAdvancedPhysics'
import {
  createGame2dAdvancedRuntimeBridge,
  game2dAdvancedControls,
} from './game2dAdvancedRuntimeBridge'
import { createGame2dRuntimeBridge } from './game2dRuntimeBridge'

afterAll(restoreGameKitCanvas)

function basic() {
  const window = createGame2dWindow(FAMILY_GAME_SCRIPT)
  const host = createGame2dRuntimeBridge({
    api: window.api,
    events: window.events,
    context: () => window.context,
    appearance: [],
    descriptor: GAME_2D_PRESENTATION,
    controls: simulatorControls(fixture),
  })
  return { window, host, adapter: createGame2dAdapter(host), rules: fixture }
}
async function advanced() {
  const window = createGameKitWindow()
  const rules = advancedRules('competitive-action')
  const host = createGame2dAdvancedRuntimeBridge({
    api: window.api,
    events: window.events,
    appearance: [],
    descriptor: GAME_2D_ADVANCED_PRESENTATION,
    controls: game2dAdvancedControls(rules),
  })
  await window.run(host.projectFactory)
  return { window, host, adapter: createGame2dAdvancedAdapter(host), rules }
}

for (const setup of [basic, advanced])
  describe(setup.name, () => {
    test('um adaptador novo recebe a tecla já segurada no recomeço da sala', async () => {
      const { window, host, adapter, rules } = await setup()
      try {
        await adapter.attach({ playerSlot: 1, rules })
        window.key('ArrowRight', 'keydown')
        adapter.collectInput(1)
        adapter.detach()
        host.clear()
        await adapter.attach({ playerSlot: 1, rules })
        expect(adapter.collectInput(2)[0]?.values[0]).toBe(1)
        expect(adapter.collectInput(3)[0]?.values[0]).toBe(1)
      } finally {
        adapter.detach()
        host.dispose()
      }
    })

    test('assinatura cujo aviso inicial falha não fica registrada', async () => {
      const { window, host } = await setup()
      const logger = spyOn(console, 'error').mockImplementation(() => {})
      let called = 0
      try {
        window.key('ArrowRight', 'keydown')
        expect(() =>
          host.subscribeInput(() => {
            called++
            throw new Error('aviso inicial')
          }),
        ).toThrow('aviso inicial')
        expect(called).toBe(1)
        window.key('ArrowRight', 'keyup')
        expect(called).toBe(1)
        expect(logger).not.toHaveBeenCalled()
      } finally {
        logger.mockRestore()
        host.dispose()
      }
    })

    test('reenviar o andar e a soltura não depende de outro evento de teclado', async () => {
      const { window, host, adapter, rules } = await setup()
      try {
        await adapter.attach({ playerSlot: 1, rules })
        window.key('ArrowRight', 'keydown')
        for (let tick = 1; tick <= 3; tick++) {
          const inputs = adapter.collectInput(tick)
          expect(inputs).toHaveLength(1)
          expect(inputs[0]?.values[0]).toBe(1)
          expect(inputs[0]?.tick).toBe(tick)
          expect(inputs[0]?.seq).toBe(tick)
        }
        window.key('ArrowRight', 'keyup')
        // Even if the first release packet is lost, the next tick repeats the stop.
        expect(adapter.collectInput(4)[0]?.values.every((v) => v === 0)).toBe(true)
        expect(adapter.collectInput(5)[0]?.values.every((v) => v === 0)).toBe(true)
      } finally {
        adapter.detach()
        host.dispose()
      }
    })

    test('toque curto dura um tick e depois para, inclusive ao pausar antes do tick', async () => {
      const { window, host, adapter, rules } = await setup()
      try {
        await adapter.attach({ playerSlot: 1, rules })
        window.key('ArrowRight', 'keydown')
        window.key('ArrowRight', 'keyup')
        expect(adapter.collectInput(1)[0]?.values[0]).toBe(1)
        expect(adapter.collectInput(2)[0]?.values[0]).toBe(0)
        window.key('ArrowRight', 'keydown')
        window.key('ArrowRight', 'keyup')
        host.stop()
        host.resume()
        expect(adapter.collectInput(3)[0]?.values.every((v) => v === 0)).toBe(true)
      } finally {
        adapter.detach()
        host.dispose()
      }
    })

    test('erro da segunda assinatura desfaz a primeira e permite tentar ligar de novo', async () => {
      const { host, adapter, rules } = await setup()
      let active = 0
      const subscribe = host.subscribeInput
      const input = spyOn(host, 'subscribeInput').mockImplementation((listener) => {
        active++
        const stop = subscribe(listener)
        return () => {
          active--
          stop()
        }
      })
      const lifecycle = spyOn(host, 'subscribeLifecycle').mockImplementation(() => {
        throw new Error('falha ao assinar')
      })
      try {
        await expect(adapter.attach({ playerSlot: 1, rules })).rejects.toThrow('falha ao assinar')
        expect(active).toBe(0)
        expect(() => adapter.collectInput(1)).toThrow()
        lifecycle.mockRestore()
        await adapter.attach({ playerSlot: 1, rules })
        expect(active).toBe(1)
        adapter.detach()
        expect(active).toBe(0)
      } finally {
        input.mockRestore()
        lifecycle.mockRestore()
        host.dispose()
      }
    })

    test('observador com erro e descarte recursivo não interrompem a limpeza', async () => {
      const { window, host, adapter, rules } = await setup()
      const logger = spyOn(console, 'error').mockImplementation(() => {})
      const baseline = window.listenerCount()
      let disposed = 0
      try {
        host.subscribeLifecycle(() => {
          throw new Error('observador inválido')
        })
        host.subscribeLifecycle((event) => {
          if (event === 'dispose') {
            disposed++
            host.dispose()
          }
        })
        await adapter.attach({ playerSlot: 1, rules })
        expect(() => host.dispose()).not.toThrow()
        expect(disposed).toBe(1)
        expect(window.listenerCount()).toBeLessThan(baseline)
        expect(() => adapter.collectInput(1)).toThrow()
        expect(logger).toHaveBeenCalledTimes(1)
      } finally {
        logger.mockRestore()
        host.dispose()
      }
    })
  })

test('pulo entre duas mudanças de direção chega uma vez e nunca fica segurado', async () => {
  const { window, host, adapter, rules } = await advanced()
  try {
    await adapter.attach({ playerSlot: 1, rules })
    window.key('ArrowRight', 'keydown')
    window.key(' ', 'keydown')
    window.key('ArrowRight', 'keyup')
    expect(adapter.collectInput(1)[0]?.values).toEqual([1, 1])
    expect(adapter.collectInput(2)[0]?.values).toEqual([0, 0])
    window.key(' ', 'keyup')
    window.key(' ', 'keydown')
    host.stop()
    host.resume()
    expect(adapter.collectInput(3)[0]?.values).toEqual([0, 0])
  } finally {
    adapter.detach()
    host.dispose()
  }
})
