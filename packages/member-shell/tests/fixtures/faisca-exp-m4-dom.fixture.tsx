import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_M4_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-m4'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { rodadaAntiga } from '../../../core/tests/fixtures/explorador-rodadas-antigas'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import { SEMOLHAR_PACE } from '../../src/components/activity-library/games/explorador/m4-semolhar'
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

// A tirada com azar anda devagar na tela; aqui, quase na hora.
SEMOLHAR_PACE.tirada = 2

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_M4_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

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
  const tap = async (label: string, times = 1) => {
    for (let i = 0; i < times; i++) {
      const found = buttons().find((element) =>
        (element.getAttribute('aria-label') ?? '').startsWith(label),
      )
      if (!found) throw new Error(`Botão ausente: ${label}`)
      if (found.disabled || found.closest('fieldset:disabled'))
        throw new Error(`Botão desligado: ${label}`)
      await act(async () => found.click())
    }
  }
  /** Espera a tirada com azar terminar (os timers do brinquedo). */
  const wait = () => act(async () => new Promise((done) => setTimeout(done, 80)))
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
  const noDots = () => {
    expect(container.querySelectorAll('.rounded-full.bg-current')).toHaveLength(0)
    expect(container.querySelectorAll('span.size-3.rounded-full')).toHaveLength(0)
  }
  const wrong = () => container.querySelectorAll('.fg-wrong').length
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    wait,
    said,
    state: () => state,
    evaluate,
    mark,
    close,
    noDots,
    wrong,
  }
}

const enabled = (buttons: HTMLButtonElement[]) =>
  buttons.filter((button) => !button.disabled && !button.closest('fieldset:disabled'))

/** O cartão: a figura própria, a letra certa passa e a errada devolve o porquê. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, why: string) {
  expect(exploradorCardFigure(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
}

async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

// ── E13 · Tirar sem olhar ────────────────────────────────────────────────────────────────

test('E13 R1: com 3, o azar só traz vermelhas; com 4, a azul é certa', async () => {
  const game = await mount(round(13, 0))
  game.noDots()
  expect(exploradorCardFigure(round(13, 0).config)).toBeNull()
  await game.tap('Tirar uma a menos')
  expect(game.said.at(-1)).toBe('Tire pelo menos uma.')
  await game.tap('Tirar uma a mais', 2)
  expect(game.state().play).toMatchObject({ count: 3, drawn: false })
  await game.tap('Tirar com azar')
  expect(game.said).toContain('Com azar, sai o pior primeiro. Veja!')
  await game.wait()
  expect(game.said).toContain('Três: vermelha.')
  expect(game.state().play).toMatchObject({ count: 3, drawn: true })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com azar, ainda não veio azul. Tire mais!',
    marks: ['nao'],
  })
  await game.mark(['nao'])
  expect(game.wrong()).toBeGreaterThanOrEqual(1)
  await game.tap('Tirar uma a mais')
  expect(game.state().play).toMatchObject({ count: 4, drawn: false })
  await game.tap('Tirar com azar')
  await game.wait()
  expect(game.container.querySelectorAll('[aria-label="4: azul"]')).toHaveLength(1)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Mesmo com azar, a quarta é azul! As 3 vermelhas saem antes.',
  })
  await game.close()
})

test('E13 R2: duas meias saem diferentes; quatro é demais; três faz par', async () => {
  const game = await mount(round(13, 1))
  game.noDots()
  await game.tap('Tirar uma a mais')
  await game.tap('Tirar com azar')
  await game.wait()
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com azar, as duas saem diferentes! Tire mais.',
    marks: ['nao'],
  })
  await game.tap('Tirar uma a mais', 2)
  await game.tap('Tirar com azar')
  await game.wait()
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Deu certo, mas dá com menos. Olhe quando ficou certo!',
    marks: ['demais'],
  })
  await game.tap('Tirar uma a menos')
  await game.tap('Tirar com azar')
  await game.wait()
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Com azar, a terceira sempre faz par! As duas primeiras são diferentes.',
  })
  await game.close()
})

test('E13 R3: o cartão (6) e o brinquedo da caixa', async () => {
  const item = round(13, 2)
  expectCard(item, 2, 0, 'Com azar, as duas primeiras são verdes.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Tirar uma a mais', 2)
  await toy.tap('Tirar com azar')
  await toy.wait()
  expect(toy.said.at(-1)).toBe('Com azar, não veio uma amarela. Tire mais!')
  await toy.tap('Tirar uma a mais', 3)
  await toy.tap('Tirar com azar')
  await toy.wait()
  expect(toy.said.at(-1)).toBe('Mesmo com azar, com 6 é certeza! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E14 · O código dos símbolos ──────────────────────────────────────────────────────────

test('E14 R1: 8 e 6 não são iguais; 7 e 7 abrem a lua, que leva 4', async () => {
  const item = rodadaAntiga('b14.1')
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Cubo da mesa', 8)
  await game.tap('Saquinho 2')
  await game.tap('Cubo da mesa', 6)
  expect(game.state().play).toMatchObject({ split: [8, 6] })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ficou 8 e 6. As estrelas são iguais: o mesmo em cada saquinho.',
    marks: ['pista-0', 'saco-0', 'saco-1'],
  })
  await game.mark(['pista-0', 'saco-0', 'saco-1'])
  expect(game.wrong()).toBeGreaterThanOrEqual(2)
  await game.tap('Tirar um cubo do saquinho 1')
  await game.tap('Cubo da mesa')
  expect(game.said.at(-1)).toBe(
    '7 em cada! A estrela vale 7. Agora a pista 2: encha a lua até dar 11.',
  )
  expect(
    game
      .buttons()
      .some((b) => b.getAttribute('aria-label') === 'Saquinho 1: estrela, 7 cubos, pronto'),
  ).toBe(true)
  await game.tap('Cubo da mesa', 2)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: '7 e 2 dão 9. Ainda falta para 11.',
    marks: ['pista-1', 'saco-2'],
  })
  await game.tap('Cubo da mesa', 2)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'A lua vale 4! Sete e quatro dão onze.',
  })
  await game.close()
})

test('E14 R2: três quadrados dão 9; o cofre abre com 3, 4 e 2', async () => {
  const game = await mount(round(14, 1))
  game.noDots()
  await game.tap('Aumentar quadrado', 2)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Três quadrados dão 6, não 9. Cada símbolo vale o mesmo.',
    marks: ['pista-0'],
  })
  await game.tap('Aumentar quadrado')
  await game.tap('Aumentar triângulo', 5)
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', marks: ['pista-1'] })
  await game.tap('Diminuir triângulo')
  await game.tap('Aumentar bolinha', 2)
  expect(game.container.querySelector('[aria-label="O cofre abriu"]')).not.toBeNull()
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'O cofre abriu! Quadrado 3, triângulo 4, bolinha 2.',
  })
  await game.close()
})

test('E14 R3: o cartão (3) e o brinquedo das duas pistas', async () => {
  const item = round(14, 2)
  expectCard(item, 1, 0, 'Cinco é o coração.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Aumentar coração', 5)
  await toy.tap('Aumentar estrela', 3)
  expect(toy.said.at(-1)).toBe(
    'As duas pistas fecharam! Veja quanto vale cada símbolo. Volte ao cartão e escolha.',
  )
  await toy.close()
})

// ── E15 · As caixas da fábrica ───────────────────────────────────────────────────────────

test('E15 R1: 6 em cada bandeja e contar de 6 em 6 até 24', async () => {
  const game = await mount(round(15, 0))
  game.noDots()
  expect(exploradorCardFigure(round(15, 0).config)).toBeNull()
  await game.tap('Biscoito da mesa', 7)
  expect(game.state().play).toMatchObject({ fill: [6, 1, 0, 0] })
  await game.tap('Tirar um biscoito da bandeja 2')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda há 18 biscoitos na mesa.',
    marks: ['mesa'],
  })
  await game.tap('Biscoito da mesa', 18)
  expect(game.said.at(-1)).toBe('Seis em cada bandeja! Conte de 6 em 6.')
  expect(game.pedido()).toBe('Quantos biscoitos são ao todo?')
  await game.tap('Carta 18')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Dezoito são só 3 bandejas. Falta a última!',
    marks: ['carta-18'],
  })
  await game.mark(['carta-18'])
  expect(game.wrong()).toBe(1)
  await game.tap('Carta 24')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Quatro bandejas de 6: 24 biscoitos.',
  })
  await game.close()
})

test('E15 R2: cinco caixas cheias e sobram 3; mais uma caixa, 6', async () => {
  const game = await mount(round(15, 1))
  game.noDots()
  await game.tap('Monte com 23 biscoitos')
  expect(game.state().play).toMatchObject({ fill: [1, 0, 0, 0, 0] })
  await game.tap('Encher a próxima caixa', 5)
  expect(game.state().play).toMatchObject({ fill: [4, 4, 4, 4, 4] })
  expect(game.said.at(-1)).toBe('Sobraram 3. E agora?')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'As caixas estão cheias e ainda sobram 3. Pegue mais uma caixa.',
    marks: ['mais'],
  })
  await game.tap('Carta 5')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'E os 3 que sobraram? Eles também precisam de caixa.',
    marks: ['pilha', 'carta-5'],
  })
  await game.tap('Pegar mais uma caixa')
  expect(game.said.at(-1)).toBe('Mais uma caixa! Guarde os que sobraram.')
  await game.tap('Encher a próxima caixa')
  expect(game.state().play).toMatchObject({ fill: [4, 4, 4, 4, 4, 3], answer: null })
  expect(game.said.at(-1)).toBe('Todos guardados!')
  expect(game.pedido()).toBe('Quantas caixas são para guardar todos os biscoitos?')
  await game.tap('Carta 6')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Cinco caixas cheias e mais uma para os 3 que sobraram: 6 caixas.',
  })
  await game.close()
})

test('E15 R3: o cartão (4) e o brinquedo das caixas de 5', async () => {
  const item = round(15, 2)
  expectCard(item, 1, 0, 'Ficam 2 biscoitos de fora!')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Encher a próxima caixa', 3)
  await toy.tap('Encher a próxima caixa')
  expect(toy.said.at(-1)).toBe('As caixas estão cheias e ainda sobram 2. Pegue mais uma caixa.')
  await toy.tap('Pegar mais uma caixa')
  await toy.tap('Encher a próxima caixa')
  expect(toy.said.at(-1)).toBe(
    'Todos guardados: 3 caixas cheias e mais uma, 4 caixas. Volte ao cartão e escolha.',
  )
  expect(toy.buttons().some((b) => (b.getAttribute('aria-label') ?? '').startsWith('Carta'))).toBe(
    false,
  )
  await toy.close()
})

// ── E16 · A unidade importa ──────────────────────────────────────────────────────────────

test('E16 R1: a alta transborda com 5, a baixa leva 7; a baixa guarda mais', async () => {
  const game = await mount(round(16, 0))
  game.noDots()
  expect(exploradorCardFigure(round(16, 0).config)).toBeNull()
  await game.tap('Mais um copo na jarra alta', 5)
  expect(game.said.at(-1)).toBe('Encheu com 5 copos!')
  await game.tap('Mais um copo na jarra alta')
  expect(game.said.at(-1)).toBe('Transbordou! Essa jarra já está cheia com 5 copos.')
  await game.tap('Mais um copo na jarra baixa', 7)
  expect(game.state().play).toMatchObject({ cups: [5, 7], jar: null })
  await game.tap('Jarra alta')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'A alta parece maior, mas conte os copos: 5 contra 7.',
    marks: ['jarra-0'],
  })
  await game.tap('Jarra baixa')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! A baixa leva 7 copos e a alta só 5.',
  })
  await game.close()
})

test('E16 R2: cobrir a mesa com 12 borrachas; 6 são os palitos', async () => {
  const game = await mount(round(16, 1))
  game.noDots()
  await game.tap('Pôr borracha', 5)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ponha borrachas até cobrir a mesa toda.',
  })
  await game.tap('Pôr borracha', 7)
  expect(game.said.at(-1)).toBe('Cobriu a mesa! Conte as borrachas.')
  expect(game.container.querySelector('[aria-label="12 borrachas na mesa"]')).not.toBeNull()
  await game.tap('Pôr borracha')
  expect(game.said.at(-1)).toBe('A mesa já está coberta de borrachas.')
  await game.tap('Carta 6')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Seis são os palitos. A borracha é metade do palito: precisa de mais.',
    marks: ['carta-6'],
  })
  await game.tap('Carta 12')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Cada palito vale 2 borrachas: 12 borrachas.',
  })
  await game.close()
})

test('E16 R3: o cartão (8) e o brinquedo dos palitos que viram clipes', async () => {
  const item = round(16, 2)
  expectCard(item, 2, 0, 'Repartiu. Clipe é menor: precisa de mais.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Palito 1')
  await toy.tap('Palito 1')
  expect(toy.said.at(-1)).toBe('Esse palito já virou 2 clipes.')
  for (const n of [2, 3, 4]) await toy.tap(`Palito ${n}`)
  expect(toy.state().play).toMatchObject({ swapped: [0, 1, 2, 3] })
  expect(toy.said.at(-1)).toBe('Todos trocados! Conte os clipes: 8. Volte ao cartão e escolha.')
  await toy.close()
})
