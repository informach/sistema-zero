import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_I4_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-i4'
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
  const item = EXPLORADOR_I4_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label` ou pelo texto). */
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
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Toca no botão cujo `aria-label` começa com `label` (ou é igual, com `exato`). */
  const tap = async (label: string, times = 1, exato = false) => {
    for (let i = 0; i < times; i++) {
      const found = buttons().find((element) => {
        const name = element.getAttribute('aria-label') ?? ''
        return exato ? name === label : name.startsWith(label)
      })
      await press(found, label)
    }
  }
  /** A carta de algarismo (o `aria-label` é o número). */
  const carta = (n: number) => tap(String(n), 1, true)
  /** Os botões sem `aria-label` (a placa, Sobram/Faltam): pelo texto. */
  const tapText = async (text: string) =>
    press(
      buttons().find((element) => element.textContent?.trim() === text),
      text,
    )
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
  const has = (label: string) => container.querySelectorAll(`[aria-label^="${label}"]`).length > 0
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    carta,
    tapText,
    said,
    state: () => state,
    evaluate,
    mark,
    close,
    noDots,
    wrong,
    has,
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

// ── I13 · Certeza com azar ───────────────────────────────────────────────────────────────────

test('I13 R1: com azar, 7 não garante duas azuis; 8 garante', async () => {
  const item = round(13, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Tirar uma a menos')
  expect(game.said.at(-1)).toBe('Tire pelo menos uma.')
  await game.tap('Tirar uma a mais', 6)
  await game.tap('Tirar com azar')
  expect(game.said.at(-1)).toBe('Com azar, só a 7ª é azul. Uma azul só.')
  expect(game.state().play).toMatchObject({ n: 7, azar: true })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com azar, ainda não vieram duas azuis.',
    marks: ['azuis'],
  })
  await game.mark(['azuis'])
  expect(game.wrong()).toBeGreaterThanOrEqual(1)
  await game.tap('Tirar uma a mais')
  await game.tap('Tirar com azar')
  expect(game.said.at(-1)).toBe('Com azar, a 7ª e a 8ª são azuis. Duas azuis!')
  expect(game.has('8ª: azul')).toBe(true)
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I13 R2: a 4ª bola numa caixa volta; com 9, a carta 10', async () => {
  const item = round(13, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Caixa 1', 3)
  await game.tap('Caixa 1')
  expect(game.said.at(-1)).toBe('Essa ficou com 4. Espalhe!')
  expect(game.state().play).toMatchObject({ caixas: [3, 0, 0] })
  expect(game.has('Carta')).toBe(false)
  await game.tap('Caixa 2', 3)
  await game.tap('Caixa 3', 3)
  expect(game.said.at(-1)).toBe('Nove bolas e nenhuma caixa com 4.')
  expect(game.pedido()).toBe('E a próxima bola? Quantas bolas garantem uma caixa com 4?')
  await game.carta(9)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com 9, cada caixa pode ficar com 3.',
    marks: ['caixas', 'carta-9'],
  })
  await game.mark(['caixas', 'carta-9'])
  expect(game.wrong()).toBeGreaterThanOrEqual(4)
  await game.carta(10)
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I13 R3: o cartão (16) e o brinquedo das cinco caixas', async () => {
  const item = round(13, 2)
  expectCard(item, 1, 0, 'Com 15, cada caixa pode ficar com 3.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Espalhar com azar')
  expect(toy.state().play).toMatchObject({ caixas: [3, 3, 3, 3, 3] })
  await toy.tap('Mais uma bola')
  expect(toy.said.at(-1)).toBe('Dezesseis bolas: uma caixa ficou com 4! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I14 · O cofre das pistas ─────────────────────────────────────────────────────────────────

test('I14 R1: 6 e 6 acende só a soma; passar da lua para a estrela dá 8 e 4', async () => {
  const item = round(14, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Monte com', 6)
  await game.tap('O monte põe na lua')
  await game.tap('Monte com', 6)
  expect(game.state().play).toMatchObject({ valores: [6, 6] })
  await game.tap('Monte com')
  expect(game.said.at(-1)).toBe('O monte acabou. Toque num saquinho para tirar um cubo.')
  expect(game.has('Pista 1: estrela mais lua igual a 12. Agora: 6 + 6 = 12, acesa.')).toBe(true)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'A primeira pista acende, a segunda não: a estrela precisa de 4 a mais.',
    marks: ['pista-1'],
  })
  await game.mark(['pista-1'])
  expect(game.wrong()).toBe(1)
  await game.tap('Saquinho lua', 2)
  await game.tap('O monte põe na estrela')
  await game.tap('Monte com', 2)
  expect(game.state().play).toMatchObject({ valores: [8, 4] })
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I14 R2: separar pela regra; a Debinha erra a recíproca', async () => {
  const item = round(14, 1)
  const game = await mount(item)
  game.noDots()
  const por = async (cartao: string, caixa: string) => {
    await game.tap(`Cartão ${cartao}`)
    await game.tap(caixa)
  }
  await por('triângulo listrado', 'Pode estar')
  await por('círculo listrado', 'Não pode')
  await por('quadrado liso', 'Pode estar')
  await por('triângulo liso', 'Não pode')
  await por('círculo liso', 'Pode estar')
  expect(game.state().play).toMatchObject({ onde: ['pode', 'nao', 'pode', 'nao', 'pode'] })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'A regra não proíbe círculo listrado. Ela só manda triângulo ser listrado.',
    marks: ['cartao-1'],
  })
  await por('círculo listrado', 'Pode estar')
  const separado = game.evaluate()
  expect(separado).toMatchObject({ result: 'not_yet', marks: ['placa', 'cartao-1'] })
  await game.mark(separado.marks ?? [])
  expect(game.container.textContent).toContain('este cartão é listrado, então é triangular.')
  await game.tapText('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Olhe a caixa: tem um listrado que não é triângulo.',
  })
  await game.tapText('Não está')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I14 R3: o cartão (40) e o brinquedo de 10 em 10', async () => {
  const item = round(14, 2)
  expectCard(item, 2, 3, 'Fez 300 menos 140.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('triângulo: mais 10', 5)
  await toy.tap('bola: menos 10')
  expect(toy.state().play).toMatchObject({ valores: [100, 40] })
  expect(toy.said.at(-1)).toBe('As duas pistas acenderam! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I15 · Agrupar e repartir ─────────────────────────────────────────────────────────────────

test('I15 R1: abrir e contar 29, encher pratos de 6 e escolher 4', async () => {
  const item = round(15, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Prato 1')
  expect(game.said.at(-1)).toBe('Primeiro abra as caixas e conte tudo.')
  await game.tap('Caixa com 8', 3)
  await game.tap('5 biscoitos soltos')
  expect(game.said.at(-1)).toBe('29 biscoitos na mesa! Agora encha pratos de 6.')
  for (const k of [1, 2, 3, 4, 5]) await game.tap(`Prato ${k},`)
  expect(game.said.at(-1)).toBe('Esse prato ficou com 5: não está cheio.')
  expect(game.state().play).toMatchObject({ pratos: [6, 6, 6, 6, 5, 0] })
  await game.carta(5)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'O quinto prato fica com 5: não está cheio.',
    marks: ['parcial', 'carta-5'],
  })
  await game.carta(4)
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I15 R2: contar de 8 em 8; “Sobram” com 2 explica; “Faltam” e 2 passa', async () => {
  const item = round(15, 1)
  const game = await mount(item)
  game.noDots()
  for (const k of [1, 2, 3, 4, 5, 6]) await game.tap(`Fileira ${k},`)
  expect(game.said.at(-1)).toBe('48 cadeiras! E vêm 50 crianças.')
  await game.tapText('Sobram')
  expect(game.said.at(-1)).toBe('Agora escolha quantas nas cartas.')
  await game.carta(2)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: '48 é menos que 50: faltam!',
    marks: ['comparar', 'palavra'],
  })
  await game.tapText('Faltam')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I15 R3: o cartão (8) e o brinquedo das vans', async () => {
  const item = round(15, 2)
  expectCard(item, 1, 0, 'Sete vans levam 70: ficam 5 de fora!')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Encher uma van', 7)
  expect(toy.said.at(-1)).toBe('7 vans cheias. Ainda faltam 5 alunos!')
  await toy.tap('Encher uma van')
  expect(toy.said.at(-1)).toBe('Ninguém ficou de fora: 8 vans! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I16 · Um quilo de muitos jeitos ──────────────────────────────────────────────────────────

test('I16 R1: dois jeitos diferentes de equilibrar o quilo', async () => {
  const item = round(16, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('500 gramas na mesa')
  await game.tap('Conferir a balança')
  expect(game.said.at(-1)).toBe('Falta peso: o quilo ainda desce.')
  await game.tap('500 gramas na mesa')
  await game.tap('Conferir a balança')
  expect(game.said.at(-1)).toBe('500 + 500 faz 1000 gramas! Ache outro jeito.')
  expect(game.state().play).toMatchObject({ achados: ['500 + 500'], prato: [] })
  await game.tap('500 gramas na mesa', 2)
  await game.tap('Conferir a balança')
  expect(game.said.at(-1)).toBe('Esse jeito você já achou. Ache outro jeito.')
  await game.tap('500 gramas no prato')
  await game.tap('200 gramas na mesa', 2)
  await game.tap('100 gramas na mesa')
  await game.tap('Conferir a balança')
  const final = game.state().play
  expect(final.mechanic === 'quilo' && final.achados).toEqual([
    '500 + 500',
    '500 + 200 + 200 + 100',
  ])
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  await game.close()
})

test('I16 R2: 50 até 700; passar de 1000 rasga; 100 fecha em 1000', async () => {
  const item = round(16, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Pesinho de 50')
  expect(game.said.at(-1)).toBe('Chegou no 700! Agora complete até o 1000.')
  await game.tap('Pesinho de 200', 2)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Passou de 1 quilo: a sacola rasga!',
    marks: ['rasga'],
  })
  await game.tap('Pesinho de 50')
  expect(game.said.at(-1)).toBe('Passou de 1 quilo: a sacola rasga! Tire o de cima.')
  await game.tap('Tirar o de cima')
  await game.tap('Pesinho de 100')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Cinquenta até 700, trezentos até 1000: cabem 350 gramas.',
  })
  await game.close()
})

test('I16 R3: o cartão (4) e o brinquedo da garrafa', async () => {
  const item = round(16, 2)
  expectCard(item, 1, 2, 'Três copos são 750: falta um.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Despejar um copo', 3)
  expect(toy.said.at(-1)).toBe('3 copos: 750 mililitros.')
  await toy.tap('Despejar um copo')
  expect(toy.said.at(-1)).toBe('Quatro copos encheram a garrafa! Volte ao cartão e escolha.')
  await toy.tap('Esvaziar')
  expect(toy.state().play).toMatchObject({ copos: 0 })
  await toy.close()
})
