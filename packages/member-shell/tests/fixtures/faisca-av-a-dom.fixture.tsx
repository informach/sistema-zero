import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { avCardFigureA } from '../../src/components/activity-library/games/av-jogos-a'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import {
  FAISCA_PACE,
  type FaiscaGameMode,
} from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

// A viagem do elevador anda depressa no teste.
FAISCA_PACE.stop = 8
FAISCA_PACE.count = 4

function round(number: number, index: number): FaiscaCatalogRound {
  const item = FAISCA_AVANCADO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

type Tap = (label: string, nth?: number) => Promise<void>

/** Monta o jogo num DOM isolado (o estado inteiro: jogada, placa, jeitos) e joga com toques. */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  // As marcas da conferência: como na tela de atividade, somem quando a criança mexe.
  let marks: ReadonlySet<string> = new Set()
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
        marks={marks}
        mode={mode}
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
  const tap: Tap = async (label, nth = 0) => {
    // Pelo aria-label; sem ele (a placa do kit), pelo texto do botão.
    const found = buttons().filter((element) =>
      (element.getAttribute('aria-label') ?? element.textContent ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const wait = (ms = 120) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)))
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  return { container, buttons, tap, wait, said, state: () => state, evaluate, mark, close }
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

/** O cartão: a figura própria do grupo A e a letra certa. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number) {
  expect(avCardFigureA(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet' },
  )
}

// ── 01 · Ninguém fica de fora ────────────────────────────────────────────────────────────

test('01 R1: sete crianças em quatro carrinhos; com cinco, o Zappy pede menos', async () => {
  const game = await mount(round(1, 0))
  const seats = [0, 0, 1, 1, 2, 2, 3]
  for (const [kid, car] of seats.entries()) {
    await game.tap(`Criança ${kid + 1},`)
    await game.tap(`Carrinho ${car + 1}:`)
  }
  expect(game.state().play).toMatchObject({ nestOf: seats })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  // Carrinho cheio: não entra a terceira.
  await game.tap('Criança 1,') // desce do carrinho
  await game.tap('Criança 1,')
  await game.tap('Carrinho 2:')
  expect(game.said.at(-1)).toBe('Esse carrinho está cheio! Use outro.')
  await game.close()

  const wrong = await mount(round(1, 0))
  for (const [kid, car] of [0, 0, 1, 1, 2, 3, 4].entries()) {
    await wrong.tap(`Criança ${kid + 1},`)
    await wrong.tap(`Carrinho ${car + 1}:`)
  }
  expect(wrong.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Todos sentados! Mas dá com menos carrinhos. Junte quem ficou com lugar vazio.',
  })
  expect(wrong.evaluate().marks).toEqual(['ninho-2', 'ninho-3', 'ninho-4'])
  await wrong.close()

  const out = await mount(round(1, 0))
  await out.tap('Criança 1,')
  await out.tap('Carrinho 1:')
  expect(out.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda tem criança de fora!',
  })
  await out.close()
})

test('01 R2: a placa do Zappy e os pares; sobra uma embaixo', async () => {
  const game = await mount(round(1, 1))
  const placa = game.container.querySelector('.fg-placa')
  expect(placa?.querySelectorAll('button')).toHaveLength(2)
  expect(placa?.textContent).not.toContain('O Zappy diz')
  expect(placa?.textContent).not.toContain('A fila de cima')
  await game.tap('Criança 1 de cima')
  expect(game.said.at(-1)).toBe('Primeiro me diga: está certo ou não está?')
  await game.tap('Não está')
  expect(game.state().verdict).toBe('errado')
  // Duas de cima não fazem par.
  await game.tap('Criança 1 de cima')
  await game.tap('Criança 2 de cima')
  expect(game.said.at(-1)).toBe('Um par é uma criança de CIMA com uma de BAIXO.')
  await game.tap('Criança 2 de cima') // desmarca
  for (let i = 0; i < 4; i++) {
    await game.tap(`Criança ${i + 1} de cima`)
    await game.tap(`Criança ${i + 1} de baixo`)
  }
  const missing = game.evaluate()
  expect(missing).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda tem criança de cima sem par. Continue ligando!',
    marks: ['crianca-cima-4'],
  })
  // Tocar numa criança com par desfaz o par.
  await game.tap('Criança 1 de cima, com par')
  expect(game.state().play).toMatchObject({
    pairs: [
      [1, 1],
      [2, 2],
      [3, 3],
    ],
  })
  await game.tap('Criança 1 de baixo')
  await game.tap('Criança 1 de cima')
  await game.tap('Criança 5 de cima')
  await game.tap('Criança 6 de baixo')
  const result = game.evaluate()
  expect(result).toMatchObject({ result: 'passed' })
  expect(result.summary).toContain('Disse que o Zappy errou.')
  await game.close()
})

test('01 R3: o cartão dos dez nos carros de três e o brinquedo', async () => {
  const item = round(1, 2)
  expectCard(item, 1, 0)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  const seats = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3]
  for (const [kid, car] of seats.entries()) {
    await toy.tap(`Criança ${kid + 1},`)
    await toy.tap(`Carrinho ${car + 1}:`)
  }
  expect(toy.said.at(-1)).toBe('Todo mundo sentado! Conte os carros usados e escolha no cartão.')
  await toy.tap('Criança 9,') // desce
  await toy.tap('Criança 9,')
  await toy.tap('Carrinho 5:')
  expect(toy.said.at(-1)).toContain('dá com menos carrinhos')
  await toy.close()
})

// ── 02 · O elevador da Debinha ───────────────────────────────────────────────────────────

test('02 R1: dois jeitos de chegar com 5, o repetido e a chegada errada', async () => {
  const game = await mount(round(2, 0))
  await game.tap('Subir')
  expect(game.said.at(-1)).toBe('Mude alguma coisa em cada andar!')
  await game.tap('Entra uma pessoa no andar 1')
  await game.tap('Entra uma pessoa no andar 2')
  await game.tap('Subir')
  await game.wait()
  expect(game.said.at(-1)).toBe('Chegou com 4. Precisa chegar com 5.')
  expect(game.state().found).toHaveLength(0)
  expect(game.container.querySelector('[data-fg-conta]')?.getAttribute('data-fg-conta')).toBe('4')
  // Sai demais: não deixa.
  const sai = await mount(round(2, 0))
  await sai.tap('Sai uma pessoa no andar 1')
  await sai.tap('Sai uma pessoa no andar 1')
  await sai.tap('Sai uma pessoa no andar 1')
  expect(sai.said.at(-1)).toBe('Não tem mais ninguém para sair!')
  expect(sai.state().play).toMatchObject({ deltas: [-2, 0] })
  await sai.close()

  await game.tap('Entra uma pessoa no andar 2')
  expect(game.state().play).toMatchObject({ deltas: [1, 2] })
  await game.tap('Subir')
  await game.wait()
  expect(game.said.at(-1)).toBe('Deu! Agora faça de OUTRO jeito.')
  expect(game.state().found).toHaveLength(1)
  expect(game.evaluate()).toMatchObject({ result: 'not_yet' })
  // O mesmo jeito de novo treme.
  await game.tap('Subir')
  await game.wait()
  expect(game.said.at(-1)).toBe('Esse já tem! Faça de outro jeito.')
  expect(game.container.querySelector('.fg-wrong')).not.toBeNull()
  expect(game.state().found).toHaveLength(1)
  // Outro jeito: entram 2 e depois 1.
  await game.tap('Entra uma pessoa no andar 1')
  await game.tap('Sai uma pessoa no andar 2')
  await game.tap('Subir')
  await game.wait()
  expect(game.state().found).toHaveLength(2)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('02 R2: voltar o filme e escolher a carta', async () => {
  const game = await mount(round(2, 1))
  expect(game.container.textContent).not.toContain('Ver de novo')
  await game.tap('Voltar o filme')
  await game.wait()
  expect(game.said.at(-1)).toBe('Voltamos ao térreo. Quantos há no elevador?')
  expect(game.container.querySelector('[data-fg-conta]')?.getAttribute('data-fg-conta')).toBe('5')
  await game.tap('5')
  expect(game.state().play).toMatchObject({ answer: 5 })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.tap('Ver de novo')
  expect(game.container.querySelector('[data-fg-conta]')?.getAttribute('data-fg-conta')).toBe('6')
  await game.close()

  const wrong = await mount(round(2, 1))
  await wrong.tap('1')
  expect(wrong.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Voltando o filme, quem saiu volta a entrar!',
    marks: ['carta-1'],
  })
  await wrong.close()
})

test('02 R3: o cartão de antes e agora; o brinquedo volta o filme sem cartas', async () => {
  const item = round(2, 2)
  expectCard(item, 0, 2)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  expect(toy.buttons().some((button) => button.getAttribute('aria-label') === '7')).toBe(false)
  await toy.tap('Voltar o filme')
  await toy.wait()
  expect(toy.said.at(-1)).toBe('Voltamos para antes da parada. Quantos há?')
  expect(toy.container.querySelector('[data-fg-conta]')?.getAttribute('data-fg-conta')).toBe('7')
  await toy.close()
})

// ── 03 · As balanças do mercado ──────────────────────────────────────────────────────────

test('03 R1: quatro maçãs equilibram a melancia; duas é em abacaxis', async () => {
  const game = await mount(round(3, 0))
  await game.tap('Maçã na cesta')
  await game.tap('Maçã na cesta')
  expect(game.state().play).toMatchObject({ pan: [0, 0, 2], right: 2 })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Dois é em abacaxis! Cada abacaxi vale duas maçãs.',
    marks: ['dica-1'],
  })
  for (let i = 0; i < 3; i++) await game.tap('Maçã na cesta')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Agora o seu lado pesa mais. Tire uma fruta.',
  })
  await game.tap('Maçã no prato')
  expect(game.state().play).toMatchObject({ pan: [0, 0, 4], right: 4 })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('03 R2: o menor número de frutas (dois abacaxis e uma maçã)', async () => {
  const game = await mount(round(3, 1))
  for (let i = 0; i < 4; i++) await game.tap('Maçã na cesta')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso equilibra só a melancia. E a maçã que está com ela?',
  })
  await game.tap('Maçã na cesta')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Equilibrou! Mas dá com menos frutas. Troque duas maçãs por um abacaxi.',
  })
  for (let i = 0; i < 4; i++) await game.tap('Maçã no prato')
  await game.tap('Abacaxi na cesta')
  await game.tap('Abacaxi na cesta')
  expect(game.state().play).toMatchObject({ pan: [0, 2, 1], right: 5 })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('03 R3: o cartão das caixas e o brinquedo das pequenas', async () => {
  const item = round(3, 2)
  expectCard(item, 1, 0)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  for (let i = 0; i < 6; i++) await toy.tap('Caixa pequena na cesta')
  expect(toy.said.at(-1)).toBe('Ficou reta! Conte as pequenas e escolha no cartão.')
  expect(toy.state().play).toMatchObject({ pan: [0, 0, 6], right: 6 })
  await toy.close()
})

// ── 04 · A figura que cresce ─────────────────────────────────────────────────────────────

const L = (n: number) => [
  [0, n - 1],
  ...Array.from({ length: n - 1 }, (_, i) => [0, n - 2 - i]),
  ...Array.from({ length: n - 1 }, (_, i) => [i + 1, n - 1]),
]

test('04 R1: pintar a figura 4; a figura 3 de novo não vale', async () => {
  const game = await mount(round(4, 0))
  for (const [x, y] of L(4)) await game.tap(`Casa linha ${(y ?? 0) + 1} coluna ${(x ?? 0) + 1}`)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  // Tocar de novo apaga.
  await game.tap('Casa linha 1 coluna 1, pintada')
  expect((game.state().play as unknown as { painted: unknown[] }).painted).toHaveLength(6)
  await game.close()

  const copy = await mount(round(4, 0))
  for (const [x, y] of L(3)) await copy.tap(`Casa linha ${(y ?? 0) + 1} coluna ${(x ?? 0) + 1}`)
  expect(copy.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Essa é igual à figura 3. Cada figura ganha UM em cima e UM do lado.',
  })
  expect(copy.container.textContent).toContain('5')
  await copy.close()

  // As marcas do erro: a figura 3 e uma casa a mais longe; falta (verde tracejado) e sobra (X).
  const marked = await mount(round(4, 0))
  for (const [x, y] of L(3)) await marked.tap(`Casa linha ${(y ?? 0) + 1} coluna ${(x ?? 0) + 1}`)
  await marked.tap('Casa linha 1 coluna 5')
  const result = marked.evaluate()
  expect(result.result).toBe('not_yet')
  const falta = (result.marks ?? []).filter((mark) => mark.startsWith('falta-'))
  const sobra = (result.marks ?? []).filter((mark) => mark.startsWith('sobra-'))
  expect(falta.length).toBeGreaterThan(0)
  expect(sobra).toContain('sobra-4-0')
  await marked.mark(result.marks ?? [])
  const labels = marked.buttons().map((button) => button.getAttribute('aria-label') ?? '')
  expect(labels.filter((label) => label.endsWith(', faltou pintar'))).toHaveLength(falta.length)
  expect(labels).toContain('Casa linha 1 coluna 5, pintada, sobrando')
  expect(marked.container.querySelectorAll('svg[data-sobra]')).toHaveLength(sobra.length)
  // Mexeu: as marcas somem.
  await marked.tap('Casa linha 1 coluna 5')
  expect(marked.container.querySelectorAll('svg[data-sobra]')).toHaveLength(0)
  expect(
    marked.buttons().filter((button) => button.getAttribute('aria-label')?.includes('faltou')),
  ).toHaveLength(0)
  await marked.close()
})

test('04 R2: dois colares diferentes com a 7ª vermelha; o repetido e a 7ª azul', async () => {
  const game = await mount(round(4, 1))
  await game.tap('Conta 1 do bloco')
  expect(game.said.at(-1)).toBe('Agora toque numa cor.')
  await game.tap('Cor vermelha')
  await game.tap('Cor azul')
  await game.tap('Conta 2 do bloco')
  await game.tap('Conta 3 do bloco')
  expect(game.state().play).toMatchObject({ filled: ['vermelho', 'azul', 'azul'] })
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Deu certo! Faça outro colar que também dá certo.')
  expect(game.state().found).toHaveLength(1)
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Esse já tem! Faça outro colar.')
  expect(game.container.querySelector('li.fg-wrong')).not.toBeNull()
  // A conta 3 está azul: com o pincel azul, tocar apaga; depois o vermelho pinta.
  await game.tap('Conta 3 do bloco')
  expect(game.state().play).toMatchObject({ filled: ['vermelho', 'azul', null] })
  await game.tap('Cor vermelha')
  expect(game.state().play).toMatchObject({ filled: ['vermelho', 'azul', 'vermelho'] })
  await game.tap('Guardar')
  expect(game.state().found).toHaveLength(2)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()

  const wrong = await mount(round(4, 1))
  await wrong.tap('Conta 1 do bloco')
  await wrong.tap('Cor azul')
  await wrong.tap('Conta 2 do bloco')
  await wrong.tap('Cor vermelha') // a conta tocada por último troca de cor
  await wrong.tap('Conta 3 do bloco')
  expect(wrong.state().play).toMatchObject({ filled: ['azul', 'vermelho', 'vermelho'] })
  await wrong.tap('Guardar')
  expect(wrong.said.at(-1)).toBe('A 7ª conta saiu azul. A 7ª é igual a qual conta do bloco?')
  expect(wrong.state().found ?? []).toHaveLength(0)
  expect(
    wrong.buttons().find((b) => b.getAttribute('aria-label')?.startsWith('Conta 1 do bloco'))
      ?.className,
  ).toContain('fg-wrong')
  await wrong.tap('Cor azul')
  await wrong.tap('Conta 2 do bloco')
  expect(wrong.state().play).toMatchObject({ filled: ['azul', 'azul', 'azul'] })
  await wrong.tap('Guardar')
  expect(wrong.said.at(-1)).toBe('Só tem uma cor. Use duas cores!')
  await wrong.close()
})

test('04 R3: o cartão da figura 5 e o brinquedo da malha', async () => {
  const item = round(4, 2)
  expectCard(item, 2, 0)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  for (const [x, y] of L(5)) await toy.tap(`Casa linha ${(y ?? 0) + 1} coluna ${(x ?? 0) + 1}`)
  expect(toy.said.at(-1)).toBe('Pintou a figura 5! Conte e escolha no cartão.')
  await toy.close()
})
