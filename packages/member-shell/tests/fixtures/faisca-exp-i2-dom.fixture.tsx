import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_I2_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-i2'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { rodadaAntiga } from '../../../core/tests/fixtures/explorador-rodadas-antigas'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import { I2_PACE } from '../../src/components/activity-library/games/explorador/i2-comum'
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

// O robô anda depressa no teste.
I2_PACE.passo = 1

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_I2_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
  /** Toca no botão cujo `aria-label` começa com `label` (ou é igual, com `exato`). */
  const tap = async (label: string, nth = 0, exato = false) => {
    const found = buttons().filter((element) => {
      const aria = element.getAttribute('aria-label') ?? ''
      return exato ? aria === label : aria.startsWith(label)
    })[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const carta = (n: number) => tap(String(n), 0, true)
  /** A placa do Dedé: os botões só têm o texto (“Está certo”, “Não está”). */
  const responder = async (texto: string) => {
    const found = buttons().find((element) => element.textContent?.trim() === texto)
    if (!found) throw new Error(`Botão ausente: ${texto}`)
    await act(async () => found.click())
  }
  const count = (label: string, exato = false) =>
    buttons().filter((element) => {
      const aria = element.getAttribute('aria-label') ?? ''
      return exato ? aria === label : aria.startsWith(label)
    }).length
  const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))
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
    tap,
    carta,
    responder,
    count,
    wait,
    said,
    buttons,
    play: <T,>() => state.play as unknown as T,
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
  expect(exploradorCardFigure(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
}

/** O brinquedo parado (`still`) não deixa tocar em nada. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

// ── I05 · A fita do metro e o troco ──────────────────────────────────────────────────────

test('I05 R1: as duas fitas no metro, depois quanto falta até o 100', async () => {
  const item = rodadaAntiga('i5.1')
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  // As cartas só aparecem com as duas fitas no metro.
  expect(game.count('17', true)).toBe(0)
  await game.tap('Fita azul')
  await game.tap('Fita rosa')
  expect(game.play<{ postas: number[] }>().postas).toEqual([0, 1])
  expect(game.said.at(-1)).toBe('As duas juntas chegam ao 83.')
  expect(game.pedido()).toBe('Quanto falta do 83 até o 100?')
  await game.carta(83)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Oitenta e três é o que as fitas medem. Falta do 83 até o 100.',
    marks: ['falta', 'carta-83'],
  })
  await game.mark(['falta', 'carta-83'])
  expect(game.container.querySelector('.animate-pulse')).not.toBeNull()
  await game.carta(17)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('I05 R2 (conferir): “Está certo” mostra o porquê; o troco vai na reta até o 50', async () => {
  const item = round(5, 1)
  const game = await mount(item)
  game.noDots()
  // Antes da placa, não há moedas.
  expect(game.count('Nota de 10 reais', true)).toBe(0)
  await game.responder('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso! Agora mostre: conte do 37 até o 50 com as moedas.',
  })
  await game.tap('Nota de 2 reais', 0, true)
  await game.tap('Moeda de 1 real', 0, true)
  await game.tap('Nota de 5 reais', 0, true)
  await game.tap('Nota de 10 reais', 0, true)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Passou do 50: tire a última.',
    marks: ['passou', 'moeda-3'],
  })
  // Passou: não põe mais; tocar na reta devolve aquela.
  await game.tap('Moeda de 1 real', 0, true)
  expect(game.said.at(-1)).toBe('Passou do 50: tire a última.')
  await game.tap('Nota de 10 reais na reta')
  await game.tap('Nota de 5 reais na reta')
  expect(game.said.at(-1)).toBe('Voltou. Agora está no 40.')
  await game.tap('Nota de 10 reais', 0, true)
  expect(game.play<{ moedas: number[] }>().moedas).toEqual([2, 1, 10])
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Três até o 40, dez até o 50: o troco é 13 reais. O Dedé acertou!',
  })
  await game.close()
})

test('I05 R3: o cartão e o brinquedo dos metros em centímetros', async () => {
  const item = round(5, 2)
  expectCard(item, 1, 0, 'Fez 335 menos 3. Mas 3 metros são 300 centímetros!')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(toy.count('O pedaço que sobra')).toBe(0)
  await toy.tap('Trocar metros por centímetros')
  await toy.tap('O pedaço que sobra')
  expect(toy.play<{ trocou: boolean; viu: boolean }>()).toMatchObject({ trocou: true, viu: true })
  expect(toy.said.at(-1)).toBe('Sobram 35 centímetros! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I06 · O robô e as voltas ─────────────────────────────────────────────────────────────

test('I06 R1 (conferir): consertar o cartão da Debinha e Andar', async () => {
  const item = round(6, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Andar')
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Bateu na parede: ele virou para a esquerda dele.',
    marks: ['parede', 'comando-4'],
  })
  // Esquerda → Frente → Direita.
  await game.tap('Cartão 4')
  await game.tap('Cartão 4')
  expect(game.said.at(-1)).toBe('Cartão 4: vira à direita.')
  await game.tap('Andar')
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Era a direita DO ROBÔ. Agora ele chega!',
  })
  await game.close()
})

test('I06 R2: a carta diz quantas vezes repetir; o robô anda e confere', async () => {
  const item = round(6, 1)
  const game = await mount(item)
  game.noDots()
  await game.carta(3)
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', feedback: 'Parou um degrau antes.' })
  await game.carta(4)
  await game.wait(40)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Cada repetição sobe um degrau. Quatro degraus!',
  })
  await game.close()
})

test('I06 R3: o cartão e a seta dos 15 passos', async () => {
  const item = round(6, 2)
  expectCard(item, 3, 0, 'Com 16 passos ela volta para cima. São 15.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  for (let i = 0; i < 15; i++) await toy.tap('Um passo')
  expect(toy.said).toContain('4 passos: mais uma volta inteira! Aponta para cima de novo.')
  await toy.tap('Pronto')
  expect(toy.said.at(-1)).toBe(
    'Depois de 15 passos ela aponta para a esquerda! Volte ao cartão e escolha.',
  )
  await toy.tap('Recomeçar a seta')
  expect(toy.play<{ passos: number }>().passos).toBe(0)
  await toy.close()
})

// ── I07 · Todas as combinações ───────────────────────────────────────────────────────────

test('I07 R1 (todos): 14 não é 41; o repetido treme; faltar mostra as fileiras', async () => {
  const item = round(7, 0)
  const game = await mount(item)
  game.noDots()
  const forma = async (d: number, u: number) => {
    await game.tap(`Carta ${d}`)
    await game.tap('Casa das dezenas')
    await game.tap(`Carta ${u}`)
    await game.tap('Casa das unidades')
    await game.tap('Guardar')
  }
  await forma(1, 4)
  await forma(4, 1)
  expect(game.play<{ achados: string[] }>().achados).toEqual(['14', '41'])
  await forma(1, 4)
  expect(game.said.at(-1)).toBe('Esse já tem!')
  expect(game.play<{ achados: string[] }>().achados).toHaveLength(2)
  await game.tap('Achei todos')
  const faltou = game.evaluate()
  expect(faltou).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta. Para cada carta na frente, há dois números.',
  })
  await game.mark(faltou.marks ?? [])
  expect(game.container.textContent).toContain('1 _')
  for (const [d, u] of [
    [1, 7],
    [7, 1],
    [4, 7],
    [7, 4],
  ] as const)
    await forma(d, u)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Seis números: cada carta vai duas vezes na frente.',
  })
  await game.close()
})

test('I07 R2 (todos na árvore): os galhos brotam; 12 lanches', async () => {
  const item = round(7, 1)
  const game = await mount(item)
  game.noDots()
  expect(game.count('Pão francês com')).toBe(0)
  await game.tap('Pão francês')
  expect(game.count('Pão francês com')).toBe(3)
  await game.tap('Pão francês com queijo')
  expect(game.said.at(-1)).toBe('Com queijo: dois sucos, dois lanches.')
  expect(game.container.querySelectorAll('[aria-label^="Lanche "]')).toHaveLength(2)
  await game.carta(6)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esqueceu os sucos: cada lanche tem 2 jeitos.',
    marks: ['sucos', 'fechados', 'carta-6'],
  })
  await game.carta(12)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  // A resposta certa abre a árvore inteira.
  expect(game.container.querySelectorAll('[aria-label^="Lanche "]')).toHaveLength(12)
  await game.close()
})

test('I07 R3: o cartão e a tabela dos quadros com a casa proibida', async () => {
  const item = round(7, 2)
  expectCard(item, 1, 3, 'Tirou a estrela inteira: ela ainda vai nas outras molduras.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Estrela na moldura redonda')
  expect(toy.said.at(-1)).toBe('A estrela não pode ir na moldura redonda.')
  const total = toy.count('Adesivo ')
  expect(total).toBe(14)
  for (let i = 0; i < total; i++) await toy.tap('Adesivo ', i)
  expect(toy.said.at(-1)).toBe('Catorze quadros! Volte ao cartão e escolha.')
  await toy.close()
})

// ── I08 · A pesquisa da escola ───────────────────────────────────────────────────────────

test('I08 R1: cada ficha na sua casa; depois, os totais', async () => {
  const item = round(8, 0)
  const game = await mount(item)
  game.noDots()
  // A 1ª ficha é da turma A com maçã: a casa errada treme.
  await game.tap('Turma B, maçã')
  expect(game.said.at(-1)).toBe('Olhe a camiseta e a fruta.')
  expect(game.play<{ lugares: number[] }>().lugares).toHaveLength(0)
  const frutas = ['maçã', 'banana', 'uva']
  const fichas = item.config.mechanic === 'pesquisa' ? (item.config.fichas ?? []) : []
  for (const [turma, fruta] of fichas)
    await game.tap(`Turma ${turma ? 'B' : 'A'}, ${frutas[fruta]}`)
  expect(game.said.at(-1)).toBe('Tabela pronta!')
  expect(game.pedido()).toBe(
    'Somando as duas turmas, quantos votos a banana teve a mais que a maçã?',
  )
  await game.carta(1)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Na turma A a maçã ganha por 1. Some as duas turmas!',
    marks: ['totais', 'carta-1'],
  })
  await game.carta(2)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Banana 6, maçã 4: a banana ganhou por 2.',
  })
  await game.close()
})

test('I08 R2: em ordem primeiro (o brinquedo confere), depois a do meio', async () => {
  const item = round(8, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Planta de 5')
  await game.tap('Lugar 1')
  await game.tap('Planta de 12')
  await game.tap('Lugar 2')
  await game.tap('Planta de 7')
  await game.tap('Lugar 3')
  await game.tap('Conferir a ordem')
  expect(game.said.at(-1)).toBe('Ainda não está em ordem: a menor vem primeiro.')
  expect(game.count('7', true)).toBe(0)
  // O 12 vai para o 3º lugar (o 7 volta) e o 7 para o 2º.
  await game.tap('Planta de 12')
  await game.tap('Lugar 3')
  await game.tap('Planta de 7')
  await game.tap('Lugar 2')
  await game.tap('Conferir a ordem')
  expect(game.said.at(-1)).toBe('Em ordem! Agora olhe a do meio.')
  await game.carta(5)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Cinco estava no meio antes de arrumar. Ponha em ordem primeiro!',
  })
  await game.carta(7)
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Em ordem: 5, 7, 12. A do meio mede 7.',
  })
  await game.close()
})

test('I08 R3: o cartão e os saltos na reta até 30', async () => {
  const item = round(8, 2)
  expectCard(item, 2, 1, 'Vinte e cinco são as casas que aparecem. Falta tirar do 30.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Meninas, jogo')
  expect(toy.said.at(-1)).toBe('Essa é a que queremos descobrir.')
  for (const casa of ['Meninas, bola', 'Meninas, pipa', 'Meninos, bola', 'Meninos, pipa'])
    await toy.tap(casa)
  expect(toy.count('O pedaço do')).toBe(0)
  await toy.tap('Meninos, jogo')
  expect(toy.said.at(-1)).toBe(
    'Mais 7: chegou ao 25. Quanto falta até o 30? Toque no pedaço que pisca.',
  )
  await toy.tap('O pedaço do 25 até o 30')
  expect(toy.said.at(-1)).toBe('Cinco meninas escolheram jogo! Volte ao cartão e escolha.')
  await toy.close()
})
