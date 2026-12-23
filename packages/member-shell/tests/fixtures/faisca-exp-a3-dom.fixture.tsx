import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { A3_AULAS } from '@sistemazero/core/activity-games/explorador/a3-aulas'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = A3_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: aula ${aula}, momento ${m}`)
  return item
}

/** Monta o momento num DOM isolado e joga só com toques (pelo `aria-label`). */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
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
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const nome = (element: HTMLButtonElement) =>
    element.getAttribute('aria-label') ?? element.textContent?.trim() ?? ''
  const tap = async (label: string) => {
    const found = buttons().find((element) => nome(element).startsWith(label))
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  /** Confere como o palco: devolve a conferência e põe as marcas na tela. */
  const conferir = async () => {
    const result = evaluate()
    marks = new Set(result.result === 'not_yet' ? (result.marks ?? []) : [])
    await act(async () => render())
    return result
  }
  const wait = async (ms: number) => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms))
    })
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, buttons, tap, said, state: () => state, evaluate, conferir, wait, close }
}

test('A09 M1: toque-toque nos lugares; a troca corrige e passa', async () => {
  const game = await mount(momento(9, 1))
  await game.tap('Primeiro')
  expect(game.said.at(-1)).toBe('Este é o primeiro.')
  await game.tap('Regar')
  expect(game.said.at(-1)).toBe('Regar. Agora toque num lugar.')
  await game.tap('Primeiro')
  await game.tap('Plantar a semente')
  await game.tap('Depois')
  await game.tap('O broto aparece')
  await game.tap('Por último')
  expect(game.state().play).toMatchObject({ lugares: ['regar', 'plantar', 'broto'] })
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Primeiro a semente vai para a terra. Depois a gente rega.',
  })
  expect(game.container.querySelectorAll('[data-fg-figura].fg-wrong')).toHaveLength(2)
  await game.tap('Plantar a semente')
  await game.tap('Primeiro')
  expect(game.state().play).toMatchObject({ lugares: ['plantar', 'regar', 'broto'] })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A09 M2: o dia de plantar treme e sai; 2, 3 e 4 abrem as cartas; 3 passa', async () => {
  const game = await mount(momento(9, 2))
  await game.tap('Dia 1')
  expect(await game.conferir()).toMatchObject({ result: 'not_yet', marks: ['dia-1'] })
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  await game.tap('Dia 2')
  expect(game.state().play).toMatchObject({ marcados: [2] })
  expect(game.said.at(-1)).toBe('Toque nos próximos dias até chegar ao broto.')
  await game.tap('Dia 2')
  expect(game.said.at(-1)).toBe('Esse dia já tem X.')
  await game.tap('Dia 3')
  expect(game.said.at(-1)).toBe('Agora toque no dia do broto e pare.')
  await game.tap('Dia 4')
  expect(await game.conferir()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('4')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    marks: ['etapa-2', 'dia-1', 'carta-4'],
  })
  await game.tap('3')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A10: a placa fala; o quadrado acende os lados; o triângulo passa (e o de dentro, no M2)', async () => {
  const game = await mount(momento(10, 1))
  await game.tap('A pista diz')
  expect(game.said.at(-1)).toBe('A pista diz: tem três lados.')
  await game.tap('quadrado')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    marks: ['peca-quadrado', 'pista-0-nao', 'contar'],
  })
  await game.wait(2300)
  expect(game.container.querySelectorAll('span.fg-pop')).toHaveLength(4)
  await game.tap('triângulo')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
  const caixa = await mount(momento(10, 2))
  await caixa.tap('triângulo, fora da caixa')
  expect(await caixa.conferir()).toMatchObject({
    feedback: 'Tem três lados, mas está fora da caixa.',
  })
  await caixa.tap('triângulo, dentro da caixa')
  expect(caixa.evaluate()).toMatchObject({ result: 'passed' })
  await caixa.close()
})

test('A11 M1: lua em “pode sair” volta no próximo toque; os dois certos e o Zappy tira a estrela', async () => {
  const game = await mount(momento(11, 1))
  await game.tap('Lua')
  await game.tap('Pode sair')
  expect(await game.conferir()).toMatchObject({
    feedback: 'Olhe a sacola: tem alguma lua? Não tem.',
    marks: ['item-lua', 'cesto-pode'],
  })
  await game.tap('Estrela')
  await game.tap('Pode sair')
  expect(game.state().play).toMatchObject({ postos: [{ id: 'estrela', cesto: 'pode' }] })
  expect(game.said.at(-1)).toBe('Isso! Pode sair.')
  await game.tap('Lua')
  await game.tap('Não pode sair')
  expect(await game.conferir()).toMatchObject({ marks: ['etapa-2'] })
  await game.wait(2600)
  expect(game.said).toContain('Saiu estrela!')
  expect(game.container.querySelector('[data-fg-saiu="estrela"]')).not.toBeNull()
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Saiu estrela! Lua não podia sair: não tem lua na sacola.',
  })
  await game.close()
})

test('A11 M2: as três cenas nos cestos', async () => {
  const game = await mount(momento(11, 2))
  await game.tap('Caixa com redondas e quadradas')
  await game.tap('Vai acontecer')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    marks: ['item-misturada', 'cesto-vai'],
  })
  await game.tap('Caixa com redondas e quadradas')
  await game.tap('Pode acontecer')
  await game.tap('Caixa só com redondas. Tirar uma redonda')
  await game.tap('Vai acontecer')
  await game.tap('Caixa só com redondas. Tirar uma quadrada')
  await game.tap('Não pode acontecer')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A12: pares tocando (a que tem par é recusada); bandejas com sobra e iguais', async () => {
  const game = await mount(momento(12, 1))
  await game.tap('Peça de cima 1')
  expect(game.said.at(-1)).toBe('Agora toque numa peça de baixo.')
  await game.tap('Peça de baixo 3')
  expect(game.said.at(-1)).toBe('Um par.')
  await game.tap('Peça de cima 1')
  expect(game.said.at(-1)).toBe('Essa já tem par. Escolha uma sem linha.')
  for (const [a, b] of [
    [2, 1],
    [3, 2],
    [4, 4],
    [5, 5],
  ]) {
    await game.tap(`Peça de cima ${a}`)
    await game.tap(`Peça de baixo ${b}`)
  }
  expect(game.container.querySelector('[data-fg-linhas="5"]')).not.toBeNull()
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()

  const bandejas = await mount(momento(12, 2))
  const leva = async (para: string) => {
    await bandejas.tap('Peça no montinho')
    await bandejas.tap(para)
  }
  for (let i = 0; i < 4; i++) await leva('Bandeja em fila')
  await leva('Bandeja em fila')
  expect(bandejas.said.at(-1)).toBe('A fila está cheia: quatro casas.')
  await bandejas.tap('Peça na fila')
  await bandejas.tap('Montinho')
  await leva('Bandeja espalhada')
  await leva('Bandeja espalhada')
  expect(bandejas.state().play).toMatchObject({ fila: 3, espalhada: 2 })
  expect(await bandejas.conferir()).toMatchObject({
    feedback: 'Sobrou uma sem par. Não estão iguais.',
  })
  expect(bandejas.container.querySelectorAll('[data-fg-sobra]')).toHaveLength(1)
  expect(bandejas.container.querySelector('[data-fg-linhas="2"]')).not.toBeNull()
  await leva('Bandeja espalhada')
  expect(bandejas.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Três e três: nenhuma sobrou. São iguais!',
  })
  await bandejas.close()
})
