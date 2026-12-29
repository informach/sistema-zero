import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_I3_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-i3'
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
  const item = EXPLORADOR_I3_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const explanation = (item: FaiscaCatalogRound) =>
  (item.solution as Readonly<{ explanation: string }>).explanation
const espera = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label` ou um seletor). */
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
  const click = async (found: HTMLButtonElement | undefined, nome: string) => {
    if (!found) throw new Error(`Botão ausente: ${nome}`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${nome}`)
    await act(async () => found.click())
  }
  /** Toca `times` vezes no botão com esse rótulo inteiro (o `aria-label` ou, sem ele, o texto). */
  const tap = async (label: string, times = 1) => {
    for (let k = 0; k < times; k++)
      await click(
        buttons().find(
          (element) =>
            (element.getAttribute('aria-label') ?? element.textContent?.trim()) === label,
        ),
        label,
      )
  }
  /** Toca no botão do seletor (as esquinas e os lugares de furo têm `data-*`). */
  const tapSel = async (selector: string) =>
    click(container.querySelector<HTMLButtonElement>(selector) ?? undefined, selector)
  const wait = async (ms: number) => act(async () => espera(ms))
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
    tapSel,
    wait,
    said,
    state: () => state,
    evaluate,
    mark,
    close,
    noDots,
  }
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

/** Parado (a figura do cartão sem figura própria), nada se toca. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

// ── I09 · A balança das trocas ───────────────────────────────────────────────────────────

test('I09 R1: troca pelas dicas e equilibra com 9 morangos', async () => {
  const item = round(9, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeFalsy()
  await game.tap('Trocar abacaxi pela dica')
  expect(game.said.at(-1)).toBe('Trocou o abacaxi por 2 maçãs. O peso da esquerda não mudou.')
  await game.tap('Trocar maçã pela dica')
  expect(game.said.at(-1)).toBe('Trocou a maçã por 3 morangos. O peso da esquerda não mudou.')
  const cesta = 'Cesta de morangos: toque para pôr um na direita'
  await game.tap(cesta, 3)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Três é só a maçã. E o abacaxi?',
    marks: ['origem-0'],
  })
  await game.mark(['origem-0'])
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBeGreaterThan(0)
  await game.tap(cesta, 7)
  await game.tap('Prato da direita: toque para tirar um')
  expect(game.state().play).toMatchObject({ direita: 9 })
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I09 R2: tira um saco e cinco cubos dos dois lados; o saco vale 7', async () => {
  const item = round(9, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Tirar só do lado esquerdo')
  expect(game.said.at(-1)).toBe('Agora não está igual! Tire dos dois lados.')
  expect(game.state().play).toMatchObject({ tirados: [0, 0] })
  await game.tap('Tirar um saco dos dois lados')
  await game.tap('Tirar um saco dos dois lados')
  expect(game.said.at(-1)).toBe('Do lado direito não há mais saco para tirar.')
  await game.tap('Tirar um cubo dos dois lados', 5)
  expect(game.said.at(-1)).toBe('Sobrou um saco sozinho. Do outro lado, 7 cubos.')
  expect(game.pedido()).toBe('Quanto pesa um saco?')
  await game.tap('12')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Doze era antes de tirar os 5.',
  })
  await game.tap('7')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I09 R3: o cartão das estrelas e o brinquedo que equilibra com 6 cubos', async () => {
  const item = round(9, 2)
  expectCard(item, 1, 0, 'Três é uma estrela só. São duas!')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Trocar estrela pela dica')
  expect(toy.said.at(-1)).toBe(
    'Trocou a estrela por uma bola e um cubo. O peso da esquerda não mudou.',
  )
  await toy.tap('Trocar bola pela dica')
  await toy.tap('Caixa de cubos: toque para pôr um na direita', 6)
  expect(toy.said.at(-1)).toBe('Equilibrou! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I10 · Contar pelas esquinas ──────────────────────────────────────────────────────────

/** Desenha um caminho (C sobe, D vai para a direita) tocando nas esquinas. */
async function desenha(game: Awaited<ReturnType<typeof mount>>, codigo: string) {
  let i = 0
  let j = 0
  for (const passo of codigo) {
    if (passo === 'C') j++
    else i++
    await game.tapSel(`[data-esquina="${i},${j}"]`)
  }
}

test('I10 R1: acha os seis caminhos; repetido não conta', async () => {
  const item = round(10, 0)
  const game = await mount(item)
  game.noDots()
  await game.tapSel('[data-esquina="1,1"]')
  expect(game.said.at(-1)).toBe('Toque numa esquina vizinha da última, uma de cada vez.')
  await desenha(game, 'CCDD')
  expect(game.said.at(-1)).toBe('Caminho no álbum! Já são 1. Desenhe outro.')
  await desenha(game, 'CCDD')
  expect(game.said.at(-1)).toBe('Esse caminho já tem!')
  expect(game.state().play).toMatchObject({ achados: ['CCDD'] })
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta. Comece pelos que sobem primeiro.',
    marks: ['album'],
  })
  for (const codigo of ['DDCC', 'CDCD', 'DCDC', 'CDDC', 'DCCD']) await desenha(game, codigo)
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I10 R2: soma pelas esquinas até o 10 em B', async () => {
  const item = round(10, 1)
  const game = await mount(item)
  game.noDots()
  await game.tapSel('[data-esquina="2,2"]')
  expect(game.said.at(-1)).toBe('Primeiro as esquinas que chegam nela.')
  await game.tapSel('[data-esquina="1,1"]')
  await game.tap('3')
  expect(game.said.at(-1)).toBe('Chegam 1 pela esquerda e 1 por baixo: 1 mais 1.')
  for (const [esquina, valor] of [
    ['1,1', '2'],
    ['2,1', '3'],
    ['3,1', '4'],
    ['1,2', '3'],
    ['2,2', '6'],
  ] as const) {
    await game.tapSel(`[data-esquina="${esquina}"]`)
    await game.tap(valor)
  }
  await game.tapSel('[data-esquina="3,2"]')
  await game.tap('9')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Chegam 6 pela esquerda e 4 por baixo: 6 mais 4.',
  })
  await game.tap('10')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I10 R3: o cartão da malha 4 por 2 e o brinquedo que soma até 15', async () => {
  const item = round(10, 2)
  expectCard(item, 1, 0, 'Seis é o tamanho de cada caminho, não quantos são.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  for (const j of [1, 2])
    for (const i of [1, 2, 3, 4]) await toy.tapSel(`[data-esquina="${i},${j}"]`)
  expect(toy.said.at(-1)).toBe('Quinze caminhos! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I11 · Dobrar, cortar e abrir ─────────────────────────────────────────────────────────

test('I11 R1: fura o canto das dobras e o oposto e abre', async () => {
  const item = round(11, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Abrir')
  expect(game.said.at(-1)).toBe('Fure o papel primeiro: toque num lugar.')
  await game.tapSel('[data-lugar="1,1"]')
  await game.tapSel('[data-lugar="1,1"]')
  expect(game.state().play).toMatchObject({ furos: [] })
  await game.tapSel('[data-lugar="0,0"]')
  await game.tapSel('[data-lugar="2,2"]')
  await game.tapSel('[data-lugar="1,1"]')
  await game.tap('Abrir')
  await game.wait(900)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Furou demais: cada furo vira quatro.',
  })
  await game.tap('Dobrar de novo')
  await game.tapSel('[data-lugar="1,1"]')
  await game.tap('Abrir')
  await game.wait(900)
  expect(game.state().play).toMatchObject({ abriu: 2 })
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I11 R2: confere a Debinha, conta, tira o pedaço e escolhe 34', async () => {
  const item = round(11, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso! Agora mostre: conte o retângulo e tire o pedaço.',
  })
  await game.tap('Contar o retângulo inteiro')
  await game.wait(2400)
  expect(game.said.at(-1)).toBe('Cinco fileiras de 8: 40. Agora tire o pedaço.')
  await game.tap('Tirar o pedaço')
  await game.tap('40')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Quarenta é o retângulo inteiro. Falta tirar o pedaço.',
  })
  await game.tap('34')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I11 R3: o cartão das folhas e o brinquedo de abrir as dobras', async () => {
  const item = round(11, 2)
  expectCard(item, 0, 2, 'Copiou para o lado: na dobra, o furo fica espelhado.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Abrir uma dobra')
  expect(toy.said.at(-1)).toBe('Abriu uma dobra: dois triângulos, um espelho do outro.')
  await toy.tap('Abrir uma dobra')
  expect(toy.said.at(-1)).toBe('Quatro triângulos espelhados! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I12 · A figura lá na frente ──────────────────────────────────────────────────────────

test('I12 R1: as casinhas na tabela e 31 palitos para 10', async () => {
  const item = round(12, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Mais uma casinha', 2)
  expect(game.said.at(-1)).toBe('3 casinhas: 10 palitos. Chegaram 3.')
  await game.tap('40')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Assim cada casinha teria 4 sozinha. Vizinhas dividem uma parede!',
  })
  await game.mark(['paredes', 'carta-40'])
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBeGreaterThan(0)
  await game.tap('31')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I12 R2: anda os dias e toca no dia 2', async () => {
  const item = round(12, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Mais um dia', 3)
  expect(game.said.at(-1)).toBe('Dia 3: azul 16, verde 19.')
  await game.tap('Dia 3: azul 16, verde 19')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'No dia 3 o verde já passou: 16 e 19.',
  })
  await game.tap('Dia 2: azul 14, verde 14')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('I12 R3: o cartão da figura em L e o brinquedo até 19', async () => {
  const item = round(12, 2)
  expectCard(item, 1, 2, 'Dezenove é a quantidade, não o número da figura.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('1 figura', 8)
  expect(toy.said.at(-1)).toBe('Figura 9: 17 quadradinhos.')
  await toy.tap('1 figura')
  expect(toy.said.at(-1)).toBe('A figura 10 tem 19! Volte ao cartão e escolha.')
  await toy.close()
})
