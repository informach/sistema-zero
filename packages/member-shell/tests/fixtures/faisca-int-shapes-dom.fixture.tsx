import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function round(number: number, index: number): FaiscaCatalogRound {
  const item = FAISCA_INTERMEDIARIO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[
    index
  ]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

type Tap = (label: string, nth?: number) => Promise<void>
type Screen = Readonly<{ container: HTMLElement; tap: Tap; wait: (ms: number) => Promise<void> }>

/** Monta a mecânica num DOM isolado e joga só com toques (cliques em botões). */
async function mount(
  item: FaiscaCatalogRound,
  mode: FaiscaGameMode,
  moves: (screen: Screen) => Promise<void>,
) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="jogo"
        config={item.config}
        state={state}
        disabled={mode === 'still'}
        marks={new Set()}
        mode={mode}
        onChange={(next) => {
          state = next
          render()
        }}
        onSay={() => undefined}
      />,
    )
  await act(async () => render())
  const tap: Tap = async (label, nth = 0) => {
    const found = [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  // O act só aplica as mudanças ao sair: espera em fatias, para as animações andarem.
  const wait = async (ms: number) => {
    for (let spent = 0; spent < ms; spent += 50)
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })
  }
  await moves({ container, tap, wait })
  const result = evaluateFaiscaGame(item.config, item.solution, state)
  await act(async () => root.unmount())
  container.remove()
  return result
}

const labels = (container: HTMLElement) =>
  [...container.querySelectorAll('[aria-label]')].map(
    (element) => element.getAttribute('aria-label') ?? '',
  )

test('caminho: a maçã no caminho e o caminho mais curto pela maçã e pela flor', async () => {
  expect(
    await mount(round(6, 0), 'play', async ({ tap }) => {
      for (const arrow of ['cima', 'cima', 'a direita', 'a direita', 'baixo', 'baixo'])
        await tap(`Para ${arrow}`)
      await tap('Para a direita')
      await tap('Para a direita')
    }),
  ).toMatchObject({ result: 'passed' })
  // Ir direto chega em casa, mas pula a maçã.
  expect(
    await mount(round(6, 0), 'play', async ({ tap }) => {
      for (let i = 0; i < 4; i++) await tap('Para a direita')
    }),
  ).toMatchObject({ result: 'not_yet' })
  expect(
    await mount(round(6, 1), 'play', async ({ tap }) => {
      await tap('Para cima')
      await tap('Para a direita')
      await tap('Para a direita')
      for (let i = 0; i < 3; i++) await tap('Para baixo')
      await tap('Para a direita')
      await tap('Para a direita')
      await tap('Para cima')
      await tap('Para cima')
    }),
  ).toMatchObject({ result: 'passed' })
})

test('montagem: peças a mais ficam na bandeja e a casa cinza já está ocupada', async () => {
  expect(
    await mount(round(7, 0), 'play', async ({ tap }) => {
      await tap('Peça a')
      await tap('Casa 2, 2')
      await tap('Peça b')
      await tap('Girar a peça escolhida')
      await tap('Girar a peça escolhida')
      await tap('Casa 3, 2')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await mount(round(7, 1), 'play', async ({ container, tap }) => {
      expect(labels(container)).toContain('Casa 2, 2, ocupada')
      await tap('Peça c')
      await tap('Girar a peça escolhida')
      await tap('Casa 4, 2')
      await tap('Peça b')
      await tap('Casa 2, 3')
      await tap('Peça a')
      await tap('Girar a peça escolhida')
      await tap('Casa 3, 2')
    }),
  ).toMatchObject({ result: 'passed' })
})

test('medir: encher as fitas com blocos e comparar medidas de blocos diferentes', async () => {
  expect(
    await mount(round(8, 0), 'play', async ({ tap }) => {
      for (let i = 0; i < 6; i++) await tap('Pôr um bloco pequeno na fita de cima')
      for (let i = 0; i < 4; i++) await tap('Pôr um bloco grande na fita de baixo')
      await tap('Tirar o último bloco da fita de baixo')
      await tap('3')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await mount(round(8, 1), 'play', async ({ container, tap }) => {
      await tap('Medir com pequenos')
      expect(container.textContent).toContain('8')
      await tap('A cobrinha verde é maior')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await mount(round(8, 1), 'play', (screen) => screen.tap('A cobrinha laranja é maior')),
  ).toMatchObject({ result: 'not_yet' })
})

test('cartões 6, 7 e 8: a figura parada não mexe e traz as letras de A a E', async () => {
  for (const number of [6, 7, 8])
    await mount(round(number, 2), 'still', async ({ container }) => {
      const enabled = [...container.querySelectorAll<HTMLButtonElement>('button')].filter(
        (button) => !button.disabled,
      )
      expect(enabled).toHaveLength(0)
      const all = labels(container)
      if (number === 6) {
        for (const letter of ['A', 'B', 'C', 'D', 'E']) expect(all).toContain(`casa ${letter}`)
        expect(all).toContain('Passo 5: Para a direita')
        expect(container.textContent).not.toContain('Voar')
      }
      if (number === 7) {
        expect(container.querySelectorAll('button')).toHaveLength(0)
        expect(container.querySelector('[aria-label="Peças para pôr"]')).toBeNull()
      }
      if (number === 8)
        for (const letter of ['A', 'B', 'C', 'D', 'E']) expect(all).toContain(`Caminho ${letter}`)
    })
})

test('brinquedos dos cartões: voar, encaixar e contar os pedacinhos', async () => {
  await mount(round(6, 2), 'toy', async ({ container, tap, wait }) => {
    expect(labels(container).some((label) => label.startsWith('Para cima'))).toBe(false)
    await tap('Voar')
    await wait(3600)
    expect(labels(container)).toContain('Zappy, na casa C')
  })
  await mount(round(7, 2), 'toy', async ({ container, tap }) => {
    expect(container.querySelectorAll('[aria-label^="Peça "]')).toHaveLength(5)
    await tap('Peça d')
    for (let i = 0; i < 3; i++) await tap('Girar a peça escolhida')
    await tap('Casa 4, 2')
    expect(labels(container)).toContain('Quadro: a peça encaixou')
  })
  await mount(round(8, 2), 'toy', async ({ container, tap, wait }) => {
    await tap('Caminho C')
    await wait(3200)
    const panel = [...container.querySelectorAll('button')].find((button) =>
      (button.getAttribute('aria-label') ?? '').startsWith('Caminho C'),
    )
    expect(panel?.querySelectorAll('[data-fg-lit]')).toHaveLength(7)
    expect(panel?.textContent).toContain('7')
  })
}, 15_000)
