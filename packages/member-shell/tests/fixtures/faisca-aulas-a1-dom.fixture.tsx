import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { A1_AULAS } from '@sistemazero/core/activity-games/explorador/a1-aulas'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = A1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let decided = 0
  const said: string[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={false}
        marks={marks}
        onChange={(next) => {
          state = next
          marks = new Set()
          render()
        }}
        onDecide={(next) => {
          decided++
          state = next
          marks = new Set()
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const tap = async (label: string, nth = 0) => {
    const found = [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    await act(async () => render())
    return result
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, tap, said, check, close, state: () => state, decided: () => decided }
}

test('A01 M1: uma peça em cada lugar (tocar e tocar) e o toque no lugar vazio', async () => {
  const game = await mount(momento(1, 1))
  await game.tap('Peça 1')
  await game.tap('Lugar 1')
  expect(game.state().play).toMatchObject({ onde: [0, null, null] })
  await game.tap('Peça 2')
  await game.tap('Lugar 1')
  expect(game.said.at(-1)).toBe('Esse lugar já tem peça. Cada lugar recebe uma.')
  await game.tap('Peça 2')
  await game.tap('Lugar 2')
  await game.tap('Peça 3')
  await game.tap('Lugar 4')
  expect(game.said.at(-1)).toBe('Toque no lugar que ficou sem peça.')
  await game.tap('Lugar 2')
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['lugar-1'] })
  // O lugar tocado treme (o porquê no material).
  expect(game.container.querySelector('[aria-label^="Lugar 2"]')?.classList).toContain('fg-wrong')
  await game.tap('Lugar 3')
  expect(game.decided()).toBe(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A01 M2: contar tocando (de novo é recusado); as cartas têm bolinhas', async () => {
  const game = await mount(momento(1, 2))
  await game.tap('Peça', 0)
  await game.tap('Peça', 0)
  expect(game.said.at(-1)).toContain('Essa já foi contada!')
  for (const i of [1, 2, 3, 4]) await game.tap('Peça', i)
  expect(game.state().play).toMatchObject({ contadas: [0, 1, 2, 3, 4] })
  expect(game.said.at(-1)).toContain('Cinco! O último número diz quantas peças há.')
  await game.close()
})

test('A02 M1: as duas chegam, a carta 6 abre a etapa 2, duas saem e passa', async () => {
  const game = await mount(momento(2, 1))
  const conferirPedras = (noCarrinho: number, comDica = false) => {
    const pedras = game.container.querySelectorAll('button[aria-label^="Pedra "]')
    expect(pedras).toHaveLength(6)
    expect(game.container.querySelectorAll('[aria-label="Pedra no carrinho"]')).toHaveLength(
      noCarrinho,
    )
    for (const pedra of pedras) {
      const corpo = pedra.querySelector('svg path')
      expect(corpo?.getAttribute('fill')).toBe('#a9b4c8')
      if (!comDica) expect(corpo?.getAttribute('stroke')).toBe('#6b7891')
    }
  }
  conferirPedras(2)
  await game.tap('Pedra no lago')
  expect(game.said.at(-1)).toBe('Essa já estava no lago. Leve as do carrinho.')
  await game.tap('Pedra no carrinho')
  conferirPedras(1)
  await game.tap('Pedra no carrinho')
  conferirPedras(0)
  expect(game.said.at(-1)).toBe('Quantas pedras agora?')
  // As cartas mostram bolinhas (a Faísca não lê algarismos).
  expect(game.container.querySelectorAll('[aria-label="6"] .rounded-full')).toHaveLength(6)
  await game.tap('4')
  expect(await game.check()).toMatchObject({ marks: ['carta-4', 'novas'] })
  conferirPedras(0, true)
  await game.tap('6')
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['etapa-2'] })
  await game.tap('Pedra no lago', 0)
  expect(game.said.at(-1)).toBe('Saiu uma. Leve mais uma.')
  await game.tap('Pedra no lago', 0)
  conferirPedras(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A03 M2: marcar dois e passar é passar demais; devolver um iguala', async () => {
  const game = await mount(momento(3, 2))
  await game.tap('Morango, no prato da esquerda', 0)
  await game.tap('Morango, no prato da esquerda', 1)
  await game.tap('Prato da direita')
  expect(await game.check()).toMatchObject({
    feedback: 'Passou demais: um perde e o outro ganha. Devolva uma.',
  })
  await game.tap('Morango, no prato da direita', 0)
  await game.tap('Prato da esquerda')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A04 M1: toque é errado (os cartões piscam); palma e a parte que recomeça', async () => {
  const game = await mount(momento(4, 1))
  // A bandeja vem depois da fila: palma e toque da fila são os dois primeiros de cada nome.
  await game.tap('toque na mesa', 2)
  expect(await game.check()).toMatchObject({ marks: ['vazio', 'pisca'] })
  await game.tap('palma', 2)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('palma', 0)
  expect(game.said.at(-1)).toBe('E qual vem junto?')
  await game.tap('toque na mesa', 0)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
