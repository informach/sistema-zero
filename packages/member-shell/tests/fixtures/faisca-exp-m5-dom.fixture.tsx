import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_M5_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-m5'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { rodadaAntiga } from '../../../core/tests/fixtures/explorador-rodadas-antigas'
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
  const item = EXPLORADOR_M5_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label`). */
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
  const tap = async (label: string, nth = 0) => {
    const found = buttons().filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  /** A tela depois de passar (o palco trava o brinquedo). */
  const lock = async () => {
    disabled = true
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
    lock,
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

// ── E17 · Semanas e relógios ─────────────────────────────────────────────────────────────

test('E17 R1: o sapo pula do 3 ao 10 e a carta 7 passa; 8 contou a casa de partida', async () => {
  const item = rodadaAntiga('b17.1')
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  for (let i = 0; i < 6; i++) await game.tap('Pular um dia')
  // Tocar na casa seguinte também pula; tocar longe, o Zappy explica.
  await game.tap('Dia 10,')
  expect(game.state().play).toMatchObject({ day: 10, pick: null })
  await game.tap('Dia 20,')
  expect(game.said.at(-1)).toBe('Pule um dia por vez: toque no dia seguinte ao sapo.')
  expect(game.container.textContent).toContain('Pulos7')
  await game.tap('8')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Contou a casa de partida. Conte só os pulos.',
    marks: ['carta-8', 'dia-3'],
  })
  await game.mark(['carta-8', 'dia-3'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(2)
  await game.tap('7')
  expect(game.state().play).toMatchObject({ day: 10, pick: 7 })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Sete pulos: caiu na terça de novo!',
  })
  // Pular de novo devolve a carta.
  await game.tap('Pular um dia')
  expect(game.state().play).toMatchObject({ day: 11, pick: null })
  await game.tap('Dia 10,')
  expect(game.state().play).toMatchObject({ day: 10 })
  await game.close()
})

test('E17 R2: o ponteiro anda 30 minutos (10h); 60 é uma hora inteira', async () => {
  const game = await mount(round(17, 1))
  game.noDots()
  for (let i = 0; i < 12; i++) await game.tap('Andar 5 minutos')
  expect(game.state().play).toMatchObject({ minutes: 60 })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso é uma hora inteira. Meia hora é metade da volta.',
    marks: ['arco'],
  })
  for (let i = 0; i < 6; i++) await game.tap('Voltar 5 minutos')
  expect(game.container.textContent).toContain('Passaram30minutos')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Meia hora depois das 9h30 são 10h.',
  })
  await game.close()
})

test('E17 R3: o cartão (sexta) e o brinquedo com o sapo na quarta', async () => {
  const item = round(17, 2)
  expectCard(item, 1, 0, 'Contou o dia de hoje como pulo.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('sexta')
  expect(toy.said.at(-1)).toBe('Faça o sapo dar 9 pulos e olhe a coluna.')
  for (let i = 0; i < 9; i++) await toy.tap('Pular um dia')
  expect(toy.state().play).toMatchObject({ day: 13, pick: null })
  await toy.tap('quinta')
  expect(toy.said.at(-1)).toBe('Olhe em que coluna o sapo parou.')
  await toy.tap('sexta')
  expect(toy.said.at(-1)).toBe('9 pulos: o sapo parou na sexta! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E18 · O maior número possível ────────────────────────────────────────────────────────

test('E18 R1: 8 na dezena e 5 na unidade; depois, todos os números possíveis', async () => {
  const game = await mount(round(18, 0))
  game.noDots()
  expect(exploradorCardFigure(round(18, 0).config)).toBeNull()
  await game.tap('Carta 5')
  await game.tap('Carta 8')
  expect(game.state().play).toMatchObject({ places: [2, 1] })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Você formou 58. Dá para ser maior? Ponha a maior carta nas dezenas.',
    marks: ['casa-0'],
  })
  await game.tap('Carta 3')
  expect(game.said.at(-1)).toBe(
    'As duas casas estão cheias. Toque numa carta da casa para devolver.',
  )
  // Tocar na carta da casa devolve.
  await game.tap('Carta 5, na dezena')
  await game.tap('Carta 8, na unidade')
  expect(game.state().play).toMatchObject({ places: [null, null] })
  await game.tap('Carta 8')
  await game.tap('Carta 5')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Oitenta e cinco é o maior: nenhum número passa dele.',
  })
  expect(game.container.textContent).not.toContain('Todos os números possíveis')
  await game.lock()
  const text = game.container.textContent ?? ''
  expect(text).toContain('Todos os números possíveis')
  expect(text).toContain('85o maior83585338')
  await game.close()
})

test('E18 R2: 20 é o menor; 02 é zero na frente', async () => {
  const game = await mount(round(18, 1))
  await game.tap('Carta 0')
  await game.tap('Carta 2')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Zero na frente não faz número de dois algarismos.',
    marks: ['casa-0'],
  })
  await game.mark(['casa-0'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  await game.tap('Carta 0, na dezena')
  await game.tap('Carta 2, na unidade')
  await game.tap('Carta 2')
  await game.tap('Carta 6')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Você formou 26. Dá para ser menor: ponha o zero nas unidades.',
    marks: ['casa-1'],
  })
  await game.tap('Carta 6, na unidade')
  await game.tap('Carta 0')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Vinte! O zero fica nas unidades.',
  })
  await game.close()
})

test('E18 R3: o cartão (74) e o brinquedo com as cartas 4, 0 e 7', async () => {
  const item = round(18, 2)
  expectCard(item, 2, 4, 'Esse tem três algarismos.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Carta 7')
  await toy.tap('Carta 0')
  expect(toy.said.at(-1)).toBe('Você formou 70. Quase! Nas unidades, ponha a maior que sobrou.')
  await toy.tap('Carta 0, na unidade')
  await toy.tap('Carta 4')
  expect(toy.said.at(-1)).toBe('74 é o maior! Volte ao cartão e escolha.')
  await toy.close()
})
