import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_I1_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-i1'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import {
  PedidoDaVez,
  type PedidosDoJogo,
  SEM_PEDIDOS,
} from '../../src/components/activity-library/games/explorador/pedido-da-vez'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import {
  FAISCA_PACE,
  type FaiscaGameMode,
} from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

FAISCA_PACE.count = 5
FAISCA_PACE.stop = 5

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_I1_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelo `aria-label` ou pelo texto). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let disabled = false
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
          disabled={disabled}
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
  const nome = (element: HTMLButtonElement) =>
    element.getAttribute('aria-label') ?? element.textContent?.trim() ?? ''
  const tap = async (label: string, nth = 0) => {
    const found = buttons().filter((element) => nome(element).startsWith(label))[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const taps = async (label: string, times: number) => {
    for (let i = 0; i < times; i++) await tap(label)
  }
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  const wait = async (ms: number) => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms))
    })
  }
  const close = async () => {
    disabled = true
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
    taps,
    said,
    state: () => state,
    evaluate,
    mark,
    wait,
    close,
    noDots,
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

// ── I01 · A fábrica das centenas ─────────────────────────────────────────────────────────

test('I01 R1: duas trocas em cascata e a carta 243; 143 acende os envelopes', async () => {
  const game = await mount(round(1, 0))
  game.noDots()
  expect(exploradorCardFigure(round(1, 0).config)).toBeNull()
  await game.taps('Monte de figurinhas soltas', 10)
  expect(game.said.at(-1)).toBe('Fechou um envelope: dez figurinhas!')
  await game.taps('Monte de figurinhas soltas', 10)
  await game.taps('Monte de envelopes', 10)
  expect(game.said.at(-1)).toBe('Fechou uma caixa: dez envelopes são cem!')
  expect(game.state().play).toMatchObject({ soltas: 20, pacotes: 10 })
  await game.tap('Monte de caixas de cem: 2')
  await game.tap('143')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'E os dez envelopes a mais? Eles fecham mais uma caixa!',
    marks: ['carta-143', 'envelopes'],
  })
  await game.mark(['carta-143', 'envelopes'])
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThanOrEqual(2)
  await game.tap('243')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Duas caixas, quatro envelopes e três soltas: 243!',
  })
  await game.close()
})

test('I01 R2 (conferir): “Está certo” diz o porquê; trocar 10 pontos e escolher 283', async () => {
  const game = await mount(round(1, 1))
  game.noDots()
  await game.tap('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Confira no quadro: junte os pontos.',
  })
  // Os 38 entraram: 13 pontos nas unidades; as cartas só aparecem depois da troca.
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === '283')).toBe(false)
  await game.tap('Trocar 10 pontos por 1 barra')
  expect(game.said.at(-1)).toBe('Dez pontos viraram uma barra.')
  expect(game.pedido()).toBe('Quantas figurinhas há agora?')
  await game.tap('273')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse é o do Dedé. Faltou trocar dez pontos por uma barra.',
  })
  await game.tap('283')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('I01 R3: o cartão (650) e o brinquedo das casas C, D, U', async () => {
  const item = round(1, 2)
  expectCard(item, 2, 0, 'A maior carta vai nas centenas.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Carta 5')
  await toy.tap('Casa das centenas')
  await toy.tap('Carta 6')
  await toy.tap('Casa das dezenas')
  await toy.tap('Carta 0')
  await toy.tap('Casa das unidades')
  expect(toy.said.at(-1)).toBe('560 ainda não é o maior. A maior carta nas centenas.')
  await toy.tap('Carta 6')
  await toy.tap('Casa das centenas')
  await toy.tap('Carta 5')
  await toy.tap('Casa das dezenas')
  expect(toy.said.at(-1)).toBe('Seis caixas e cinco envelopes: 650! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I02 · O trem que entra no túnel ──────────────────────────────────────────────────────

test('I02 R1: engatar até a bandeira e escolher 7; 6 acende o vagão 19', async () => {
  const game = await mount(round(2, 0))
  game.noDots()
  expect(exploradorCardFigure(round(2, 0).config)).toBeNull()
  await game.taps('Engatar um bloco', 4)
  expect(game.said.at(-1)).toBe('18 vagões.')
  await game.taps('Engatar um vagão', 3)
  expect(game.said.at(-1)).toBe('Passou da bandeira: tire o último vagão.')
  await game.tap('Vagão 21: no túnel. Toque para tirar.')
  expect(game.said.at(-1)).toBe('Chegou na bandeira! Agora conte as estrelas.')
  expect(game.state().play).toMatchObject({ cars: 20 })
  await game.tap('6')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Faltou a estrela do vagão 19.',
    marks: ['carta-6', 'vagao-19'],
  })
  await game.mark(['carta-6', 'vagao-19'])
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === 'Vagão 19: estrela')).toBe(
    true,
  )
  await game.tap('7')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Seis blocos dão 18 vagões e 6 estrelas. O 19 é mais uma: 7!',
  })
  await game.close()
})

test('I02 R2 (conferir): quatro jogadas levam o sapo ao 32; 40 é o do Dedé', async () => {
  const certo = await mount(round(2, 1))
  await certo.tap('Está certo')
  expect(certo.evaluate()).toMatchObject({ feedback: 'Isso! Agora mostre: faça as 4 jogadas.' })
  await certo.close()
  const game = await mount(round(2, 1))
  game.noDots()
  await game.tap('Não está')
  expect(game.said.at(-1)).toBe('Vamos conferir. Toque em Uma jogada.')
  await game.tap('Uma jogada')
  expect(game.said.at(-1)).toBe('Pulou até o 10 e escorregou até o 8.')
  await game.wait(700)
  await game.taps('Uma jogada', 3)
  expect(game.said.at(-1)).toBe('Quatro jogadas! Olhe onde o sapo parou.')
  await game.wait(700)
  await game.tap('40')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Faltaram os escorregões: em cada jogada ele volta 2.',
  })
  await game.tap('32')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('I02 R3: o cartão (21) e o brinquedo que abre os vagões do túnel', async () => {
  const item = round(2, 2)
  expectCard(item, 2, 0, 'No 22 o bloco recomeça: é estrela.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.taps('Engatar um bloco', 6)
  expect(toy.said.at(-1)).toBe('24 vagões.')
  await toy.tap('Vagão 10:')
  expect(toy.said.at(-1)).toBe('Esse fica no escuro. Cada bloco termina num quadrado: 3, 6, 9…')
  await toy.tap('Vagão 22:')
  expect(toy.said.at(-1)).toBe('O 22 é estrela.')
  await toy.tap('Vagão 24:')
  expect(toy.said.at(-1)).toBe('O 24 também é quadrado, mas ele não está no cartão.')
  await toy.tap('Vagão 21:')
  expect(toy.said.at(-1)).toBe('O 21 é quadrado! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ revealed: [22, 24, 21] })
  await toy.close()
})

// ── I03 · Olhe de frente, olhe de cima ───────────────────────────────────────────────────

test('I03 R1 (dois jeitos): a coluna errada pisca, repetido não vale, o segundo jeito passa', async () => {
  const game = await mount(round(3, 0))
  game.noDots()
  expect(exploradorCardFigure(round(3, 0).config)).toBeNull()
  await game.taps('Casa da frente da esquerda', 2)
  await game.taps('Casa da frente do meio', 2)
  await game.tap('Conferir')
  expect(game.said.at(-1)).toBe('De frente, a coluna do meio fica com 2. Ela precisa de 3.')
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThanOrEqual(1)
  await game.tap('Casa da frente do meio')
  await game.tap('Casa da frente da direita')
  await game.tap('Conferir')
  expect(game.said.at(-1)).toBe(
    'Achou um jeito! Agora monte de outro jeito, com a mesma vista de frente.',
  )
  expect(game.state().play).toMatchObject({ achados: ['2,3,1,0,0,0'] })
  await game.tap('Conferir')
  expect(game.said.at(-1)).toBe('Esse jeito você já fez.')
  await game.tap('Casa de trás da esquerda')
  await game.tap('Conferir')
  expect(game.state().play).toMatchObject({ achados: ['2,3,1,0,0,0', '2,3,1,1,0,0'] })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Dois jeitos, a mesma vista! A fileira de trás pode se esconder.',
  })
  await game.close()
})

test('I03 R2 (conferir): separar as torres e contar 18; 15 é o da Debinha', async () => {
  const game = await mount(round(3, 1))
  game.noDots()
  await game.tap('Não está')
  expect(game.said.at(-1)).toBe('Vamos conferir. Toque em Separar as torres.')
  await game.tap('Separar as torres')
  expect(game.said.at(-1)).toBe('Cada cubo ganhou um número. Os amarelos estavam escondidos.')
  expect(game.pedido()).toBe('Quantos cubos há ao todo?')
  await game.tap('15')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse é o da Debinha: tem cubos escondidos atrás.',
  })
  await game.tap('18')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('I03 R3: o cartão (3, 3, 2) e o brinquedo “Olhar de frente”', async () => {
  const item = round(3, 2)
  expectCard(item, 2, 1, 'Somou as fileiras. De frente, a mais alta esconde a outra.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Olhar de frente')
  await toy.wait(200)
  expect(toy.said).toContain('Coluna da esquerda: a mais alta tem 3.')
  expect(toy.said.at(-1)).toBe('De frente: 3, 3 e 2! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ olhou: true })
  await toy.close()
})

// ── I04 · Histórias em dois passos ───────────────────────────────────────────────────────

test('I04 R1: as etiquetas nos lugares (a ponta errada diz o porquê) e 8 entre eles', async () => {
  const game = await mount(round(4, 0))
  game.noDots()
  expect(exploradorCardFigure(round(4, 0).config)).toBeNull()
  await game.tap('Criança 2 a partir')
  expect(game.said.at(-1)).toBe('2, da esquerda.')
  await game.tap('Etiqueta da Debinha')
  await game.tap('Criança 4 a partir')
  expect(game.said.at(-1)).toBe('A Debinha é a 4ª da DIREITA: comece pela outra ponta.')
  await game.tap('Etiqueta da Debinha')
  await game.tap('Criança 12 a partir')
  expect(game.said.at(-1)).toBe('Isso! A Debinha é a 4ª da direita.')
  await game.tap('Etiqueta do Dedé')
  await game.tap('Criança 3 a partir')
  expect(game.said.at(-1)).toBe('Achou os dois! Agora conte só quem está entre eles.')
  expect(game.pedido()).toBe('Quantas crianças há entre o Dedé e a Debinha?')
  await game.tap('9')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Contou um dos dois junto. Entre eles não conta nenhum.',
    marks: ['carta-9', 'entre'],
  })
  await game.mark(['carta-9', 'entre'])
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThanOrEqual(8)
  await game.tap('8')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Três de um lado, quatro do outro: sobram 8 no meio.',
  })
  await game.close()
})

test('I04 R2 (2 etapas): a barra do Dedé chega a 47, juntar e escolher 82', async () => {
  const game = await mount(round(4, 1))
  game.noDots()
  await game.taps('Barra de 10', 2)
  await game.tap('Quadradinho de 1')
  expect(game.said.at(-1)).toBe('21')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'O Dedé tem MAIS: a barra dele passa da Debinha.',
    marks: ['teo'],
  })
  await game.tap('Barra do Dedé com 21')
  expect(game.state().play).toMatchObject({ teo: [10, 10] })
  await game.taps('Barra de 10', 2)
  await game.taps('Quadradinho de 1', 7)
  expect(game.said.at(-1)).toBe('O Dedé tem 47! Agora junte as barras.')
  await game.tap('Juntar as barras')
  expect(game.said.at(-1)).toBe('Uma barra só: a Debinha e o Dedé juntos.')
  expect(game.pedido()).toBe('Quantas figurinhas os dois têm juntos?')
  await game.tap('47')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse é só o Dedé. A pergunta é dos dois juntos.',
  })
  await game.tap('82')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Primeiro o Dedé: 47. Depois juntos: 82.',
  })
  await game.close()
})

test('I04 R3: o cartão (7) e o brinquedo das caixas iguais até a marca do 26', async () => {
  const item = round(4, 2)
  expectCard(item, 1, 4, 'Com 8 em cada caixa, daria 29.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Uma bala a menos em cada caixa')
  expect(toy.said.at(-1)).toBe('Cada caixa tem pelo menos 1 bala.')
  await toy.taps('Uma bala a mais em cada caixa', 5)
  expect(toy.said.at(-1)).toBe('6 em cada caixa: 23 balas.')
  await toy.tap('Uma bala a mais em cada caixa')
  expect(toy.said.at(-1)).toBe('Três caixas de 7 e mais 5: 26! Volte ao cartão e escolha.')
  await toy.tap('Uma bala a mais em cada caixa')
  expect(toy.said.at(-1)).toBe('Passou da marca do 26: 29 balas. Tire uma de cada caixa.')
  expect(toy.state().play).toMatchObject({ each: 8 })
  await toy.close()
})
