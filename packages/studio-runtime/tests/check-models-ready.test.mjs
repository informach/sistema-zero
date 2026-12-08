import { expect, spyOn, test } from 'bun:test'
import {
  observeSteadyFrames,
  usesSharedModelLoader,
  waitForModels,
} from '../runtime/check-models-ready.mjs'

test('modelos ainda pendentes no prazo não autorizam os passos do objetivo', async () => {
  let now = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  try {
    await expect(
      waitForModels(
        {
          waitForTimeout: async () => {
            now += 5000
          },
        },
        { main: async (fn) => (fn.toString().includes('SZGame3D') ? true : 1) },
      ),
    ).rejects.toThrow()
  } finally {
    clock.mockRestore()
  }
})

test('falha de observação não é tratada como zero modelos pendentes', async () => {
  await expect(
    waitForModels(
      {},
      {
        main: async () => {
          throw new Error('probe desconectado')
        },
      },
    ),
  ).rejects.toThrow('probe desconectado')
})

test('quadros continuamente lentos encerram com indisponibilidade', async () => {
  let now = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  const frames = async () => {
    now += 5000
    return 700
  }
  try {
    await expect(
      waitForModels(
        {},
        {
          main: async (fn, ms) => (ms ? frames() : fn.toString().includes('SZGame3D') ? true : 0),
          isolated: frames,
        },
      ),
    ).rejects.toThrow()
  } finally {
    clock.mockRestore()
  }
})

test('jogo 2D não espera nem inspeciona modelos 3D', async () => {
  let reads = 0
  await waitForModels(
    {},
    {
      main: async () => {
        reads++
        return false
      },
    },
  )
  expect(reads).toBe(1)
})

test('só libera após carregar, observar quadros estáveis e reconferir pendências', async () => {
  let remaining = 2
  let frames = 0
  let reads = 0
  await waitForModels(
    {
      waitForTimeout: async () => {
        remaining--
      },
    },
    {
      main: async (fn) => {
        if (fn.toString().includes('SZGame3D')) return true
        reads++
        return remaining
      },
      isolated: async () => {
        frames++
        return 110
      },
    },
  )
  expect(frames).toBe(1)
  expect(reads).toBe(4)
})

test('primeiro quadro atrasado não conta como janela estável', async () => {
  const previous = globalThis.requestAnimationFrame
  const now = performance.now()
  globalThis.requestAnimationFrame = (callback) => {
    queueMicrotask(() => callback(now + 5000))
    return 1
  }
  try {
    expect(await observeSteadyFrames(2000)).toBe(Infinity)
  } finally {
    globalThis.requestAnimationFrame = previous
  }
})

test('uma leitura que nunca responde fica limitada pelo relógio do executor', async () => {
  await expect(waitForModels({}, { main: () => new Promise(() => {}) })).rejects.toThrow(
    'não ficou pronto no prazo',
  )
}, 20_000)

/** Roda as leituras da sonda numa janela de mentira (o que `probe.main` faz na página). */
async function withWindow(fake, run) {
  const previous = globalThis.window
  globalThis.window = fake
  try {
    return await run()
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
}

test('quem carrega modelos: o Jogo 3D e a mesa 3D da Cena Viva; o palco 2D não', async () => {
  const cases = [
    [{}, false],
    [{ SZGame3D: {} }, true],
    [{ SZCenaViva: { __palco: '3d' } }, true],
    [{ SZCenaViva: { __palco: '2d' } }, false],
    [{ SZCenaViva: {} }, false],
    [{ SZCenaViva: null }, false],
  ]
  for (const [fake, expected] of cases)
    expect(await withWindow(fake, () => usesSharedModelLoader())).toBe(expected)
})

test('a mesa 3D da Cena Viva espera a peça do Molda chegar, pela mesma régua do Jogo 3D', async () => {
  const fake = { SZCenaViva: { __palco: '3d' }, __szModelosPendentes: 1 }
  let frames = 0
  let waits = 0
  await withWindow(fake, () =>
    waitForModels(
      {
        waitForTimeout: async () => {
          waits++
          // A peça chega: o carregador compartilhado desconta a pendência.
          fake.__szModelosPendentes = 0
        },
      },
      {
        main: async (fn) => fn(),
        isolated: async () => {
          frames++
          return 110
        },
      },
    ),
  )
  expect(waits).toBe(1)
  expect(frames).toBe(1)
})

test('a mesa 3D da Cena Viva com a peça que não chega no prazo não autoriza os passos', async () => {
  let now = 0
  const clock = spyOn(Date, 'now').mockImplementation(() => now)
  try {
    await expect(
      withWindow({ SZCenaViva: { __palco: '3d' }, __szModelosPendentes: 1 }, () =>
        waitForModels(
          {
            waitForTimeout: async () => {
              now += 5000
            },
          },
          { main: async (fn) => fn() },
        ),
      ),
    ).rejects.toThrow('não ficou pronto no prazo')
  } finally {
    clock.mockRestore()
  }
})

test('o palco 2D da Cena Viva não espera nem inspeciona modelos', async () => {
  let reads = 0
  await withWindow({ SZCenaViva: { __palco: '2d' }, __szModelosPendentes: 1 }, () =>
    waitForModels(
      {},
      {
        main: async (fn) => {
          reads++
          return fn()
        },
      },
    ),
  )
  expect(reads).toBe(1)
})
