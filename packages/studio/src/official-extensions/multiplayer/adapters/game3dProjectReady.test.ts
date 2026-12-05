import { expect, test } from 'bun:test'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createGame3dWindow } from './__fixtures__/game3d/game3dWindow'
import { openGame3dAdapterRoom } from './__fixtures__/game3d/room'
import { compileGame3dRules } from './__fixtures__/game3d/rules'

test('a sala espera a execução assíncrona do módulo antes de entregar estados às quatro cenas', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileGame3dRules('cooperative', kernel.hash)
  const match = await openGame3dAdapterRoom({
    rules,
    kernel,
    windows: () => {
      const window = createGame3dWindow()
      return {
        ...window,
        async run() {
          // Controlled module-loader latency, not a retry or a wait for an assertion to settle.
          await new Promise((resolve) => setTimeout(resolve, 50))
          await window.run()
        },
      }
    },
  })
  try {
    expect([...match.seats.values()].every((seat) => seat.window.scene() !== null)).toBe(true)
    await match.step(2)
    for (const seat of match.seats.values())
      expect(seat.window.scene()?.scene.getObjectByName('sz-apresentacao')).toBeDefined()
  } finally {
    await match.close()
  }
})

test('falha assíncrona ao abrir o módulo descarta as cenas já criadas', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileGame3dRules('cooperative', kernel.hash)
  const windows: ReturnType<typeof createGame3dWindow>[] = []
  const originalListeners = new Map<ReturnType<typeof createGame3dWindow>, number>()
  await expect(
    openGame3dAdapterRoom({
      rules,
      kernel,
      windows: (slot) => {
        const window = createGame3dWindow()
        originalListeners.set(window, window.listenerCount())
        windows.push(window)
        return {
          ...window,
          async run() {
            await window.run()
            if (slot === 2) throw new Error('Módulo de projeto recusado.')
          },
        }
      },
    }),
  ).rejects.toThrow('Módulo de projeto recusado.')
  expect(windows).toHaveLength(2)
  for (const window of windows) {
    expect(window.api.currentScene()).toBeNull()
    const baseline = originalListeners.get(window)
    if (baseline === undefined) throw new Error('A medição original da janela está ausente.')
    expect(window.listenerCount()).toBe(baseline)
  }
})
