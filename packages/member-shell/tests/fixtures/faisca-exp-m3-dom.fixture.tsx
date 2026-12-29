import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_M3_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-m3'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import {
  PedidoDaVez,
  type PedidosDoJogo,
  SEM_PEDIDOS,
} from '../../src/components/activity-library/games/explorador/pedido-da-vez'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_M3_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const explanation = (item: FaiscaCatalogRound) =>
  (item.solution as Readonly<{ explanation: string }>).explanation

/** O rótulo bate inteiro, ou é o começo seguido de espaço, vírgula ou ponto. */
const matches = (label: string, wanted: string) =>
  label === wanted || [' ', ',', '.'].some((end) => label.startsWith(`${wanted}${end}`))

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  // A pergunta da vez vai para o balão do Zappy; aqui ela fica guardada para conferir.
  const pedidos: Record<keyof PedidosDoJogo, string | null> = { ...SEM_PEDIDOS }
  const dizer = (qual: keyof PedidosDoJogo, pergunta: string | null) => {
    pedidos[qual] = pergunta
  }
  const render = () =>
    root.render(
      <PedidoDaVez.Provider value={dizer}>
        <FaiscaGameFields
          id="jogo"
          config={item.config}
          state={state}
          disabled={false}
          marks={marks}
          mode={mode}
          onChange={(next) => {
            state = next
            marks = new Set()
            render()
          }}
          onSay={(text) => said.push(text)}
        />
      </PedidoDaVez.Provider>,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  /**
   * Toca `times` vezes; com `exact`, só o rótulo inteiro (o quadradinho ainda sem número); com
   * `emPe`, no desenho em pé do celular (`data-m3-retrato`).
   */
  const tap = async (label: string, times = 1, exact = false, emPe = false) => {
    for (let k = 0; k < times; k++) {
      const found = buttons().find((element) => {
        const own = element.getAttribute('aria-label') ?? ''
        if (emPe && !element.closest('[data-m3-retrato]')) return false
        return exact ? own === label : matches(own, label)
      })
      if (!found) throw new Error(`Botão ausente: ${label}`)
      if (found.disabled || found.closest('fieldset:disabled'))
        throw new Error(`Botão desligado: ${label}`)
      await act(async () => found.click())
    }
  }
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  /** Nenhum número como bolinha (o Explorador lê algarismos). */
  const noDots = () =>
    expect(container.querySelectorAll('.rounded-full.bg-current')).toHaveLength(0)
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    said,
    state: () => state,
    evaluate,
    mark,
    close,
    noDots,
  }
}

/**
 * Quantos `seletor` há em cada desenho: o largo (o do canvas) e o em pé (`data-m3-retrato`, só
 * no celular). O DOM de teste não aplica o CSS, então os dois estão montados.
 */
function porDesenho(container: HTMLElement, seletor: string) {
  const todos = [...container.querySelectorAll(seletor)]
  const emPe = todos.filter((element) => element.closest('[data-m3-retrato]')).length
  return { largo: todos.length - emPe, emPe }
}

const enabled = (buttons: HTMLButtonElement[]) =>
  buttons.filter((button) => !button.disabled && !button.closest('fieldset:disabled'))

/** O cartão: a figura própria, a letra certa passa e a errada devolve o porquê. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, why: string) {
  expect(exploradorCardFigure(item.config)).toBeTruthy()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
}

/** O cartão não aparece parado, e o brinquedo liga. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

// ── E09 · A balança dos pesos escondidos ─────────────────────────────────────────────────

test('E09 R1: tira 3 de cada lado, os sacos abrem e 8 cubos viram 4 e 4', async () => {
  const item = round(9, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeFalsy()
  // Tirar de um lado só: a balança pende.
  await game.tap('Cubo da esquerda')
  expect(game.state().play).toMatchObject({ taken: [1, 0] })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'A balança não está igual. Devolva o cubo.',
    marks: ['balanca'],
  })
  await game.mark(['balanca'])
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThan(0)
  await game.tap('Cubo fora da balança, toque para devolver')
  expect(game.state().play).toMatchObject({ taken: [0, 0] })
  await game.tap('Saco fechado')
  expect(game.said.at(-1)).toBe('O saco está fechado. Deixe só os sacos na balança para descobrir.')
  expect(game.container.textContent).toContain('Nenhum saiu ainda')
  await game.tap('Tirar dos dois lados', 2)
  expect(game.container.textContent).toContain('Saíram 2 de cada lado')
  await game.tap('Tirar dos dois lados')
  expect(game.container.textContent).toContain('Saíram 3 de cada lado')
  expect(game.state().play).toMatchObject({ taken: [3, 3] })
  expect(game.said.at(-1)).toBe(
    'Só os sacos ficaram: valem 8 cubos. Toque nos sacos e reparta os 8 cubos.',
  )
  // Repartir torto: os sacos são iguais.
  await game.tap('Saco 1', 5)
  await game.tap('Saco 2', 3)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Os sacos são iguais: o mesmo em cada um. Reparta de novo.',
    marks: ['escondido-0', 'escondido-1'],
  })
  await game.tap('Repartir de novo')
  expect(game.state().play).toMatchObject({ fill: [0, 0] })
  // No desenho em pé (celular) os sacos repartem do mesmo jeito.
  await game.tap('Saco 1', 4, false, true)
  await game.tap('Saco 2', 4, false, true)
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('E09 R2: seis laranjas equilibram duas melancias; três é uma melancia só', async () => {
  const item = round(9, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Melancia')
  expect(game.said.at(-1)).toBe('Uma melancia pesa o mesmo que três laranjas.')
  await game.tap('Laranja na cesta', 3)
  expect(game.state().play).toMatchObject({ pan: 3 })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Três laranjas equilibram uma melancia só. Quantas melancias há no prato?',
    marks: ['escondido-1'],
  })
  await game.mark(['escondido-1'])
  expect(porDesenho(game.container, '.fg-m3-pisca')).toEqual({ largo: 1, emPe: 1 })
  await game.tap('Laranja na cesta', 4)
  expect(game.evaluate()).toMatchObject({ result: 'not_yet' })
  await game.tap('Laranja no prato')
  expect(game.state().play).toMatchObject({ pan: 6 })
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('E09 R3: o cartão das três bolas e o brinquedo de repartir 12', async () => {
  const item = round(9, 2)
  expectCard(item, 0, 2, 'Doze são as três bolas juntas.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Bola 1', 5)
  await toy.tap('Bola 2', 4)
  await toy.tap('Bola 3', 3)
  expect(toy.said.at(-1)).toBe('As bolas são iguais: o mesmo em cada uma. Reparta de novo.')
  await toy.tap('Repartir de novo')
  await toy.tap('Bola 1', 4)
  await toy.tap('Bola 2', 4)
  await toy.tap('Bola 3', 4)
  expect(toy.said.at(-1)).toBe('Quatro cubos em cada bola! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E10 · Caminhos na cidade ─────────────────────────────────────────────────────────────

test('E10 R1: dois caminhos diferentes até a padaria; o repetido não vale', async () => {
  const item = round(10, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Cruzamento 3, 1')
  expect(game.said.at(-1)).toBe('Ande um quarteirão por vez: toque num cruzamento vizinho.')
  // Direita, direita, direita, cima, cima.
  for (const p of ['2, 1', '3, 1', '4, 1', '4, 2']) await game.tap(`Cruzamento ${p}`)
  await game.tap('Cruzamento 3, 2')
  expect(game.said.at(-1)).toBe('Só vale para a direita ou para cima.')
  await game.tap('Padaria 4, 3')
  expect(game.said.at(-1)).toBe('Cinco quarteirões! Guardei. Agora ache outro caminho diferente.')
  expect(game.state().play).toMatchObject({ path: [[0, 3]] })
  expect(game.evaluate()).toMatchObject({ result: 'not_yet' })
  // O mesmo de novo.
  for (const p of ['2, 1', '3, 1', '4, 1', '4, 2']) await game.tap(`Cruzamento ${p}`)
  await game.tap('Padaria 4, 3')
  expect(game.said.at(-1)).toBe('Esse caminho já tem! Faça outro diferente.')
  // Cima, cima e depois a direita.
  for (const p of ['1, 2', '1, 3', '2, 3', '3, 3']) await game.tap(`Cruzamento ${p}`)
  await game.tap('Padaria 4, 3')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('E10 R2: a rua em obras e o caminho longo; o mais curto tem 7', async () => {
  const item = round(10, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Cruzamento 2, 1')
  await game.tap('Cruzamento 3, 1')
  await game.tap('Cruzamento 4, 1')
  expect(game.said.at(-1)).toBe('Rua em obras! Desvie por outra rua.')
  await game.tap('Cruzamento 1, 1 no caminho')
  expect(game.state().play).toMatchObject({ path: [[0, 3]] })
  // Um caminho de 9.
  for (const p of ['1, 2', '1, 3', '2, 3', '3, 3', '3, 2', '4, 2', '5, 2', '5, 3'])
    await game.tap(`Cruzamento ${p}`)
  await game.tap('Padaria 5, 4')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Chegou com 9! Mas dá com menos quarteirões. Toque no caminho para voltar.',
  })
  await game.tap('Cruzamento 1, 2 no caminho')
  expect(game.state().play).toMatchObject({
    path: [
      [0, 3],
      [0, 2],
    ],
  })
  for (const p of ['2, 2', '3, 2', '4, 2', '5, 2', '5, 3']) await game.tap(`Cruzamento ${p}`)
  await game.tap('Padaria 5, 4')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  expect(game.container.textContent).toContain('7')
  await game.close()
})

test('E10 R3: o cartão (3) e o brinquedo dos três caminhos de A até B', async () => {
  const item = round(10, 2)
  expectCard(item, 1, 0, 'Faltou um: o que sobe primeiro.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Cruzamento 2, 1')
  await toy.tap('Cruzamento 3, 1')
  await toy.tap('Ponto B 3, 2')
  expect(toy.said.at(-1)).toBe('Guardei! Tem outro caminho?')
  await toy.tap('Cruzamento 2, 1')
  await toy.tap('Cruzamento 2, 2')
  await toy.tap('Ponto B 3, 2')
  expect(toy.said.at(-1)).toBe('Mais um! Falta algum?')
  await toy.tap('Cruzamento 2, 1')
  await toy.tap('Cruzamento 2, 2')
  await toy.tap('Ponto B 3, 2')
  expect(toy.said.at(-1)).toBe('Esse caminho já tem! Faça outro diferente.')
  await toy.tap('Cruzamento 1, 2')
  await toy.tap('Cruzamento 2, 2')
  await toy.tap('Ponto B 3, 2')
  expect(toy.said.at(-1)).toBe('Achou os três caminhos! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E11 · Cobrir sem buraco ──────────────────────────────────────────────────────────────

/** Toca na casa (x, y) do tabuleiro (as casas vêm linha a linha). */
async function tapCasa(
  game: Awaited<ReturnType<typeof mount>>,
  cols: number,
  x: number,
  y: number,
) {
  const casas = game
    .buttons()
    .filter((button) => (button.getAttribute('aria-label') ?? '').startsWith('Casa '))
  const casa = casas[y * cols + x]
  if (!casa) throw new Error(`Casa ausente: ${x}, ${y}`)
  await act(async () => casa.click())
}
test('E11 R1: a barra deita, as três peças cobrem o 4 × 2; para fora e o buraco', async () => {
  const item = round(11, 0)
  const game = await mount(item)
  game.noDots()
  await tapCasa(game, 6, 1, 1)
  expect(game.said.at(-1)).toBe('Toque numa peça primeiro.')
  // A amarela para fora do retângulo.
  await game.tap('Peça amarela de dois')
  await tapCasa(game, 6, 0, 0)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Um pedaço ficou para fora do retângulo.',
    marks: ['casa-0-0', 'casa-1-0'],
  })
  await tapCasa(game, 6, 3, 2)
  // A laranja em L no canto; a azul deita e vem para a linha de cima.
  await game.tap('Peça laranja em L')
  await tapCasa(game, 6, 1, 1)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Olhe o buraco piscando! Falta peça.',
  })
  await game.tap('Peça azul comprida')
  await game.tap('Peça azul comprida')
  expect(game.state().play).toMatchObject({ turns: [1, 0, 0] })
  await tapCasa(game, 6, 2, 1)
  expect(game.state().play).toMatchObject({
    at: [
      [2, 1],
      [1, 1],
      [3, 2],
    ],
  })
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  // Devolver para a bandeja abre o buraco.
  await game.tap('Devolver a peça escolhida para a bandeja')
  expect(game.state().play).toMatchObject({ at: [null, [1, 1], [3, 2]] })
  await game.close()
})

test('E11 R2: contar os quadradinhos; a alta parece maior, a larga tem 7', async () => {
  const item = round(11, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Quadradinho da figura larga', 7, true)
  expect(game.said.at(-1)).toBe('7')
  await game.tap('Quadradinho da figura alta', 6, true, true)
  expect(game.said.at(-1)).toBe('6')
  await game.tap('Quadradinho da figura alta 3')
  expect(game.said.at(-1)).toBe('Esse já foi contado: é o 3.')
  await game.tap('Escolher a figura alta')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'A azul parece maior, mas conte os quadradinhos: ela tem 6, a laranja tem 7.',
    marks: ['contar', 'figura-0'],
  })
  await game.mark(['contar', 'figura-0'])
  expect(porDesenho(game.container, '.fg-wrong')).toEqual({ largo: 1, emPe: 1 })
  await game.tap('Escolher a figura larga')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('E11 R3: o cartão (10) e o brinquedo de contar o que sobrou', async () => {
  const item = round(11, 2)
  expectCard(item, 1, 0, 'Esqueceu o pedaço que saiu.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Pedaço que saiu')
  expect(toy.said.at(-1)).toBe('Esse pedaço saiu. Ele não conta!')
  expect(toy.buttons().some((b) => b.getAttribute('aria-label') === '10')).toBe(false)
  await toy.tap('Quadradinho', 10, true)
  expect(toy.said.at(-1)).toBe('Dez! Contou todos. Quantos sobraram?')
  await toy.tap('12')
  expect(toy.said.at(-1)).toBe('Esqueceu o pedaço que saiu.')
  await toy.tap('10')
  expect(toy.said.at(-1)).toBe('Contou todos! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E12 · Padrões que crescem ────────────────────────────────────────────────────────────

test('E12 R1: a figura 4 tem 8 cubos; com 7, os amarelos mostram os DOIS novos', async () => {
  const item = round(12, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Cubo da cesta', 7)
  expect(game.state().play).toMatchObject({ count: 7 })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'De uma figura para a outra chegam DOIS cubos. Olhe os amarelos!',
    marks: ['novos'],
  })
  await game.tap('Cubo da cesta', 2, false, true)
  await game.tap('Figura 4 com 9 cubos')
  expect(game.state().play).toMatchObject({ count: 8 })
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('E12 R2: 13 palitos; o que falta pisca, e 16 seria com quadrados soltos', async () => {
  const item = round(12, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Lugar de palito', 12)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Falta um palito: olhe o lugar piscando.',
    marks: ['palito-12'],
  })
  expect(game.pedido()).toBeNull()
  await game.tap('Lugar de palito')
  expect(game.pedido()).toBe('Quantos palitos tem a figura 4?')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Quatro quadrados! Quantos palitos você usou? Escolha a carta.',
  })
  await game.tap('16')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Quatro vezes quatro seria 16. Mas os quadrados vizinhos dividem um palito!',
    marks: ['palito-9', 'palito-10', 'palito-11'],
  })
  await game.tap('13')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  // Tirar um palito devolve a carta.
  await game.tap('Palito')
  expect(game.state().play).toMatchObject({ answer: null })
  await game.close()
})

test('E12 R3: o cartão (11) e o brinquedo das bolinhas em V', async () => {
  const item = round(12, 2)
  expectCard(item, 1, 0, 'Dobrou o 5. Cada figura ganha duas!')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Próxima figura: mais duas bolinhas')
  expect(toy.said.at(-1)).toBe('Figura 4: chegaram mais dois.')
  await toy.tap('Próxima figura: mais duas bolinhas')
  expect(toy.said.at(-1)).toBe('Figura 5! Quantas bolinhas? Escolha a carta.')
  await toy.tap('9')
  expect(toy.said.at(-1)).toBe('Nove é a figura 4.')
  await toy.tap('10')
  expect(toy.said.at(-1)).toBe('Comece do 7 e conte de dois em dois.')
  await toy.tap('11')
  expect(toy.said.at(-1)).toBe('Achou! Volte ao cartão e escolha.')
  await toy.close()
})
