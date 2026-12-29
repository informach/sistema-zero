import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  faiscaGameHasCheckButton,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { renderToStaticMarkup } from 'react-dom/server'
import { rodadaAntigaDaFaisca } from '../../../core/tests/fixtures/faisca-rodadas-antigas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'
import { FaiscaGameStage } from '../../src/components/activity-library/games/faisca-game-stage'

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

const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))

/** Monta o jogo e devolve toques por rótulo (sem arrastar), o estado e o que o Zappy disse. */
async function mount(config: FaiscaGameConfig, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(config)
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="jogo"
        config={config}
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
  const buttons = (label: string) =>
    [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )
  const tap = async (label: string, nth = 0) => {
    const found = buttons(label)[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  return {
    container,
    tap,
    buttons,
    said,
    state: () => state,
    async unmount() {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}

async function playRound(
  item: FaiscaCatalogRound,
  moves: (tap: (label: string) => Promise<void>) => Promise<void>,
) {
  const game = await mount(item.config)
  await moves((label) => game.tap(label))
  const result = evaluateFaiscaGame(item.config, item.solution, game.state())
  await game.unmount()
  return result
}

/** A figura do cartão não tem nada para apertar. */
async function expectStill(config: FaiscaGameConfig) {
  const game = await mount(config, 'still')
  const enabled = [...game.container.querySelectorAll('button')].filter((b) => !b.disabled)
  expect(enabled).toHaveLength(0)
  expect(game.container.innerHTML.length).toBeGreaterThan(200)
  const html = game.container.innerHTML
  await game.unmount()
  return html
}

test('as rodadas 10 a 12 aparecem sem levar a solução para a tela', () => {
  for (const number of [10, 11, 12])
    for (const index of [0, 1, 2]) {
      const item = round(number, index)
      const html = renderToStaticMarkup(
        <FaiscaGameStage
          stepId="etapa"
          prompt={item.prompt}
          hints={item.hints}
          config={item.config}
          state={createFaiscaGameState(item.config)}
          disabled={false}
          readOnly={false}
          canCheck={false}
          delayed={false}
          hintCount={0}
          onHint={() => undefined}
          onChange={() => undefined}
          onReset={() => undefined}
          onCheck={() => undefined}
          onDecide={() => undefined}
        />,
      )
      // Como nos canvas: só os jogos de montar e arrumar têm o Conferir; os outros respondem no toque.
      // O saquinho de arrumar traz o Conferir dentro da própria tela.
      const { config } = item
      const naTela = config.mechanic === 'sorteio' && Boolean(config.equalize || config.compareWith)
      expect(html.includes('aria-label="Conferir"')).toBe(
        faiscaGameHasCheckButton(config) || naTela,
      )
      expect(html).not.toContain(item.solution.explanation)
      for (const reason of item.solution.card?.reasons ?? [])
        if (reason) expect(html).not.toContain(reason)
    }
})

test('casas: leva cada bicho para a casa só com toques, e as pistas acendem', async () => {
  expect(
    await playRound(round(10, 0), async (tap) => {
      await tap('Gato')
      await tap('Casa amarela')
      await tap('Cachorro')
      await tap('Casa azul')
      await tap('Coelho')
      await tap('Casa verde')
    }),
  ).toMatchObject({ result: 'passed' })
  // A rodada de antes: a segunda pista diz onde o coelho NÃO mora.
  expect(
    await playRound(rodadaAntigaDaFaisca('i10.1'), async (tap) => {
      await tap('Gato')
      await tap('Casa amarela')
      await tap('Cachorro')
      await tap('Casa verde')
      await tap('Coelho')
      await tap('Casa azul')
    }),
  ).toMatchObject({ result: 'passed' })

  // Pista quebrada acende vermelha; tocar na casa ocupada devolve o bicho; a pista fala.
  const game = await mount(round(10, 0).config)
  await game.tap('Gato')
  await game.tap('Casa verde')
  expect(game.buttons('Pista 1')[0]?.getAttribute('aria-label')).toContain('Não cumprida.')
  await game.tap('Casa verde')
  expect(game.state().play).toMatchObject({ slotOf: [null, null, null] })
  await game.tap('Pista 2')
  expect(game.said.at(-1)).toBe('O coelho mora à direita do gato.')
  await game.unmount()
})

test('casas na fila: figura parada do cartão e brinquedo das alturas', async () => {
  const item = round(10, 2)
  const html = await expectStill(item.config)
  expect(html).toContain('Debinha é mais alta que Dedé.')
  const toy = await mount(item.config, 'toy')
  await toy.tap('Debinha')
  await toy.tap('Lugar do mais alto')
  await toy.tap('Dedé')
  await toy.tap('Lugar do meio')
  await toy.tap('Zappy')
  await toy.tap('Lugar do mais baixo')
  const lit = toy.buttons('Pista').map((b) => b.getAttribute('aria-label') ?? '')
  expect(lit.every((label) => label.endsWith('Cumprida.'))).toBe(true)
  expect(toy.state().play).toMatchObject({ slotOf: [2, 0, 1] })
  await toy.unmount()
})

test('saquinhos: escolher o saquinho, igualar e o brinquedo do azar', async () => {
  expect(
    await playRound(round(11, 0), async (tap) => {
      await tap('Saquinho A')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await playRound(round(11, 0), async (tap) => {
      await tap('Saquinho B')
    }),
  ).toMatchObject({ result: 'not_yet', marks: ['saquinho-1'] })

  const compare = await mount(round(11, 0).config)
  await compare.tap('Sortear 10 vezes no saquinho A')
  await wait(1900)
  expect(compare.said.at(-1)).toMatch(/^No saquinho A, saiu estrela \d+ vezes em 10\.$/)
  await compare.unmount()

  expect(
    await playRound(round(11, 1), async (tap) => {
      await tap('Lua na mesa')
      await tap('Lua na mesa')
      await tap('Lua na mesa')
    }),
  ).toMatchObject({ result: 'passed' })
  expect(
    await playRound(round(11, 1), async (tap) => {
      await tap('Estrela no saquinho')
      await tap('Estrela no saquinho')
      await tap('Lua na mesa')
    }),
  ).toMatchObject({ result: 'passed' })

  const item = round(11, 2)
  const html = await expectStill(item.config)
  expect(html).toContain('Saquinho com 1 estrela e 3 luas')
  const toy = await mount(item.config, 'toy')
  await toy.tap('E se der azar?')
  await wait(2900)
  const order = [...toy.container.querySelectorAll('ol[aria-label="O que saiu, em ordem"] li')].map(
    (li) => li.getAttribute('aria-label'),
  )
  expect(order).toEqual(['1: lua', '2: lua', '3: lua', '4: estrela'])
  expect(toy.said).toContain('Com muito azar, a estrela só sai na tirada 4.')
  await toy.tap('Guardar tudo de volta')
  for (let i = 0; i < 4; i++) await toy.tap('Tirar uma')
  expect(toy.buttons('Tirar uma')[0]?.disabled).toBe(true)
  expect(toy.said.some((text) => text?.startsWith('Saiu a estrela!'))).toBe(true)
  await toy.unmount()
}, 15_000)

test('roupas: todas as fotos sem repetir, e o sorvete do cartão', async () => {
  const first = await mount(round(12, 0).config)
  await first.tap('Cartola')
  await first.tap('Camiseta amarela')
  await first.tap('Tirar foto')
  await first.tap('Camiseta verde')
  await first.tap('Tirar foto')
  await first.tap('Tirar foto')
  expect(first.said.at(-1)).toBe('Essa já tem!')
  await first.tap('Boné')
  await first.tap('Tirar foto')
  await first.tap('Camiseta amarela')
  await first.tap('Tirar foto')
  expect(first.state().play).toMatchObject({
    photos: [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ],
  })
  expect(
    evaluateFaiscaGame(round(12, 0).config, round(12, 0).solution, first.state()),
  ).toMatchObject({ result: 'passed' })
  await first.unmount()

  expect(
    await playRound(round(12, 1), async (tap) => {
      for (const hat of ['Cartola', 'Boné'])
        for (const shirt of ['Camiseta amarela', 'Camiseta verde', 'Camiseta roxa']) {
          await tap(hat)
          await tap(shirt)
          await tap('Tirar foto')
          // Desmarca para a próxima volta escolher de novo.
          await tap(hat)
          await tap(shirt)
        }
    }),
  ).toMatchObject({ result: 'passed' })

  const item = round(12, 2)
  await expectStill(item.config)
  const toy = await mount(item.config, 'toy')
  for (const flavor of ['Sorvete de morango', 'Sorvete de chocolate', 'Sorvete de menta']) {
    await toy.tap(flavor)
    for (const topping of ['Granulado', 'Calda']) {
      await toy.tap(topping)
      await toy.tap('Tirar foto')
    }
  }
  const play = toy.state().play
  expect(play.mechanic === 'combinacoes' ? play.photos.length : 0).toBe(6)
  await toy.unmount()
})
