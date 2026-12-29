import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_V1_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-v1'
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
  const item = EXPLORADOR_V1_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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

const nomeDe = (element: HTMLButtonElement) =>
  element.getAttribute('aria-label') ?? element.textContent?.trim() ?? ''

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

/** O porquê: os cartões trazem o número (1, 2, 3) e o texto; tocar pelo texto. */
const porque = (indice: number, texto: string) => `${indice + 1}${texto}`

// ── V01 · Nenhum número fica de fora ─────────────────────────────────────────────────────

test('V01 R1 (prova): zero na frente e repetido não guardam; Achei todos antes da hora; os 4 e o porquê', async () => {
  const item = round(1, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  const monta = async (c: number, d: number, u: number) => {
    await game.tap(`Carta ${c}`)
    await game.tap('Casa das centenas')
    await game.tap(`Carta ${d}`)
    await game.tap('Casa das dezenas')
    await game.tap(`Carta ${u}`)
    await game.tap('Casa das unidades')
  }
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Ponha uma carta em cada casa: centenas, dezenas e unidades.')
  await monta(0, 5, 6)
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Zero na frente não vale: vira número de dois algarismos.')
  expect(game.state().play).toMatchObject({ achados: [] })
  await monta(5, 0, 6)
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('506 no galho do 5!')
  await monta(5, 0, 6)
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Esse você já tem.')
  expect(game.state().play).toMatchObject({ achados: ['506'] })
  await game.tap('Achei todos')
  const falta = game.evaluate()
  expect(falta).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta: olhe o galho que tem lugar vazio.',
    marks: ['falta'],
  })
  await game.mark(falta.marks ?? [])
  expect(game.container.querySelectorAll('[role="listitem"].fg-agora')).toHaveLength(3)
  await monta(6, 5, 0)
  await game.tap('Guardar')
  await monta(6, 0, 5)
  await game.tap('Guardar')
  await monta(5, 6, 0)
  await game.tap('Guardar')
  expect(game.state().play).toMatchObject({ achados: ['506', '650', '605', '560'] })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Por que não falta nenhum?',
    marks: ['porque'],
  })
  await game.mark(['porque'])
  expect(enabled(game.buttons()).some((b) => nomeDe(b) === 'Guardar')).toBe(false)
  await game.tap(porque(0, 'Porque eu tentei'))
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Tentar muito não garante. A árvore garante: cada galho está cheio.',
    marks: ['porque', 'porque-0'],
  })
  await game.mark(['porque', 'porque-0'])
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThanOrEqual(1)
  await game.tap(porque(1, 'Na frente só 5 ou 6'))
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Dois galhos, dois números em cada: 4. Não falta nenhum!',
  })
  await game.close()
})

test('V01 R2 (contraexemplo): Vale sempre diz o engano; o ponto, as trocas em cascata, 1 090 acende e 1 100 pede o porquê', async () => {
  const item = round(1, 1)
  const certo = await mount(item)
  await certo.tap('Vale sempre')
  expect(certo.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Ponha o ponto e faça as trocas.',
  })
  expect(certo.buttons().some((b) => nomeDe(b) === 'Pôr 1 ponto')).toBe(true)
  await certo.close()
  const game = await mount(item)
  game.noDots()
  expect(game.buttons().some((b) => nomeDe(b) === 'Pôr 1 ponto')).toBe(false)
  await game.tap('Não vale')
  expect(game.said.at(-1)).toBe('Vamos ver no quadro. Ponha o ponto e faça as trocas.')
  await game.tap('Trocar 10 por 1')
  expect(game.said.at(-1)).toBe('Primeiro ponha o ponto.')
  await game.tap('Pôr 1 ponto')
  expect(game.said.at(-1)).toBe('Dez pontos! Não cabem nas unidades.')
  await game.tap('Pôr 1 ponto')
  expect(game.said.at(-1)).toBe('O número ganha só 1.')
  await game.tap('Trocar 10 por 1')
  expect(game.said.at(-1)).toBe('Dez pontos viraram uma barra. Agora são dez barras!')
  expect(game.buttons().some((b) => nomeDe(b) === '1 100')).toBe(false)
  await game.tap('Trocar 10 por 1')
  expect(game.said.at(-1)).toBe('Dez barras viraram um quadrado.')
  expect(game.pedido()).toBe('Que número ficou?')
  await game.tap('1 090')
  const erro = game.evaluate()
  expect(erro).toMatchObject({
    result: 'not_yet',
    feedback: 'Faltou trocar as dez barras por um quadrado.',
    marks: ['carta-1090', 'coluna-1', 'coluna-2'],
  })
  await game.mark(erro.marks ?? [])
  expect(game.container.querySelectorAll('.fg-agora')).toHaveLength(2)
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  await game.tap('1 100')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Quando muda mais de um algarismo?',
    marks: ['porque'],
  })
  await game.mark(['porque'])
  await game.tap(porque(0, 'Sempre que soma 1'))
  expect(game.evaluate()).toMatchObject({ feedback: 'De 1 100 para 1 101 só muda a unidade.' })
  await game.mark(['porque', 'porque-0'])
  await game.tap(porque(2, 'Quando a casa chega a 10'))
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback:
      'Dez pontos viraram uma barra, dez barras um quadrado: 1 100. Mudaram três algarismos!',
  })
  await game.close()
})

test('V01 R3: o cartão (4) e a árvore que brota', async () => {
  const item = round(1, 2)
  expectCard(item, 1, 0, 'Seis seria sem o zero. O zero não pode ir na frente.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Carta 0')
  expect(toy.said.at(-1)).toBe('Zero na frente não vale.')
  expect(toy.state().play).toMatchObject({ frente: [] })
  await toy.tap('Carta 3 na frente')
  expect(toy.said.at(-1)).toBe('Com 3 na frente: 304 e 340. Dois números.')
  await toy.tap('Carta 3 na frente')
  expect(toy.said.at(-1)).toBe('Com 3 na frente: 304 e 340.')
  await toy.tap('Carta 4 na frente')
  expect(toy.said.at(-1)).toBe('Quatro números! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ frente: [3, 4] })
  expect(toy.container.querySelectorAll('[role="listitem"]')).toHaveLength(6)
  await toy.close()
})

// ── V02 · O colar que eu invento ─────────────────────────────────────────────────────────

test('V02 R1 (inventar): três iguais não valem; a 20ª, Conferir montando e o porquê', async () => {
  const item = round(2, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.taps('Conta vermelha redonda', 3)
  expect(game.said.at(-1)).toBe('Assim não dá para ver o padrão. Use pelo menos duas cores.')
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(3)
  expect(game.buttons().some((b) => nomeDe(b).startsWith('A 1ª do bloco'))).toBe(false)
  await game.tap('Lugar 3 do bloco')
  await game.tap('Conta azul quadrada')
  expect(game.said.at(-1)).toBe('Seu colar está pronto! As contas de 10 a 20 estão no saquinho.')
  expect(game.pedido()).toBe('Qual é a 20ª conta do seu colar?')
  await game.tap('Conta amarela')
  expect(game.said.at(-1)).toBe('O bloco já tem 3 contas. Toque numa conta do bloco para tirar.')
  await game.tap('A 3ª do bloco')
  const erro = game.evaluate()
  expect(erro).toMatchObject({
    result: 'not_yet',
    feedback: 'Conte de 3 em 3: 3, 6, 9… até perto de 20.',
    marks: ['carta-2', 'fins'],
  })
  await game.mark(erro.marks ?? [])
  expect(game.container.querySelectorAll('[role="listitem"].fg-agora')).toHaveLength(6)
  // Com vermelha, vermelha, azul a 1ª é igual à 2ª: vale.
  await game.tap('A 1ª do bloco')
  expect(game.evaluate()).toMatchObject({
    feedback: 'Será? Toque em Conferir montando e veja o colar inteiro.',
    marks: ['montar'],
  })
  await game.tap('Conta verde')
  expect(game.said.at(-1)).toBe('Seu colar está pronto. Confira montando.')
  await game.tap('Conferir montando')
  expect(game.said.at(-1)).toBe('Montando de bloco em bloco: 12, 15, 18… 20!')
  await game.wait(150)
  expect(game.state().play).toMatchObject({ montou: true, answer: 0 })
  expect(game.evaluate()).toMatchObject({
    feedback: 'Como saber sem montar até 20?',
    marks: ['porque'],
  })
  await game.mark(['porque'])
  await game.tap(porque(0, 'A 20ª é sempre'))
  expect(game.evaluate()).toMatchObject({
    feedback: 'Com bloco de 4 ela seria a última. Depende do bloco.',
  })
  await game.tap(porque(1, 'Blocos de 3 até 18'))
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Seis blocos dão 18. A 20ª é a segunda do bloco. Vale para qualquer colar de 3!',
  })
  await game.close()
})

test('V02 R2 (vale sempre): marcar os quadrados, o Pronto diz o porquê, e a posição 60', async () => {
  const game = await mount(round(2, 1))
  game.noDots()
  await game.tap('Casa 21')
  await game.tap('Casa 22')
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe('A 22 é estrela: o bloco recomeçou.')
  expect(game.state().play).toMatchObject({ marcadas: [21], abertas: [22] })
  expect(game.buttons().some((b) => nomeDe(b) === 'Casa 22: estrela')).toBe(true)
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe('Falta uma: 21 mais 3.')
  await game.taps('Casa 24', 2)
  expect(game.state().play).toMatchObject({ marcadas: [21] })
  await game.tap('Casa 24')
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe('Isso: 21 e 24! De 3 em 3 o quadrado volta.')
  expect(game.pedido()).toBe('E a casa 60? Qual figura fica nela?')
  await game.tap('estrela')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: '60 é 20 blocos inteiros: termina no último do bloco.',
  })
  await game.tap('quadrado')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'De 3 em 3 o bloco volta ao mesmo lugar: 21, 24, 27… 60 também!',
  })
  await game.close()
})

test('V02 R3: o cartão (25) e as casas que revelam', async () => {
  const item = round(2, 2)
  expectCard(item, 2, 0, 'O 23 vem logo depois: é círculo.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Casa 22')
  expect(toy.said.at(-1)).toBe('A 22 é estrela, o cartão já mostra.')
  await toy.tap('Casa 24')
  expect(toy.said.at(-1)).toBe('A 24 é quadrado.')
  await toy.tap('Casa 25')
  expect(toy.said.at(-1)).toBe('O 25 é estrela! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ abertas: [24, 25] })
  await toy.close()
})

// ── V03 · Menos cubos, mesma vista ───────────────────────────────────────────────────────

test('V03 R1 (contraexemplo): a planta trava até a placa; a vista errada pisca; 4 em cantos opostos e o porquê', async () => {
  const item = round(3, 0)
  const certo = await mount(item)
  await certo.tap('Casa de trás da esquerda')
  expect(certo.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  expect(certo.state().play).toMatchObject({ heights: [0, 0, 0, 0] })
  await certo.tap('Está certo')
  expect(certo.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Tente montar com menos de 8.',
  })
  await certo.close()
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Não está')
  expect(game.said.at(-1)).toBe('Então monte na planta com menos de 8 cubos. Toque nas casas.')
  await game.tap('Casa da frente da esquerda')
  const erro = game.evaluate()
  expect(erro).toMatchObject({
    feedback: 'De frente, a coluna da esquerda mostra só 1. Precisa de 2.',
    marks: ['frente-0'],
  })
  await game.mark(erro.marks ?? [])
  expect(game.container.querySelectorAll('.fg-agora').length).toBeGreaterThanOrEqual(1)
  await game.taps('Casa da frente da esquerda', 2)
  await game.taps('Casa de trás da esquerda', 2)
  await game.taps('Casa da frente da direita', 2)
  expect(game.state().play).toMatchObject({ heights: [2, 0, 0, 2] })
  expect(game.evaluate()).toMatchObject({
    feedback: 'Por que 4 cubos bastam?',
    marks: ['porque'],
  })
  await game.mark(['porque'])
  await game.tap(porque(0, 'Porque 8 dividido'))
  expect(game.evaluate()).toMatchObject({ feedback: 'Não é conta: é o que a vista esconde.' })
  await game.tap(porque(2, 'De frente e de lado'))
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Duas torres em cantos opostos: de frente e de lado parecem 2 e 2. Bastam 4!',
  })
  await game.close()
})

test('V03 R2 (inventar): a coluna que falta, os escondidos piscam e 6 com o porquê', async () => {
  const game = await mount(round(3, 1))
  game.noDots()
  await game.tap('Casa da frente da esquerda')
  await game.taps('Casa da frente do meio', 2)
  await game.taps('Casa da frente da direita', 2)
  expect(game.evaluate()).toMatchObject({
    feedback: 'De frente, a coluna do meio fica com 2. Precisa de 3.',
    marks: ['frente-1'],
  })
  await game.tap('Casa da frente do meio')
  await game.taps('Casa de trás do meio', 2)
  const escondidos = game.evaluate()
  expect(escondidos).toMatchObject({
    feedback: 'Vista certa! Mas sobram cubos escondidos atrás. Tire os que não aparecem.',
    marks: ['casa-1'],
  })
  await game.mark(escondidos.marks ?? [])
  expect(game.container.querySelectorAll('button.fg-agora')).toHaveLength(1)
  await game.taps('Casa de trás do meio', 2)
  expect(game.state().play).toMatchObject({ heights: [0, 0, 0, 1, 3, 2] })
  expect(game.evaluate()).toMatchObject({ feedback: 'Por que não dá com menos de 6?' })
  await game.mark(['porque'])
  await game.tap(porque(2, 'Porque 6 é par'))
  expect(game.evaluate()).toMatchObject({
    feedback: 'Não tem a ver com par. Conte as torres que aparecem.',
  })
  await game.tap(porque(1, 'Cada coluna precisa'))
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('V03 R3: o cartão (a caixa de 8) e as camadas da caixa', async () => {
  const item = round(3, 2)
  expectCard(item, 2, 0, 'Cabem 4: as peças têm 8 cubinhos.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Camada de baixo')
  expect(toy.said.at(-1)).toBe('Toque numa peça primeiro.')
  await toy.tap('a barrinha azul de 2')
  expect(toy.said.at(-1)).toBe('A barrinha azul de 2. Agora toque numa camada.')
  await toy.tap('Camada de baixo')
  await toy.tap('o cubinho')
  await toy.tap('Camada de baixo')
  expect(toy.said.at(-1)).toBe('3 cubinhos.')
  await toy.tap('a peça em L de 3')
  await toy.tap('Camada de baixo')
  expect(toy.said.at(-1)).toBe('Não cabe: essa camada tem só 1 lugar.')
  // A peça continua na mão: tocar na outra camada.
  await toy.tap('Camada de cima')
  expect(toy.said.at(-1)).toBe(
    'Assim não cabe tudo. Toque numa peça da caixa para tirar e tente outro jeito.',
  )
  await toy.tap('o cubinho')
  expect(toy.said.at(-1)).toBe('A peça saiu da caixa.')
  await toy.tap('a barrinha verde de 2')
  await toy.tap('Camada de baixo')
  await toy.tap('o cubinho')
  await toy.tap('Camada de cima')
  expect(toy.said.at(-1)).toBe('Encheu a caixa! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ caixa: [1, 1, 2, 2, 0, 3, 0, 0] })
  await toy.close()
})

// ── V04 · Contado duas vezes ─────────────────────────────────────────────────────────────

test('V04 R1 (contraexemplo): Vale sempre diz o engano; a fila pela direita, as cartas com 11 e o porquê', async () => {
  const item = round(4, 0)
  const certo = await mount(item)
  expect(certo.buttons().some((b) => nomeDe(b).startsWith('Entra uma criança'))).toBe(false)
  await certo.tap('Está certo')
  expect(certo.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso! Agora mostre: monte a fila e conte.',
  })
  await certo.close()
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Não está')
  expect(game.said.at(-1)).toBe(
    'Vamos montar a fila. Use mais e menos até a Debinha ser a 7ª da direita.',
  )
  expect(
    game.container.querySelector('[aria-label="Debinha: 5ª da esquerda e 5ª da direita"]'),
  ).not.toBeNull()
  await game.tap('Entra uma criança pela direita')
  expect(game.said.at(-1)).toBe('A Debinha é a 6ª da direita.')
  expect(game.buttons().some((b) => nomeDe(b) === '11')).toBe(false)
  await game.tap('Entra uma criança pela direita')
  expect(game.said.at(-1)).toBe('Agora a Debinha é a 7ª da direita! Quantas crianças há na fila?')
  await game.tap('Entra uma criança pela direita')
  expect(game.said.at(-1)).toBe('Passou: a Debinha ficou 8ª da direita. Tire uma criança.')
  expect(game.buttons().some((b) => nomeDe(b) === '11')).toBe(false)
  await game.tap('Sai uma criança pela direita')
  expect(game.state().play).toMatchObject({ n: 11 })
  await game.tap('12')
  const erro = game.evaluate()
  expect(erro).toMatchObject({
    result: 'not_yet',
    feedback: 'Somou 5 e 7 e contou a Debinha duas vezes.',
    marks: ['carta-12', 'marcada'],
  })
  await game.mark(erro.marks ?? [])
  expect(game.container.querySelectorAll('.fg-agora')).toHaveLength(1)
  await game.tap('11')
  expect(game.evaluate()).toMatchObject({ feedback: 'Por que não é 5 + 7?', marks: ['porque'] })
  await game.mark(['porque'])
  expect(game.buttons().some((b) => nomeDe(b).startsWith('Entra uma criança'))).toBe(false)
  await game.tap(porque(0, 'Porque a fila é comprida'))
  expect(game.evaluate()).toMatchObject({
    feedback: 'Numa fila curta também acontece: conte a Debinha.',
  })
  await game.tap(porque(2, 'A Debinha foi contada'))
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Ela está nas duas contagens: 5 + 7 − 1 = 11.',
  })
  await game.close()
})

test('V04 R2 (inventar): o problema que dá 11, o que sai demais, o repetido e dois jeitos que dão 8', async () => {
  const game = await mount(round(4, 1))
  game.noDots()
  expect(game.container.textContent).toContain('Na mesa há 6 pratos. Chega 1. Quantos ficam?')
  await game.taps('Começo: um a mais', 4)
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe('Seu problema dá 11, não 8. Mude um número.')
  expect(game.container.textContent).toContain('Ficam 11, não 8.')
  await game.tap('saem')
  await game.tap('Quantos: um a mais')
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe(
    'Na mesa há 10 pratos. Saem 2. Ficam 8 pratos. Seu problema funciona! Agora invente outro jeito, diferente.',
  )
  expect(game.state().play).toMatchObject({ achados: ['pratos:10-2'] })
  await game.tap('pessoas')
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe('Esse você já inventou. Mude os números.')
  await game.taps('Começo: um a menos', 9)
  await game.tap('Pronto')
  expect(game.said.at(-1)).toBe('Não dá para sair mais do que tem.')
  await game.tap('chegam')
  await game.taps('Começo: um a mais', 4)
  await game.tap('Quantos: um a mais')
  await game.tap('Pronto')
  expect(game.state().play).toMatchObject({ achados: ['pratos:10-2', 'pessoas:5+3'] })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback:
      'No carro há 5 pessoas. Chegam 3. Ficam 8 pessoas. Dois problemas, a mesma resposta: 8.',
  })
  await game.close()
})

test('V04 R3: o cartão (9) e a fila do Dedé', async () => {
  const item = round(4, 2)
  expectCard(item, 1, 0, 'Somou 6 + 4: o Dedé entrou duas vezes.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(
    toy.container.querySelector('[aria-label="Dedé: 6º da esquerda e 2º da direita"]'),
  ).not.toBeNull()
  await toy.tap('Sai uma criança pela direita')
  expect(toy.said.at(-1)).toBe('O Dedé é o 1º da direita.')
  await toy.tap('Sai uma criança pela direita')
  expect(toy.said.at(-1)).toBe('O Dedé fica na fila: não dá para tirar mais.')
  await toy.taps('Entra uma criança pela direita', 2)
  expect(toy.said.at(-1)).toBe('O Dedé é o 3º da direita.')
  await toy.tap('Entra uma criança pela direita')
  expect(toy.said.at(-1)).toBe('Nove crianças! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ n: 9 })
  await toy.close()
})
