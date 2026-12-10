import { expect, test } from 'bun:test'
import { createGame3dWindow } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/game3dWindow'
import {
  openGame3dAdapterRoom,
  openGame3dRoom,
  SLOTS,
} from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/room'
import { compileGame3dRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/rules'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { bunEnvironment, MODES, OFFICIAL_ADAPTERS, verifyAdapter } from './adapter-harness'
import { runAdapterVerification } from './harness-core'

for (const engine of ['game-3d', 'game-3d-advanced'] as const) {
  test(`${engine} usa o contrato completo nos três modos, incluindo híbrido, privado e replay`, async () => {
    for (const mode of MODES) {
      const result = await verifyAdapter(engine, mode, 'browser')
      expect(result.passed, JSON.stringify(result.checks.filter((check) => !check.passed))).toBe(
        true,
      )
      expect(result.checks.length).toBeGreaterThanOrEqual(92)
    }
  }, 120_000)

  for (const corrupted of ['z', 'quaternion'] as const)
    test(`a observação nativa do contrato recusa ${corrupted} incorreto no motor ${engine}`, async () => {
      const environment = await bunEnvironment(engine)
      const create = environment.createPresentation
      const adapter = OFFICIAL_ADAPTERS[engine]
      if (!create || !adapter) throw new Error('Jogo 3D não registrado.')
      const result = await runAdapterVerification({
        engineId: engine,
        mode: 'cooperative',
        target: 'browser',
        adapter: { name: `fixture:wrong-native-${corrupted}`, create: adapter },
        scenarios: ['partida'],
        environment: {
          ...environment,
          async createPresentation(slot, rules) {
            const driver = await create(slot, rules)
            return {
              ...driver,
              observed: {
                ...driver.observed,
                lastReplica() {
                  const native = driver.observed.lastReplica()
                  return native
                    ? new Proxy(native, {
                        get(target, key, receiver) {
                          if (key === 'z' && corrupted === 'z') return (target.z ?? 0) + 1
                          if (key === 'quaternion' && corrupted === 'quaternion')
                            return [1, 0, 0, 0]
                          return Reflect.get(target, key, receiver)
                        },
                      })
                    : null
                },
              },
            }
          },
        },
      })
      expect(result.passed).toBe(false)
      expect(result.checks.some((check) => check.name === 'transform' && !check.passed)).toBe(true)
    }, 60_000)
}

test('falha ao abrir a segunda janela libera a primeira cena, ponte e listeners', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileGame3dRules('cooperative', kernel.hash)
  const window = createGame3dWindow()
  const baseline = window.listenerCount()
  await expect(
    openGame3dRoom({
      rules,
      kernel,
      windows(slot) {
        if (slot === 2) throw new Error('injected second window failure')
        return window
      },
    }),
  ).rejects.toThrow('injected second window failure')
  expect(window.scene()).toBeNull()
  expect(window.listenerCount()).toBe(baseline)
}, 60_000)

test('parque 3D: adaptador real recebe teclado, recria réplicas e termina ticks antes de fechar', async () => {
  const kernel = await qualifiedKernel()
  for (const mode of MODES) {
    const { rules } = await compileGame3dRules(mode, kernel.hash)
    const match = await openGame3dAdapterRoom({
      rules,
      kernel,
      windows: () => createGame3dWindow(),
    })
    try {
      await match.step(3)
      for (const slot of SLOTS) {
        const current = match.state(slot)
        const roots = match
          .seat(slot)
          .window.scene()
          ?.scene.getObjectByName('sz-apresentacao')?.children
        expect(roots?.length).toBe(current.publicState.entities.length)
      }
      const before = match.entity(1, 1)?.position[0]
      match.seat(1).window.key('ArrowLeft', 'keydown')
      await match.step(5)
      match.seat(1).window.key('ArrowLeft', 'keyup')
      const after = match.entity(1, 1)?.position[0]
      if (before === undefined || after === undefined) throw new Error('Herói ausente.')
      expect(after).toBeLessThan(before)
      const old = match.seat(1).bridge.findBoundEntity(1)
      await match.reset()
      await match.step(3)
      expect(match.seat(1).bridge.findBoundEntity(1)).not.toBe(old)
      const pending = match.step(3)
      const closing = match.close()
      await Promise.all([pending, closing])
      await expect(match.step()).rejects.toThrow('encerrando')
      for (const slot of SLOTS) expect(match.seat(slot).window.scene()).toBeNull()
      expect(match.room.stats().liveKernelInstances).toBe(0)
    } finally {
      await match.close()
    }
  }
}, 120_000)
