import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { renderToStaticMarkup } from 'react-dom/server'
import { rodadaAntigaDaFaisca } from '../../../core/tests/fixtures/faisca-rodadas-antigas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import {
  FAISCA_PACE,
  type FaiscaGameMode,
} from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
// A viagem e o contar junto andam sozinhos: aqui, depressa.
FAISCA_PACE.count = 5
FAISCA_PACE.stop = 10
const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 200)))

function round(game: number, index: number): FaiscaCatalogRound {
  const item = FAISCA_INTERMEDIARIO_ACTIVITIES.find((entry) => entry.number === game)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${game} ${index}`)
  return item
}

type Tap = (label: string, nth?: number) => Promise<void>
type Mounted = Readonly<{
  container: HTMLElement
  tap: Tap
  state: () => ActivityFaiscaGameState
  said: (string | null)[]
  unmount: () => Promise<void>
}>

/** Monta o jogo; o rótulo casa inteiro ou até a vírgula ou os dois pontos (“Minhoca 1” não pega a 10). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play'): Promise<Mounted> {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="jogo"
        config={item.config}
        state={state}
        disabled={false}
        marks={new Set()}
        mode={mode}
        onChange={(next) => {
          state = next
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const tap: Tap = async (label, nth = 0) => {
    const found = [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) => {
      const aria = element.getAttribute('aria-label') ?? ''
      return aria === label || aria.startsWith(`${label},`) || aria.startsWith(`${label}:`)
    })[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  return {
    container,
    tap,
    state: () => state,
    said,
    unmount: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

async function play(item: FaiscaCatalogRound, moves: (tap: Tap) => Promise<void>) {
  const game = await mount(item)
  await moves(game.tap)
  const result = evaluateFaiscaGame(item.config, item.solution, game.state())
  await game.unmount()
  return result
}

const label = (container: HTMLElement, selector: string) =>
  container.querySelector(selector)?.getAttribute('aria-label')

test('as rodadas de contar aparecem sem levar a solução para a tela', () => {
  for (const game of [1, 2, 3, 4, 13])
    for (const index of [0, 1, 2])
      for (const mode of ['play', 'still', 'toy'] as const) {
        const item = round(game, index)
        const html = renderToStaticMarkup(
          <FaiscaGameFields
            id="jogo"
            config={item.config}
            state={createFaiscaGameState(item.config)}
            disabled={false}
            marks={new Set()}
            mode={mode}
            onChange={() => undefined}
            onSay={() => undefined}
          />,
        )
        expect(html).not.toContain(item.solution.explanation)
        expect(html.length).toBeGreaterThan(200)
      }
})

test('filhotes e ônibus: rodadas 1 e 2 só com toques', async () => {
  expect(
    await play(round(1, 0), async (tap) => {
      for (let worm = 0; worm < 6; worm++) {
        await tap(`Minhoca ${worm + 1}`)
        await tap(`Filhote ${Math.floor(worm / 2) + 1}`)
      }
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round(1, 1), async (tap) => {
      for (let worm = 0; worm < 6; worm++) {
        await tap(`Minhoca ${worm + 1}`)
        await tap(`Filhote ${Math.floor(worm / 2) + 1}`)
      }
      await tap('2')
    }),
  ).toMatchObject({ result: 'passed' })

  const bus = await mount(round(2, 0))
  expect(label(bus.container, '[aria-label$="no ônibus"]')).toBe('3 pessoas no ônibus')
  await bus.tap('4')
  await bus.tap('Ver a viagem')
  await settle()
  expect(label(bus.container, '[aria-label$="no ônibus"]')).toBe('4 pessoas no ônibus')
  // Como no canvas: a viagem anda sozinha e o Zappy conta junto quem ficou.
  expect(bus.said).toEqual([
    'Agora aperte Ver a viagem!',
    'Parada 1: entram 2.',
    'Parada 2: saem 1.',
    '1',
    '2',
    '3',
    '4',
  ])
  expect(evaluateFaiscaGame(round(2, 0).config, round(2, 0).solution, bus.state())).toMatchObject({
    result: 'passed',
  })
  await bus.unmount()
  expect(await play(rodadaAntigaDaFaisca('i2.2'), (tap) => tap('5'))).toMatchObject({
    result: 'passed',
  })
})

test('melancia, trem e cubão: rodadas 1 e 2 só com toques', async () => {
  expect(
    await play(round(3, 0), async (tap) => {
      for (let i = 0; i < 3; i++) await tap('Pôr uma maçã no prato')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await play(round(3, 1), async (tap) => {
      for (let i = 0; i < 6; i++) await tap('Pôr uma maçã no prato')
      await tap('Devolver uma maçã para a cesta')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(await play(round(4, 0), (tap) => tap('Figura lua'))).toMatchObject({ result: 'passed' })
  expect(await play(round(4, 1), (tap) => tap('Figura sol'))).toMatchObject({ result: 'passed' })
  expect(
    await play(round(13, 0), async (tap) => {
      for (let i = 1; i <= 4; i++) await tap(`Buraco ${i}`)
      await tap('4')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(await play(round(13, 1), (tap) => tap('4'))).toMatchObject({ result: 'passed' })
})

test('a figura parada do cartão não tem nada para tocar', async () => {
  for (const game of [1, 2, 3, 4, 13]) {
    const still = await mount(round(game, 2), 'still')
    const enabled = [...still.container.querySelectorAll<HTMLButtonElement>('button')].filter(
      (button) => !button.disabled,
    )
    expect(enabled.map((button) => button.getAttribute('aria-label'))).toEqual([])
    await still.unmount()
  }
})

test('os brinquedos do cartão mexem sem as cartas de resposta', async () => {
  const noCards = (container: HTMLElement, values: readonly number[]) => {
    for (const value of values)
      expect(container.querySelector(`button[aria-label="${value}"]`)).toBeNull()
  }

  const chicks = await mount(round(1, 2), 'toy')
  for (let worm = 0; worm < 10; worm++) {
    await chicks.tap(`Minhoca ${worm + 1}`)
    await chicks.tap(`Filhote ${Math.floor(worm / 2) + 1}`)
  }
  await chicks.tap('Minhoca 11')
  await chicks.tap('Filhote 1')
  expect(chicks.said.at(-1)).toBe('Esse filhote já comeu duas! Dê para outro.')
  noCards(chicks.container, [8, 10, 12])
  await chicks.unmount()

  const bus = await mount(round(2, 2), 'toy')
  expect(label(bus.container, '[aria-label$="no ônibus"]')).toBe('6 pessoas no ônibus')
  await bus.tap('Voltar o filme')
  expect(label(bus.container, '[aria-label$="no ônibus"]')).toBe('4 pessoas no ônibus')
  noCards(bus.container, [2, 4, 6])
  await bus.unmount()

  const scale = await mount(round(3, 2), 'toy')
  for (let i = 0; i < 6; i++) await scale.tap('Pôr uma maçã no prato')
  const balanced = scale.state().play
  expect(balanced.mechanic === 'balanca' && balanced.right).toBe(6)
  await scale.unmount()

  const train = await mount(round(4, 2), 'toy')
  await train.tap('Abrir o túnel')
  for (const wagon of [2, 3, 5, 6, 8, 9]) await train.tap(`Vagão ${wagon}`)
  await train.tap('Vagão 1')
  expect(train.said.slice(-2)).toEqual(['6', 'Esse é sol. Conte só luas.'])
  expect(train.container.textContent).toContain('6')
  await train.unmount()

  const cubes = await mount(round(13, 2), 'toy')
  for (const hole of [1, 2, 3]) await cubes.tap(`Buraco ${hole}`)
  const filled = cubes.state().play
  expect(filled.mechanic === 'cubos3d' && filled.added?.length).toBe(3)
  noCards(cubes.container, [2, 3, 4])
  await cubes.unmount()
})
