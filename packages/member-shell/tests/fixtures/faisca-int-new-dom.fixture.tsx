import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  faiscaMirrorExpected,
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

/** Monta o jogo num DOM isolado e joga só com toques (cliques em botões). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  const said: string[] = []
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
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const tap: Tap = async (label, nth = 0) => {
    const found = buttons().filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, buttons, tap, said, state: () => state, close }
}

async function play(item: FaiscaCatalogRound, moves: (tap: Tap) => Promise<void>) {
  const game = await mount(item)
  await moves(game.tap)
  const result = evaluateFaiscaGame(item.config, item.solution, game.state())
  await game.close()
  return result
}

/** Pinta a asa direita no lugar do espelho, uma cor de cada vez. */
async function paintMirror(item: FaiscaCatalogRound, tap: Tap) {
  if (item.config.mechanic !== 'espelho') throw new Error('mecânica')
  const { columns, colors } = item.config
  for (const color of colors) {
    if (colors.length > 1) await tap(`Cor ${color}`)
    for (const cell of faiscaMirrorExpected(item.config).filter((each) => each.color === color))
      await tap(`Asa direita, linha ${cell.y + 1}, coluna ${cell.x - columns + 1}`)
  }
}

test('espelho: as asas das rodadas 1 e 2 só com toques', async () => {
  expect(await play(round(5, 0), (tap) => paintMirror(round(5, 0), tap))).toMatchObject({
    result: 'passed',
  })
  expect(await play(round(5, 1), (tap) => paintMirror(round(5, 1), tap))).toMatchObject({
    result: 'passed',
  })
  // Tocar de novo na mesma cor apaga o quadradinho.
  const item = round(5, 0)
  const game = await mount(item)
  await game.tap('Asa direita, linha 1, coluna 1')
  expect(game.state().play).toMatchObject({ painted: [{ x: 3, y: 0, color: 'rosa' }] })
  await game.tap('Asa direita, linha 1, coluna 1')
  expect(game.state().play).toMatchObject({ painted: [] })
  await game.close()
})

test('espelho: quem copia igual ouve que no espelho fica virado', async () => {
  const item = round(5, 0)
  if (item.config.mechanic !== 'espelho') throw new Error('mecânica')
  const cells = item.config.cells
  const result = await play(item, async (tap) => {
    for (const cell of cells) await tap(`Asa direita, linha ${cell.y + 1}, coluna ${cell.x + 1}`)
  })
  expect(result).toMatchObject({ result: 'not_yet' })
  expect(result.feedback).toContain('copiou igual')
})

test('roda: as rodadas 1 e 2 andando com o Zappy e tocando o dia', async () => {
  expect(
    await play(round(9, 0), async (tap) => {
      await tap('Andar um dia')
      await tap('Andar um dia')
      await tap('Quarta')
    }),
  ).toMatchObject({ result: 'passed' })
  const game = await mount(round(9, 1))
  for (let step = 0; step < 3; step++) await game.tap('Andar um dia')
  expect(game.state().play).toMatchObject({ zappy: 1 })
  expect(game.said.at(-1)).toBe('Segunda.')
  await game.tap('Voltar um dia')
  expect(game.state().play).toMatchObject({ zappy: 0 })
  await game.tap('Segunda')
  expect(evaluateFaiscaGame(round(9, 1).config, round(9, 1).solution, game.state())).toMatchObject({
    result: 'passed',
  })
  await game.close()
  // Escolher o dia sem dar a volta: a dica fala da roda.
  const wrong = await play(round(9, 1), (tap) => tap('Sábado'))
  expect(wrong).toMatchObject({ result: 'not_yet', marks: ['dia-6'] })
})

test('cartão (rodada 3): a figura fica parada e o brinquedo mexe', async () => {
  for (const item of [round(5, 2), round(9, 2)]) {
    const still = await mount(item, 'still')
    expect(still.container.innerHTML.length).toBeGreaterThan(0)
    expect(
      still.buttons().filter((button) => !button.disabled && !button.closest('fieldset:disabled')),
    ).toHaveLength(0)
    await still.close()
  }
  const paper = await mount(round(5, 2), 'toy')
  expect(paper.container.querySelector('[data-fg-paper]')?.getAttribute('data-fg-paper')).toBe(
    'dobrado',
  )
  await paper.tap('Abrir o papel')
  expect(paper.state().play).toMatchObject({ opened: true })
  expect(paper.container.querySelector('[data-fg-paper]')?.getAttribute('data-fg-paper')).toBe(
    'aberto',
  )
  await paper.tap('Dobrar de novo')
  expect(paper.state().play).toMatchObject({ opened: false })
  await paper.close()
  const wheel = await mount(round(9, 2), 'toy')
  expect(wheel.container.textContent).toContain('ontem')
  await wheel.tap('Andar um dia')
  await wheel.tap('Andar um dia')
  await wheel.tap('Terça')
  expect(wheel.state().play).toMatchObject({ zappy: 2, answer: 2 })
  await wheel.close()
})
