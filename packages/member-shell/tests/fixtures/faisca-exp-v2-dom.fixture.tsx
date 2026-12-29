import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_V2_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-v2'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { rodadaAntiga } from '../../../core/tests/fixtures/explorador-rodadas-antigas'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import {
  PedidoDaVez,
  type PedidosDoJogo,
  SEM_PEDIDOS,
} from '../../src/components/activity-library/games/explorador/pedido-da-vez'
import { V2_PACE } from '../../src/components/activity-library/games/explorador/v2-nivelar'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

// A etapa 2 do V08 chega depressa no teste.
V2_PACE.etapa = 1

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_V2_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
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
  const pick = (label: string, exato: boolean) =>
    buttons().filter((element) => {
      const aria = element.getAttribute('aria-label') ?? ''
      return exato ? aria === label : aria.startsWith(label)
    })
  /** Toca no botão cujo `aria-label` começa com `label` (ou é igual, com `exato`). */
  const tap = async (label: string, nth = 0, exato = false) => {
    const found = pick(label, exato)[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const carta = (n: number) => tap(String(n), 0, true)
  /** Os botões sem `aria-label` (a placa, os cartões do porquê): pelo texto. */
  const texto = async (inicio: string) => {
    const found = buttons().find((element) =>
      (element.textContent ?? '').trim().replace(/^\d/, '').startsWith(inicio),
    )
    if (!found) throw new Error(`Botão ausente: ${inicio}`)
    await act(async () => found.click())
  }
  const count = (label: string, exato = false) => pick(label, exato).length
  const has = (inicio: string) =>
    buttons().some((element) =>
      (element.textContent ?? '').trim().replace(/^\d/, '').startsWith(inicio),
    )
  const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  /** O palco confere: devolve a avaliação e põe as marcas dela na tela. */
  const conferir = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    await mark(result.result === 'not_yet' ? (result.marks ?? []) : [])
    return result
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
    texto,
    count,
    has,
    wait,
    said,
    buttons,
    play: <T,>() => state.play as unknown as T,
    evaluate,
    conferir,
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

// ── V05 · Medidas que não brigam ─────────────────────────────────────────────────────────

test('V05 R1 (contraexemplo): a placa, as duas trilhas, a sobra e o porquê', async () => {
  const item = round(5, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  // As caixas só aparecem depois da placa.
  expect(game.count('Caixa de peças')).toBe(0)
  await game.texto('Está certo')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Meça com as duas peças.',
  })
  expect(game.count('Caixa de peças')).toBe(2)
  // 9 azuis passam da mesa: a sobra pisca e não entra mais.
  for (let i = 0; i < 9; i++) await game.tap('Caixa de peças de 15')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Passou da mesa: tire a última.',
    marks: ['passou', 'trilha-1'],
  })
  expect(game.container.querySelector('.animate-pulse')).not.toBeNull()
  await game.tap('Caixa de peças de 15')
  expect(game.said.at(-1)).toBe('Passou da mesa: tire a última.')
  expect(game.play<{ trilhas: number[] }>().trilhas).toEqual([0, 9])
  await game.tap('Última peça azul')
  expect(game.said.at(-1)).toBe('Tirou a última azul. Agora são 8.')
  for (let i = 0; i < 12; i++) await game.tap('Caixa de peças de 10')
  expect(game.play<{ trilhas: number[] }>().trilhas).toEqual([12, 8])
  // Com as duas cheias, as caixas somem e sobe o porquê.
  expect(game.count('Caixa de peças')).toBe(0)
  expect(await game.conferir()).toMatchObject({ result: 'not_yet', marks: ['porque'] })
  expect(game.has('Peça maior cobre mais')).toBe(true)
  await game.texto('A Debinha contou errado')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Conte as azuis: são 8 e chegam ao fim.',
  })
  expect(game.container.querySelector('.fg-wrong')).not.toBeNull()
  await game.texto('Peça maior cobre mais')
  expect(await game.conferir()).toMatchObject({
    result: 'passed',
    feedback: 'Doze de 10 e oito de 15: as duas chegam ao fim da mesa. Ninguém errou!',
  })
  await game.close()
})

test('V05 R2 (inventar): a peça que passa da mesa e duas peças que medem certinho', async () => {
  const item = round(5, 1)
  const game = await mount(item)
  game.noDots()
  await game.carta(25)
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com 25, quatro peças dão 100 e a quinta passa da mesa.',
  })
  expect(game.container.querySelector('.animate-pulse')).not.toBeNull()
  await game.carta(30)
  expect(game.said.at(-1)).toBe('Peça de 30: 4 peças. Ache outra peça que também dê certo.')
  expect(game.container.textContent).toContain('Peça de 30: 4 peças')
  await game.carta(30)
  expect(game.said.at(-1)).toBe('Essa você já achou.')
  await game.carta(20)
  expect(game.play<{ achados: string[] }>().achados).toEqual(['30', '20'])
  expect(await game.conferir()).toMatchObject({
    result: 'passed',
    feedback: 'Peça de 20 cabe 6 vezes; de 30, 4 vezes. Peça maior, número menor!',
  })
  await game.close()
})

test('V05 R3: o cartão da porta e o brinquedo dos palmos do pai', async () => {
  const item = round(5, 2)
  expectCard(item, 2, 0, 'Palmo maior, número menor: são menos palmos.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Palmo do pai')
  expect(toy.said.at(-1)).toBe('1 palmo do pai cobre 2 do Dedé.')
  await toy.tap('Palmo do pai')
  await toy.tap('Palmo do pai')
  expect(toy.said.at(-1)).toBe('3 palmos do pai cobrem 6 do Dedé.')
  await toy.tap('Palmo do pai')
  expect(toy.said.at(-1)).toBe('Dois do Dedé = um do pai. 8 viram 4. Volte ao cartão e escolha.')
  expect(toy.count('Palmo do pai')).toBe(0)
  await toy.close()
})

// ── V06 · A ordem dos giros ──────────────────────────────────────────────────────────────

test('V06 R1 (contraexemplo): a placa, os dois caminhos na ordem dos botões e o porquê', async () => {
  const item = round(6, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Caminho A, 1: Girar')
  expect(game.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  await game.texto('Não está')
  expect(game.said.at(-1)).toBe('Vamos testar. Faça os dois caminhos, na ordem dos botões.')
  await game.tap('Caminho A, 2: Espelhar')
  expect(game.said.at(-1)).toBe('Neste caminho, primeiro gira.')
  await game.tap('Caminho A, 1: Girar')
  expect(game.said.at(-1)).toBe('Girou um quarto de volta, como o ponteiro do relógio.')
  await game.tap('Caminho A, 2: Espelhar')
  expect(game.said.at(-1)).toBe('Caminho A: bico para baixo. Agora o outro caminho.')
  expect(game.container.textContent).toContain('Caminho A deu: bico para baixo')
  await game.tap('Caminho A, 1: Girar')
  expect(game.said.at(-1)).toBe('Caminho A já terminou.')
  await game.tap('Caminho B, 2: Girar')
  expect(game.said.at(-1)).toBe('Neste caminho, primeiro espelha.')
  await game.tap('Caminho B, 1: Espelhar')
  await game.tap('Caminho B, 2: Girar')
  expect(game.play<{ feitos: number[] }>().feitos).toEqual([2, 2])
  expect(game.container.textContent).toContain('Caminho B deu: bico para cima')
  expect(await game.conferir()).toMatchObject({ result: 'not_yet', marks: ['porque'] })
  await game.texto('A bota é que está torta')
  expect(await game.conferir()).toMatchObject({
    feedback: 'Com um círculo daria igual. A bota mostra para onde virou.',
  })
  await game.texto('Um caso deu diferente')
  expect(await game.conferir()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('V06 R1: “Vale sempre” devolve o engano e libera os caminhos', async () => {
  const item = round(6, 0)
  const game = await mount(item)
  await game.texto('Está certo')
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Faça os dois caminhos e compare.',
  })
  await game.tap('Caminho A, 1: Girar')
  expect(game.play<{ feitos: number[] }>().feitos).toEqual([1, 0])
  await game.close()
})

test('V06 R2 (vale sempre): 4 repetições fecham o quadrado; depois de 100, no começo', async () => {
  const item = round(6, 1)
  const game = await mount(item)
  game.noDots()
  expect(game.count('no começo', true)).toBe(0)
  await game.tap('Uma repetição')
  expect(game.said.at(-1)).toBe('1 repetição: andou 2 e virou.')
  await game.tap('Uma repetição')
  await game.tap('Uma repetição')
  expect(game.said.at(-1)).toBe('3 repetições. Ainda não voltou ao começo.')
  await game.tap('Uma repetição')
  expect(game.said.at(-1)).toBe('Voltou ao começo: 4 repetições fecham o quadrado.')
  expect(game.pedido()).toBe('Depois de 100 repetições, onde o robô está?')
  expect(game.count('Uma repetição')).toBe(0)
  await game.tap('do outro lado', 0, true)
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: '4 repetições voltam ao começo. 100 dá para repartir em quadrados inteiros?',
  })
  expect(game.container.textContent).toContain('4, 8, 12…')
  await game.tap('no começo', 0, true)
  expect(await game.conferir()).toMatchObject({
    result: 'passed',
    feedback: '4 repetições fecham o quadrado. 100 é 25 quadrados: volta ao começo!',
  })
  await game.close()
})

test('V06 R3: o cartão das botas e o brinquedo de Girar e Espelhar', async () => {
  const item = round(6, 2)
  expectCard(item, 2, 0, 'Essa é espelhar primeiro e girar depois: a ordem trocou.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('2: Espelhar')
  expect(toy.said.at(-1)).toBe('No cartão, primeiro gira.')
  await toy.tap('1: Girar')
  expect(toy.said.at(-1)).toBe(
    'Girou: o bico aponta para baixo e o cano para a direita. Agora espelhe.',
  )
  await toy.tap('2: Espelhar')
  expect(toy.said.at(-1)).toBe('Bico para baixo! Volte ao cartão e escolha.')
  expect(toy.play<{ passos: number }>().passos).toBe(2)
  await toy.close()
})

// ── V07 · Códigos sem repetir ────────────────────────────────────────────────────────────

test('V07 R1 (prova): montar e guardar os 12 códigos, os erros e o porquê', async () => {
  const item = round(7, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  const montar = async (codigo: string) => {
    await game.tap(`Ficha ${codigo[0]}`, 0, true)
    await game.tap(`Ficha ${codigo[1]}`, 0, true)
    await game.tap('Guardar', 0, true)
  }
  await game.tap('Ficha A', 0, true)
  await game.tap('Ficha B', 0, true)
  expect(game.count('Lugar 1: A')).toBe(1)
  await game.tap('Ficha C', 0, true)
  expect(game.said.at(-1)).toBe('Os dois lugares estão cheios. Toque num lugar para tirar a letra.')
  await game.tap('Lugar 2: B')
  await game.tap('Ficha C', 0, true)
  await game.tap('Guardar', 0, true)
  expect(game.said.at(-1)).toBe('Guardou AC. Já são 1.')
  await montar('AC')
  expect(game.said.at(-1)).toBe('Esse código já está na tabela.')
  await game.tap('Lugar 1: A')
  await game.tap('Lugar 2: C')
  await montar('BB')
  expect(game.said.at(-1)).toBe('Duas letras iguais não valem.')
  await game.tap('Lugar 1: B')
  await game.tap('Lugar 2: B')
  await game.tap('Achei todos', 0, true)
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda tem casa vazia na tabela.',
    marks: ['vazias'],
  })
  expect(game.container.querySelectorAll('.animate-pulse').length).toBe(11)
  for (const codigo of ['AB', 'AD', 'BA', 'BC', 'BD', 'CA', 'CB', 'CD', 'DA', 'DB', 'DC'])
    await montar(codigo)
  expect(game.play<{ tabela: string[] }>().tabela).toHaveLength(12)
  expect(await game.conferir()).toMatchObject({ result: 'not_yet', marks: ['porque'] })
  await game.texto('Porque tentei bastante')
  expect(await game.conferir()).toMatchObject({ feedback: 'A tabela é que prova: está cheia.' })
  await game.texto('4 letras na frente')
  expect(await game.conferir()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('V07 R2 (vale sempre): ligar as 6 duplas e escolher as duplas com 5 letras', async () => {
  const item = round(7, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Código AB', 0, true)
  await game.tap('Código AC', 0, true)
  expect(game.said.at(-1)).toBe('AB e AC são duplas diferentes: AB vai com BA.')
  await game.tap('AA: não vale', 0, true)
  expect(game.said.at(-1)).toBe('Essa casa não vale: não repete letra.')
  await game.tap('Código AB', 0, true)
  await game.tap('Código BA', 0, true)
  expect(game.said.at(-1)).toBe('AB e BA: a mesma dupla.')
  await game.tap('Código BA', 0, true)
  expect(game.said.at(-1)).toBe('BA já está ligado com AB.')
  expect(game.count('10', true)).toBe(0)
  for (const [a, b] of [
    ['AC', 'CA'],
    ['AD', 'DA'],
    ['BC', 'CB'],
    ['BD', 'DB'],
    ['CD', 'DC'],
  ] as const) {
    await game.tap(`Código ${a}`, 0, true)
    await game.tap(`Código ${b}`, 0, true)
  }
  expect(game.said.at(-1)).toBe('12 códigos, 6 duplas.')
  expect(game.pedido()).toBe(
    'Com 5 letras são 20 códigos. Quantas duplas, se a ordem não importar?',
  )
  await game.carta(20)
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: '20 são os códigos com ordem. Sem ordem, AB e BA são uma dupla só.',
  })
  await game.carta(10)
  expect(await game.conferir()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('V07 R3: o cartão dos códigos e o brinquedo das linhas da tabela 5 × 5', async () => {
  const item = round(7, 2)
  expectCard(item, 0, 1, 'Esse é sem ordem. Aqui AB e BA são diferentes.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Linha do A')
  expect(toy.said.at(-1)).toBe('A na frente: 4 códigos. Já são 4.')
  await toy.tap('Linha do A')
  expect(toy.said.at(-1)).toBe('A linha do A já está acesa.')
  for (const letra of ['B', 'C', 'D', 'E']) await toy.tap(`Linha do ${letra}`)
  expect(toy.said.at(-1)).toBe('Cinco linhas com 4 códigos: 20! Volte ao cartão e escolha.')
  await toy.close()
})

// ── V08 · Nivelar ou pegar a do meio ─────────────────────────────────────────────────────

test('V08 R1 (contraexemplo): nivelar, a planta que cresce, os dois botões e o porquê', async () => {
  const item = round(8, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  // Conferir com as torres desiguais: a mais alta pisca.
  await game.tap('Torre com 12 cubos')
  expect(game.said.at(-1)).toBe('Torre de 12. Agora toque na torre que recebe o cubo.')
  await game.tap('Torre com 5 cubos')
  expect(game.play<{ alturas: number[] }>().alturas).toEqual([7, 11, 6])
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda tem torre mais alta. Passe um cubo dela para a mais baixa.',
    marks: ['alta', 'torre-1'],
  })
  expect(game.container.querySelector('.animate-pulse')).not.toBeNull()
  for (const [de, para] of [
    [11, 6],
    [10, 7],
    [9, 7],
  ] as const) {
    await game.tap(`Torre com ${de} cubos`)
    await game.tap(`Torre com ${para} cubos`)
  }
  expect(game.play<{ alturas: number[] }>().alturas).toEqual([8, 8, 8])
  expect(game.said).toContain('Niveladas! A nivelada é 8. A do meio é 7.')
  await game.wait(20)
  expect(game.play<{ segunda: boolean }>().segunda).toBe(true)
  expect(game.said.at(-1)).toBe('Niveladas! A nivelada é 8. A do meio é 7.')
  expect(game.pedido()).toBe('A planta de 12 cresceu para 36. O que o Dedé diz vale sempre?')
  expect(game.count('Nivelar de novo')).toBe(0)
  await game.texto('Não vale')
  expect(game.said.at(-1)).toBe('Vamos ver. Toque em Nivelar de novo e em Pôr em ordem.')
  await game.tap('Nivelar de novo')
  expect(game.said.at(-1)).toBe(
    'Os 20 cubos de cima descem para as outras: 16 em cada. A nivelada pulou de 8 para 16.',
  )
  expect(game.container.textContent).toContain('8 → 16')
  await game.tap('Pôr em ordem')
  expect(game.container.textContent).toContain('a do meio')
  expect(await game.conferir()).toMatchObject({ result: 'not_yet', marks: ['porque'] })
  await game.texto('Porque 36 é muito grande')
  expect(await game.conferir()).toMatchObject({
    feedback: 'Ela é grande, e mesmo assim o meio não muda.',
  })
  await game.texto('A grande continua no fim da fila')
  expect(await game.conferir()).toMatchObject({
    result: 'passed',
    feedback: 'A nivelada pulou de 8 para 16. A do meio ficou 7!',
  })
  await game.close()
})

test('V08 R2 (de antes): +10 na maior duas vezes e a do meio com 115', async () => {
  const item = rodadaAntiga('a8.2')
  const game = await mount(item)
  game.noDots()
  expect(game.container.querySelector('[aria-label="Nivelada: 9"]')).not.toBeNull()
  await game.tap('+10 na maior')
  expect(game.said.at(-1)).toBe('A maior mede 25. A nivelada subiu para 11. Olhe a do meio.')
  await game.tap('+10 na maior')
  expect(game.said.at(-1)).toBe('A maior mede 35. A nivelada é 13 e a do meio continua 9.')
  expect(game.pedido()).toBe('Se a maior medir 115, quanto fica a do meio?')
  expect(game.container.querySelector('[aria-label="A do meio: 9"]')).not.toBeNull()
  await game.carta(29)
  expect(await game.conferir()).toMatchObject({
    result: 'not_yet',
    feedback: '29 seria a nivelada. A pergunta é a do meio.',
  })
  expect(game.container.querySelector('.animate-pulse')).not.toBeNull()
  await game.carta(115)
  expect(await game.conferir()).toMatchObject({ marks: ['coluna-4', 'carta-115'] })
  await game.carta(9)
  expect(await game.conferir()).toMatchObject({ result: 'passed' })
  // O material confere: a de 115 quebrada, a nivelada 29 e a do meio 9.
  expect(game.container.textContent).toContain('≈ 115')
  expect(game.container.querySelector('[aria-label="Nivelada: 29"]')).not.toBeNull()
  await game.close()
})

test('V08 R3 (de antes): o cartão das notas e o brinquedo da fila', async () => {
  const item = rodadaAntiga('a8.3')
  expectCard(item, 2, 0, '15 é a nivelada, não a do meio.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  const por = async (nota: number, lugar: number) => {
    await toy.tap(`Nota ${nota}`, 0, true)
    await toy.tap(`Lugar ${lugar}`)
  }
  await por(6, 1)
  await por(8, 2)
  await por(12, 3)
  await por(10, 4)
  await por(39, 5)
  expect(toy.said.at(-1)).toBe('Ainda não está em ordem: da menor para a maior.')
  // Fora de ordem, tocar no lugar pega a nota; troca o 12 e o 10.
  await toy.tap('Lugar 3')
  await toy.tap('Lugar 4')
  expect(toy.said.at(-1)).toBe('Em ordem! Agora toque no lugar do meio.')
  await toy.tap('Lugar 4')
  expect(toy.said.at(-1)).toBe('Esse não é o do meio. Conte: são cinco notas.')
  await toy.tap('Lugar 3')
  expect(toy.said.at(-1)).toBe('6, 8, 10, 12, 39: a do meio é 10. Volte ao cartão e escolha.')
  await toy.close()
})

// ── Celular em pé ────────────────────────────────────────────────────────────────────────

test('no celular em pé, as 12 rodadas desenham o retrato do protótipo e jogam com toques', async () => {
  const largura = window.innerWidth
  Object.defineProperty(window, 'innerWidth', { value: 390, configurable: true })
  try {
    for (const number of [5, 6, 7, 8])
      for (const index of [0, 1, 2]) {
        // As rodadas 2 e 3 do jogo 8 agora são quadros do conteúdo do ano; aqui vale a peça de antes.
        const item =
          number === 8 && index ? rodadaAntiga(index === 1 ? 'a8.2' : 'a8.3') : round(number, index)
        const game = await mount(item, index === 2 ? 'toy' : 'play')
        game.noDots()
        expect(game.buttons().length).toBeGreaterThan(0)
        // O palco em pé tem a largura do protótipo do celular.
        expect(game.container.querySelector('[style*="width: 366px"]')).not.toBeNull()
        await game.close()
        if (index === 2) expect(exploradorCardFigure(item.config)).not.toBeNull()
      }
    // V05 R1 em pé: a placa, as trilhas em pé e o porquê empilhado.
    const game = await mount(round(5, 0))
    await game.texto('Não está')
    for (let i = 0; i < 12; i++) await game.tap('Caixa de peças de 10')
    for (let i = 0; i < 8; i++) await game.tap('Caixa de peças de 15')
    expect(await game.conferir()).toMatchObject({ marks: ['porque'] })
    await game.texto('Peça maior cobre mais')
    expect(await game.conferir()).toMatchObject({ result: 'passed' })
    await game.close()
  } finally {
    Object.defineProperty(window, 'innerWidth', { value: largura, configurable: true })
  }
})
