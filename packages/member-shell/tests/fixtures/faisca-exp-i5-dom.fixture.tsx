import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_I5_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-i5'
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
  const item = EXPLORADOR_I5_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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

// ── I17 · Virar o mês, passar da hora ────────────────────────────────────────────────────

test('I17 R1: o sapo pula do 26 de abril, a folha vira e o 6 de maio passa', async () => {
  const game = await mount(round(17, 0))
  game.noDots()
  expect(exploradorCardFigure(round(17, 0).config)).toBeNull()
  await game.tap('Voltar um dia')
  expect(game.said.at(-1)).toBe('O sapo está no dia de hoje, 26 de abril.')
  for (let i = 0; i < 3; i++) await game.tap('Pular um dia')
  // Tocar no dia seguinte também pula.
  await game.tap('30 de abril')
  expect(game.state().play).toMatchObject({ jumps: 4, pick: null })
  expect(game.said.at(-1)).toBe('Pulo 4.')
  await game.tap('A viagem é aqui!')
  expect(game.state().play).toMatchObject({ pick: { sheet: 0, day: 30 } })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Abril tem 30 dias: a viagem cai em maio.',
    marks: ['mes', 'dia-0-30'],
  })
  await game.mark(['mes', 'dia-0-30'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(2)
  await game.tap('Pular um dia')
  expect(game.said.at(-1)).toBe('Abril acabou no 30. A folha virou: 1º de maio! Pulo 5.')
  expect(game.state().play).toMatchObject({ jumps: 5, pick: null })
  const text = game.container.textContent ?? ''
  expect(text).toContain('maio')
  expect(text).toContain('abril: 4 pulos')
  expect(text).toContain('maio: 1 pulo')
  for (let i = 0; i < 4; i++) await game.tap('Pular um dia')
  await game.tap('A viagem é aqui!')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Contou o dia de hoje como pulo.',
  })
  // Tocar noutro dia (não o seguinte) responde.
  await game.tap('7 de maio')
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', feedback: 'Pulou um a mais.' })
  // O seguinte pula; tocar onde o sapo está responde.
  await game.tap('6 de maio')
  expect(game.state().play).toMatchObject({ jumps: 10, pick: null })
  await game.tap('6 de maio')
  expect(game.state().play).toMatchObject({ jumps: 10, pick: { sheet: 1, day: 6 } })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Quatro pulos até o 30 de abril, mais seis em maio: dia 6!',
  })
  // Voltar do 1º de maio desvira a folha.
  for (let i = 0; i < 6; i++) await game.tap('Voltar um dia')
  expect(
    game.container.querySelector('[aria-label="30 de abril, pulo 4, o sapo está aqui"]'),
  ).not.toBeNull()
  expect(game.state().play).toMatchObject({ jumps: 4, pick: null })
  await game.close()
})

test('I17 R2: o relógio passa das 10h e para em 11h10 (85 minutos)', async () => {
  const game = await mount(round(17, 1))
  game.noDots()
  await game.tap('Voltar 5 minutos')
  expect(game.said.at(-1)).toBe('O relógio já está no começo.')
  await game.tap('Andar 15 minutos')
  expect(game.said.at(-1)).toBe('Passou das 10h! Até as 10h foram 15 minutos.')
  expect(game.container.querySelector('[aria-label="Passou das 10h"]')).not.toBeNull()
  for (let i = 0; i < 5; i++) await game.tap('Andar 15 minutos')
  expect(game.state().play).toMatchObject({ minutes: 90 })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Passou: já são 90 minutos.',
    marks: ['arco'],
  })
  await game.mark(['arco'])
  expect(game.container.querySelectorAll('.fg-wrong').length > 0).toBe(true)
  await game.tap('Voltar 5 minutos')
  expect(game.said.at(-1)).toBe('Passaram 85 minutos. Agora são 11h10.')
  expect(game.container.textContent).toContain('Agora11h10')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Quinze minutos até as 10h, mais setenta: 11h10.',
  })
  await game.close()
})

test('I17 R3: o cartão (95) e o relógio do brinquedo, das 8h35 às 10h10', async () => {
  const item = round(17, 2)
  expectCard(item, 1, 0, 'Fez conta de número comum. Uma hora tem 60 minutos, não 100!')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Andar 15 minutos')
  await toy.tap('Andar 5 minutos')
  await toy.tap('Andar 5 minutos')
  expect(toy.said.at(-1)).toBe('Passou das 9h! Até as 9h foram 25 minutos.')
  for (let i = 0; i < 4; i++) await toy.tap('Andar 15 minutos')
  await toy.tap('Andar 5 minutos')
  await toy.tap('Andar 5 minutos')
  expect(toy.state().play).toMatchObject({ minutes: 95 })
  expect(toy.said.at(-1)).toBe('95 minutos! Volte ao cartão e escolha.')
  await toy.tap('Andar 5 minutos')
  expect(toy.said.at(-1)).toBe('Passou das 10h10: volte.')
  await toy.close()
})

// ── I18 · Nenhum é melhor ────────────────────────────────────────────────────────────────

test('I18 R1: 853 é o maior, mas não é par; 538 passa e mostra todos os pares', async () => {
  const game = await mount(round(18, 0))
  game.noDots()
  expect(exploradorCardFigure(round(18, 0).config)).toBeNull()
  await game.tap('Casa das centenas')
  expect(game.said.at(-1)).toBe('Toque numa carta e depois na casa.')
  await game.tap('Carta 8')
  await game.tap('Casa das centenas')
  await game.tap('Carta 5')
  await game.tap('Casa das dezenas')
  await game.tap('Carta 3')
  await game.tap('Casa das unidades')
  expect(game.state().play).toMatchObject({ rows: [[1, 2, 0]] })
  expect(game.container.textContent).toContain('Termina em 3: não é par.')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'É o maior, mas não é par: termina em 3.',
    marks: ['casa-0-2'],
  })
  await game.mark(['casa-0-2'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  // Tocar na carta da casa tira e já a escolhe; tocar na casa cheia a esvazia.
  await game.tap('Carta 3, nas unidades')
  await game.tap('Casa das dezenas')
  await game.tap('Casa das centenas')
  expect(game.state().play).toMatchObject({ rows: [[null, 0, null]] })
  await game.tap('Carta 5')
  await game.tap('Casa das centenas')
  await game.tap('Carta 8')
  await game.tap('Casa das unidades')
  expect(game.container.textContent).toContain('Termina em 8: é par.')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Par termina em 8. O maior que sobra é 538.',
  })
  expect(game.container.textContent).not.toContain('Todos os pares')
  await game.lock()
  const text = game.container.textContent ?? ''
  expect(text).toContain('Todos os pares: 358 e 538')
  expect(text).toContain('538o maior par358')
  await game.close()
})

test('I18 R2: os três retângulos no álbum; o 3 por 4 tem o menor contorno', async () => {
  const game = await mount(round(18, 1))
  game.noDots()
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Guardou o 1 por 12. Ache outro retângulo.')
  await game.tap('Retângulo 1 por 12')
  expect(game.said.at(-1)).toBe('Primeiro ache todos os retângulos.')
  await game.tap('Largura mais um')
  expect(game.said.at(-1)).toBe('2 por 6: contorno de 16 palitos.')
  await game.tap('Guardar no álbum')
  for (let i = 0; i < 3; i++) await game.tap('Largura mais um')
  expect(game.said.at(-1)).toBe('Largura 5. Não fecha: sobra quadradinho.')
  expect(game.container.textContent).toContain('Não fecha: sobra quadradinho')
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Não fecha: sobra quadradinho.')
  expect(game.state().play).toMatchObject({ album: ['1x12', '2x6'] })
  await game.tap('Largura mais um')
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Esse já está no álbum: 6 por 2 é o mesmo que 2 por 6.')
  await game.tap('Largura menos um')
  await game.tap('Largura menos um')
  expect(game.container.textContent).toContain('Contorno: 14 palitos')
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Achou todos!')
  expect(game.pedido()).toBe('Qual retângulo tem o menor contorno? Toque nele no álbum.')
  expect(game.state().play).toMatchObject({ album: ['1x12', '2x6', '3x4'] })
  await game.tap('Retângulo 1 por 12')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse tem o maior contorno: 26.',
    marks: ['album-1x12'],
  })
  await game.tap('Retângulo 3 por 4')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Contornos 26, 16 e 14. O 3 por 4 é o menor, e não falta nenhum!',
  })
  await game.close()
})

test('I18 R3: o cartão (547) e as duas fileiras do brinquedo', async () => {
  const item = round(18, 2)
  expectCard(item, 2, 0, 'O menor não começa com zero: é 205, não 25.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  const por = async (carta: string, casa: string) => {
    await toy.tap(`Carta ${carta}`)
    await toy.tap(casa)
  }
  await por('7', 'Maior número, casa das centenas')
  await por('5', 'Maior número, casa das dezenas')
  await por('2', 'Maior número, casa das unidades')
  await por('0', 'Menor número, casa das centenas')
  await por('2', 'Menor número, casa das dezenas')
  await por('5', 'Menor número, casa das unidades')
  expect(toy.said.at(-1)).toBe('O menor não começa com zero: zero na frente não vale.')
  // A mesma carta só uma vez na fileira: o 2 sai das dezenas e vai para as centenas.
  await por('2', 'Menor número, casa das centenas')
  await por('0', 'Menor número, casa das dezenas')
  expect(toy.state().play).toMatchObject({
    rows: [
      [3, 0, 2],
      [2, 1, 0],
    ],
  })
  expect(toy.said.at(-1)).toBe('752 menos 205: 547! Volte ao cartão e escolha.')
  expect(toy.container.textContent).toContain('752 − 205 = 547')
  await toy.close()
})
