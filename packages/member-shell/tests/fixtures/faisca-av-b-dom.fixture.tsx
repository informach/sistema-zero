import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { avCardFigureB } from '../../src/components/activity-library/games/av-jogos-b'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import {
  FAISCA_PACE,
  type FaiscaGameMode,
} from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

// O voo do Zappy anda depressa no teste.
FAISCA_PACE.stop = 8
FAISCA_PACE.count = 4

function round(number: number, index: number): FaiscaCatalogRound {
  const item = FAISCA_AVANCADO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

type Tap = (label: string, nth?: number) => Promise<void>

/** Monta o jogo num DOM isolado (o estado inteiro: jogada, placa, achados) e joga com toques. */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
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
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const tap: Tap = async (label, nth = 0) => {
    // Pelo aria-label; sem ele (a placa do kit, o Achei todos), pelo texto do botão.
    const found = buttons().filter((element) =>
      (element.getAttribute('aria-label') ?? element.textContent ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  // Em fatias: cada passo do voo é um efeito novo, que o act só roda quando fecha.
  const wait = async (ms = 200) => {
    for (let t = 0; t < ms; t += 10)
      await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
  }
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return { container, buttons, tap, wait, said, state: () => state, evaluate, close }
}

/** Nenhum botão que mexe na figura parada do cartão. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(still.container.innerHTML.length).toBeGreaterThan(0)
  expect(
    still.buttons().filter((button) => !button.disabled && !button.closest('fieldset:disabled')),
  ).toHaveLength(0)
  await still.close()
}

/** O cartão: a figura própria do grupo B e a letra certa. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number) {
  expect(avCardFigureB(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet' },
  )
}

/** Põe uma moldura (tocar nela e depois na casa do canto de cima, à esquerda). */
async function moldura(tap: Tap, w: number, h: number, casa: number) {
  await tap(`Moldura de ${w} por ${h}.`)
  await tap(`Casa ${casa}`)
}

/** Um dominó: as duas casas vizinhas (coluna, linha a partir de 1). */
async function domino(tap: Tap, a: readonly [number, number], b: readonly [number, number]) {
  await tap(`Casa ${a[0]}, ${a[1]}`)
  await tap(`Casa ${b[0]}, ${b[1]}`)
}

const PASSO = { R: 'Para a direita', U: 'Para cima', L: 'Para a esquerda', D: 'Para baixo' }

/** Monta as setas no teclado e aperta Voar (o voo termina antes de seguir). */
async function caminho(game: Awaited<ReturnType<typeof mount>>, setas: string) {
  for (const seta of setas) await game.tap(PASSO[seta as keyof typeof PASSO])
  await game.tap('Voar')
  await game.wait()
}

// ── 05 · Quantos quadrados você vê? ──────────────────────────────────────────────────────

test('05 R1: os cinco quadrados; o repetido treme e o Achei todos cedo ganha dica', async () => {
  const game = await mount(round(5, 0))
  await game.tap('Casa 1')
  expect(game.said.at(-1)).toBe('Arraste uma moldura até a figura. Ou toque nela e depois aqui.')
  for (const casa of [1, 2, 3, 4]) await moldura(game.tap, 1, 1, casa)
  expect(game.state().play).toMatchObject({ found: { length: 4 } })
  // O mesmo quadrado de novo: não guarda, treme.
  await moldura(game.tap, 1, 1, 2)
  expect(game.said.at(-1)).toBe('Esse já tem!')
  expect(game.state().play).toMatchObject({ found: { length: 4 } })
  expect(game.container.querySelector('.fg-wrong')).not.toBeNull()
  // Achei todos sem o grande: a primeira dica é geral, a segunda aponta a moldura.
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta quadrado! Olhe a figura inteira.',
  })
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', marks: ['moldura-2-2'] })
  // A moldura grande vai para o canto, mesmo tocando na outra casa.
  await moldura(game.tap, 2, 2, 4)
  expect(game.state().play).toMatchObject({ found: { length: 5 } })
  expect(game.state().play).toMatchObject({ found: [{}, {}, {}, {}, { x: 0, y: 0, w: 2, h: 2 }] })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('05 R2: as seis fileiras de uma, duas e três casas', async () => {
  const game = await mount(round(5, 1))
  for (const casa of [1, 2, 3]) await moldura(game.tap, 1, 1, casa)
  await game.tap('Achei todas')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta fileira! Primeiro todas de um. Depois de dois.',
  })
  await moldura(game.tap, 2, 1, 1)
  await moldura(game.tap, 2, 1, 2)
  await moldura(game.tap, 3, 1, 1)
  expect(game.state().play).toMatchObject({ found: { length: 6 } })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('05 R3: o cartão dos oito quadrados; o brinquedo guarda e responde ali mesmo', async () => {
  const item = round(5, 2)
  expectCard(item, 2, 0)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  for (const casa of [1, 2, 3, 4, 5, 6]) await moldura(toy.tap, 1, 1, casa)
  await toy.tap('Achei todos')
  expect(toy.said.at(-1)).toBe('Ainda falta quadrado! Procure os grandes.')
  await toy.tap('Achei todos')
  expect(toy.said.at(-1)).toBe('Faltam dois. Experimente a moldura grande!')
  await moldura(toy.tap, 2, 2, 1)
  await moldura(toy.tap, 2, 2, 2)
  expect(toy.said.at(-1)).toBe('Achou todos! Conte os achados e escolha no cartão.')
  await toy.close()
})

// ── 06 · O programa com defeito ──────────────────────────────────────────────────────────

test('06 R1: a placa, o voo que bate e a troca de uma seta só', async () => {
  const game = await mount(round(6, 0))
  await game.tap('Seta 3')
  expect(game.said.at(-1)).toBe('Primeiro me diga: está certo ou não está?')
  await game.tap('Não está')
  expect(game.state().verdict).toBe('errado')
  // Voar sem trocar: bate na pedra e o Zappy pede para trocar uma seta.
  await game.tap('Voar')
  await game.wait()
  expect(game.said.at(-1)).toBe(
    'Bateu na pedra! O programa tem defeito. Troque SÓ UMA seta: toque nela para girar.',
  )
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'O programa tem defeito. Toque numa seta para trocar.',
  })
  // Trocar duas setas e chegar: só uma estava errada.
  for (let i = 0; i < 3; i++) await game.tap('Seta 3')
  await game.tap('Seta 4')
  for (let i = 0; i < 3; i++) await game.tap('Seta 5')
  expect(game.state().play).toMatchObject({ commands: ['right', 'right', 'right', 'up', 'right'] })
  const duas = game.evaluate()
  expect(duas.result).toBe('not_yet')
  expect(duas.feedback).toContain('Só uma estava errada!')
  // Desfazer volta ao programa do Zappy; agora troca só a terceira.
  await game.tap('Desfazer')
  expect(game.said.at(-1)).toBe('Voltou ao jeito que eu fiz.')
  for (let i = 0; i < 3; i++) await game.tap('Seta 3')
  expect(game.state().play).toMatchObject({ commands: ['right', 'right', 'right', 'right', 'up'] })
  await game.tap('Voar')
  await game.wait()
  const result = game.evaluate()
  expect(result).toMatchObject({ result: 'passed' })
  expect(result.summary).toContain('Disse que o Zappy errou.')
  await game.close()
})

test('06 R2: os três caminhos de três setas; o repetido treme e o curto ganha dica', async () => {
  const game = await mount(round(6, 1))
  await caminho(game, 'RU')
  expect(game.said.at(-1)).toBe('Faltam setas. Use três.')
  await game.tap('Para a direita')
  await game.tap('Para a direita')
  expect(game.said.at(-1)).toBe('Use só três setas.')
  await game.tap('Apagar a última seta')
  await game.tap('Apagar a última seta')
  await game.tap('Apagar a última seta')
  expect(game.state().play).toMatchObject({ commands: [] })
  await caminho(game, 'RRU')
  expect(game.state().found).toHaveLength(1)
  expect(game.state().play).toMatchObject({ commands: [] })
  await caminho(game, 'RUR')
  expect(game.state().found).toHaveLength(2)
  // O mesmo caminho de novo: não guarda e o achado treme.
  await caminho(game, 'RRU')
  expect(game.said.at(-1)).toBe('Esse já tem! Faça outro caminho.')
  expect(game.state().found).toHaveLength(2)
  expect(game.container.querySelector('.fg-wrong')).not.toBeNull()
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({ result: 'not_yet' })
  await caminho(game, 'URR')
  expect(game.state().found).toHaveLength(3)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('06 R3: o cartão dos seis caminhos; o brinquedo guarda caminhos de quatro setas', async () => {
  const item = round(6, 2)
  expectCard(item, 3, 2)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await caminho(toy, 'RRUU')
  expect(toy.state().found).toHaveLength(1)
  await caminho(toy, 'URUR')
  expect(toy.state().found).toHaveLength(2)
  await toy.tap('Achei todos')
  expect(toy.said.at(-1)).toBe('Ainda falta um jeito! Mude o lugar da seta para cima.')
  await toy.tap('Achei todos')
  expect(toy.said.at(-1)).toContain('Faltam quatro caminhos.')
  await toy.close()
})

// ── 07 · Dá ou não dá? ───────────────────────────────────────────────────────────────────

test('07 R1: dois jeitos de cobrir; o repetido treme e a casa solta pisca', async () => {
  const game = await mount(round(7, 0))
  await domino(game.tap, [1, 1], [3, 2])
  expect(game.said.at(-1)).toBe('O dominó cobre duas casas vizinhas, uma do lado da outra.')
  await game.tap('Casa 3, 2') // desmarca
  await domino(game.tap, [1, 1], [2, 1])
  await game.tap('Conferir')
  expect(game.said.at(-1)).toBe('Ainda tem casa sem dominó. Olhe as que piscam.')
  // Deitados: o primeiro jeito.
  await domino(game.tap, [1, 2], [2, 2])
  await domino(game.tap, [3, 2], [4, 2])
  await domino(game.tap, [3, 3], [4, 3])
  expect(game.state().found).toHaveLength(1)
  expect(game.said.at(-1)).toBe('Cobriu! Guardei. Agora cubra de OUTRO jeito.')
  expect(game.state().play).toMatchObject({ pieces: [] })
  // O mesmo jeito de novo: não guarda.
  await domino(game.tap, [1, 1], [2, 1])
  await domino(game.tap, [1, 2], [2, 2])
  await domino(game.tap, [3, 2], [4, 2])
  await domino(game.tap, [3, 3], [4, 3])
  expect(game.said.at(-1)).toBe('Esse jeito já tem! Cubra de outro jeito.')
  expect(game.state().found).toHaveLength(1)
  expect(game.container.querySelector('.fg-wrong')).not.toBeNull()
  expect(game.evaluate()).toMatchObject({ result: 'not_yet' })
  for (let i = 0; i < 4; i++) await game.tap('Dominó 1.')
  expect(game.state().play).toMatchObject({ pieces: [] })
  // Em pé: o segundo jeito.
  await domino(game.tap, [1, 1], [1, 2])
  await domino(game.tap, [2, 1], [2, 2])
  await domino(game.tap, [3, 2], [3, 3])
  await domino(game.tap, [4, 2], [4, 3])
  expect(game.state().found).toHaveLength(2)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('07 R2: a placa do Zappy; Não dá! só quando sobra uma casa', async () => {
  const game = await mount(round(7, 1))
  await game.tap('Casa 1, 1')
  expect(game.said.at(-1)).toBe('Primeiro me diga: está certo ou não está?')
  await game.tap('Não está')
  expect(game.state().verdict).toBe('errado')
  await domino(game.tap, [1, 1], [2, 1])
  await game.tap('Não dá!')
  expect(game.said.at(-1)).toBe('Ainda cabe dominó. Cubra mais!')
  expect(game.state().play).toMatchObject({ none: false })
  await domino(game.tap, [1, 2], [2, 2])
  await domino(game.tap, [3, 1], [3, 2])
  await domino(game.tap, [1, 3], [2, 3])
  await game.tap('Conferir')
  expect(game.said.at(-1)).toBe(
    'Sobrou uma casa! Dominó cobre de dois em dois. Com nove casas, sempre sobra uma. Então: dá?',
  )
  await game.tap('Não dá!')
  expect(game.state().play).toMatchObject({ none: true })
  const result = game.evaluate()
  expect(result).toMatchObject({ result: 'passed' })
  expect(result.summary).toContain('Disse que o Zappy errou.')
  await game.close()
})

test('07 R3: o cartão das cinco figuras; no brinquedo a cruz não dá', async () => {
  const item = round(7, 2)
  expectCard(item, 3, 0)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  // Começa no quadrado de quatro: dá.
  await domino(toy.tap, [1, 1], [2, 1])
  await toy.tap('Não dá!')
  expect(toy.said.at(-1)).toBe('Essa dá sim! Tente outro lugar para os dominós.')
  await domino(toy.tap, [1, 2], [2, 2])
  expect(toy.said.at(-1)).toBe('Essa dá! Coberta. Experimente outra figura.')
  await toy.tap('Figura D')
  expect(toy.state().play).toMatchObject({ figure: 3, pieces: [] })
  await domino(toy.tap, [1, 2], [2, 2])
  await toy.tap('Não dá!')
  expect(toy.said.at(-1)).toBe('Essa não dá! Agora escolha no cartão.')
  await toy.close()
})

// ── 08 · A régua quebrada ────────────────────────────────────────────────────────────────

test('08 R1: contar os pulinhos da fita e tocar na carta', async () => {
  const game = await mount(round(8, 0))
  await game.tap('Pulinho do 8 ao 9')
  expect(game.said.at(-1)).toBe('Esse pulinho fica fora da fita.')
  await game.tap('Pulinho do 3 ao 4')
  expect(game.said.at(-1)).toBe('1')
  await game.tap('Pulinho do 3 ao 4')
  expect(game.said.at(-1)).toBe('Esse pulinho já contou!')
  for (const de of [4, 5, 6]) await game.tap(`Pulinho do ${de} ao ${de + 1}`)
  await game.wait(800)
  expect(game.said.at(-1)).toBe('Contou quatro pulinhos! Agora toque na carta.')
  await game.tap('7')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Sete é onde a fita acaba. Conte os pulinhos!',
    marks: ['carta-7'],
  })
  await game.tap('4')
  expect(game.state().play).toMatchObject({ answer: 4 })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('08 R2: a placa, a volta das duas figuras e a de volta maior', async () => {
  const game = await mount(round(8, 1))
  await game.tap('Lado 1 da borda do quadrado')
  expect(game.said.at(-1)).toBe('Primeiro me diga: está certo ou não está?')
  await game.tap('Não está')
  expect(game.state().verdict).toBe('errado')
  // Escolher antes de contar: os lados piscam e nada é decidido.
  await game.tap('Escolher a fila')
  expect(game.said.at(-1)).toBe('Conte a volta toda primeiro. Toque nos lados que piscam.')
  expect(game.state().play).toMatchObject({ pick: null })
  for (let i = 1; i <= 8; i++) await game.tap(`Lado ${i} da borda do quadrado`)
  expect(game.said.at(-1)).toBe('A volta do quadrado tem 8 pedacinhos! Agora a fila.')
  await game.tap('Lado 1 da borda do quadrado')
  expect(game.said.at(-1)).toBe('Esse lado já contou!')
  for (let i = 1; i <= 10; i++) await game.tap(`Lado ${i} da borda da fila`)
  expect(game.said.at(-1)).toBe('A volta da fila: 10! Oito e dez. Toque na figura de volta maior.')
  await game.tap('Escolher o quadrado')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'O quadrado tem 8 pedacinhos. A fila tem 10. Qual volta é maior?',
    marks: ['figura-0'],
  })
  await game.tap('Escolher a fila')
  const result = game.evaluate()
  expect(result).toMatchObject({ result: 'passed' })
  expect(result.summary).toContain('Disse que o Zappy errou.')
  await game.close()
})

test('08 R3: o cartão do lápis; o brinquedo conta os pulinhos sem cartas', async () => {
  const item = round(8, 2)
  expectCard(item, 1, 3)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  expect(toy.buttons().some((button) => button.getAttribute('aria-label') === '5')).toBe(false)
  for (const de of [4, 5, 6, 7, 8]) await toy.tap(`Pulinho do ${de} ao ${de + 1}`)
  await toy.wait(800)
  expect(toy.said.at(-1)).toBe('Você contou os pulinhos! Agora escolha no cartão.')
  await toy.tap('Pulinho do 9 ao 10')
  expect(toy.said.at(-1)).toBe('Esse pulinho fica fora do lápis.')
  await toy.close()
})
