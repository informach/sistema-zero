import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_V3_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-v3'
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
  const item = EXPLORADOR_V3_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const explanation = (item: FaiscaCatalogRound) =>
  (item.solution as Readonly<{ explanation: string }>).explanation
const espera = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label` ou um seletor). */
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
  const click = async (found: HTMLButtonElement | undefined, nome: string) => {
    if (!found) throw new Error(`Botão ausente: ${nome}`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${nome}`)
    await act(async () => found.click())
  }
  /** Toca `times` vezes no botão com esse rótulo inteiro (o `aria-label` ou, sem ele, o texto). */
  const tap = async (label: string, times = 1) => {
    for (let k = 0; k < times; k++)
      await click(
        buttons().find(
          (element) =>
            (element.getAttribute('aria-label') ?? element.textContent?.trim()) === label,
        ),
        label,
      )
  }
  /** Toca no botão do seletor (as esquinas e os lugares de furo têm `data-*`). */
  const tapSel = async (selector: string) =>
    click(container.querySelector<HTMLButtonElement>(selector) ?? undefined, selector)
  const wait = async (ms: number) => act(async () => espera(ms))
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  /** Confere como o palco: avalia e põe as marcas da conferência na tela. */
  const confere = async () => {
    const result = evaluate()
    await mark(result.marks ?? [])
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
    buttons,
    tap,
    tapSel,
    wait,
    said,
    state: () => state,
    evaluate,
    mark,
    confere,
    close,
    noDots,
  }
}

const enabled = (buttons: HTMLButtonElement[]) =>
  buttons.filter((button) => !button.disabled && !button.closest('fieldset:disabled'))

/** O cartão: a figura própria, a letra certa passa e a errada devolve o porquê. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, why: string) {
  expect(exploradorCardFigure(item.config)).toBeTruthy()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
}

/** Parado (a figura do cartão sem figura própria), nada se toca. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

// ── V09 · O triplo e a troca ─────────────────────────────────────────────────────────────

test('V09 R1: “Vale sempre” leva ao 4; o caso que não dá e depois o 5', async () => {
  const item = round(9, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeFalsy()
  await game.tap('Pôr uma figurinha no pote da Debinha')
  expect(game.said.at(-1)).toBe('Primeiro diga: vale sempre ou não vale?')
  expect(game.state().play).toMatchObject({ n: 2 })
  await game.tap('Vale sempre')
  expect(game.state().play).toMatchObject({ veredito: 'certo', n: 4 })
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Ponha 4 no pote da Debinha e passe 5.',
  })
  await game.tap('Passar 5')
  expect(game.state().play).toMatchObject({ passou: true, achados: ['4'] })
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: '4 e 12: passando 5, ficam 9 e 7. Não ficaram iguais! Com quantas fica igual?',
  })
  // As duas figurinhas a mais (e os números) piscam; o caso vai para os achados.
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBe(4)
  expect(game.container.querySelector('[aria-label="4 e 12 ficam 9 e 7"]')).not.toBeNull()
  await game.tap('Desfazer')
  await game.tap('Passar 5')
  expect(game.said.at(-1)).toBe(
    '4 e 12: passando 5, ficam 9 e 7. Esse caso você já tem. Com quantas fica igual?',
  )
  expect(game.state().play).toMatchObject({ achados: ['4'] })
  await game.tap('Pôr uma figurinha no pote da Debinha')
  expect(game.state().play).toMatchObject({ n: 5, passou: false })
  await game.tap('Passar 5')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('V09 R1: “Não vale” libera; com 1 o Dedé só tem 3', async () => {
  const item = round(9, 0)
  const game = await mount(item)
  await game.tap('Não vale')
  expect(game.said.at(-1)).toBe(
    'Então mostre um caso que não dá. Mude o pote da Debinha e passe 5.',
  )
  await game.tap('Tirar uma figurinha do pote da Debinha')
  await game.tap('Passar 5')
  expect(game.said.at(-1)).toBe('O Dedé só tem 3: não dá para passar 5.')
  expect(game.state().play).toMatchObject({ n: 1, passou: false })
  await game.close()
})

test('V09 R2: passa uma barra; a Debinha (6) e o Dedé (18)', async () => {
  const item = round(9, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Barra da Debinha')
  expect(game.said.at(-1)).toBe('Essa é a barra da Debinha. Toque numa barra do Dedé.')
  await game.tap('Barra do Dedé: toque para passar para a Debinha')
  expect(game.said.at(-1)).toBe(
    'Ficaram 2 e 2! Passar uma barra deixa iguais. Então o que passou é do tamanho da barra.',
  )
  expect(game.state().play).toMatchObject({ barra: 1 })
  await game.tap('12')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: '12 é o que cada um fica no fim.',
  })
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBe(2)
  await game.tap('6')
  expect(game.said.at(-1)).toBe('A barra vale 6!')
  expect(game.pedido()).toBe('E o Dedé, quantas tinha?')
  await game.tap('9')
  expect(game.evaluate()).toMatchObject({ feedback: 'O Dedé tem 3 barras de 6.' })
  await game.tap('18')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('V09 R3: o cartão (6) e o brinquedo dos potes com Passar 2', async () => {
  const item = round(9, 2)
  expectCard(item, 2, 0, '2 é o menor: a barra vale 2.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(toy.buttons().some((b) => b.textContent?.trim() === 'Vale sempre')).toBe(false)
  await toy.tap('Passar 2')
  expect(toy.said.at(-1)).toBe(
    '1 e 3: passando 2, ficam 3 e 1. Não ficaram iguais! Mude o pote da Debinha.',
  )
  await toy.tap('Pôr uma figurinha no pote da Debinha')
  await toy.tap('Passar 2')
  expect(toy.said.at(-1)).toBe('2 e 6: passando 2, ficam 4 e 4. Volte ao cartão e escolha.')
  await toy.close()
})

// ── V10 · Caminhos que passam pela praça ─────────────────────────────────────────────────

/** Desenha um caminho tocando nas ruas (C sobe, D vai para a direita). */
async function ruas(game: Awaited<ReturnType<typeof mount>>, codigo: string) {
  let i = 0
  let j = 0
  for (const passo of codigo) {
    const [a, b] = passo === 'C' ? [i, j + 1] : [i + 1, j]
    await game.tapSel(`[data-rua="${i},${j}-${a},${b}"]`)
    i = a
    j = b
  }
}

test('V10 R1: os 4 caminhos pela praça no álbum e o porquê', async () => {
  const item = round(10, 0)
  const game = await mount(item)
  game.noDots()
  await game.tapSel('[data-esquina="1,1"]')
  expect(game.said.at(-1)).toBe('Continue da ponta do caminho, uma rua de cada vez.')
  await ruas(game, 'CCDD')
  expect(game.said.at(-1)).toBe('Esse caminho não passa pela praça.')
  expect(game.state().play).toMatchObject({ rota: '', achados: [] })
  await game.wait(1400)
  await ruas(game, 'CDDC')
  expect(game.said.at(-1)).toBe('No álbum! Já são 1. Ache outro.')
  await ruas(game, 'CDDC')
  expect(game.said.at(-1)).toBe('Esse você já tem.')
  await game.wait(1400)
  await game.tap('Achei todos')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'O álbum ainda tem lugar vazio.',
  })
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBe(3)
  // Desenhar tocando nas esquinas também vale.
  for (const esquina of ['0,1', '1,1', '1,2', '2,2'])
    await game.tapSel(`[data-esquina="${esquina}"]`)
  await ruas(game, 'DCDC')
  await ruas(game, 'DCCD')
  expect(game.state().play).toMatchObject({ achados: ['CDDC', 'CDCD', 'DCDC', 'DCCD'] })
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Por que são 4?',
    marks: ['porque'],
  })
  await game.tap('12 + 2')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Somar não: cada começo vai com cada fim.',
  })
  expect(game.container.querySelectorAll('.fg-wrong').length).toBe(1)
  await game.tap('22 jeitos até a praça; 2 depois de cada')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Cada jeito de chegar combina com cada jeito de sair: 2 e 2 dão 4.',
  })
  await game.close()
})

test('V10 R2: soma pelas esquinas até o 15 e escolhe os que evitam (7)', async () => {
  const item = round(10, 1)
  const game = await mount(item)
  game.noDots()
  await game.tapSel('[data-esquina="2,2"]')
  expect(game.said.at(-1)).toBe('Primeiro as esquinas de baixo e da esquerda.')
  for (const esquina of ['1,1', '2,1', '3,1', '4,1', '1,2', '2,2', '3,2'])
    await game.tapSel(`[data-esquina="${esquina}"]`)
  expect(game.said.at(-1)).toBe('6 mais 4: 10.')
  await game.tapSel('[data-esquina="4,2"]')
  expect(game.said.at(-1)).toBe('Na escola chegam 15 caminhos ao todo.')
  expect(game.pedido()).toBe(
    'Até a praça chegam 4. Da praça até a escola há 2 jeitos. Quantos caminhos evitam a praça?',
  )
  await game.tap('15')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: '15 são todos os caminhos.',
  })
  await game.tap('7')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('V10 R3: o cartão (6) e o brinquedo com “Só pela praça”', async () => {
  const item = round(10, 2)
  expectCard(item, 0, 1, '10 são todos os caminhos.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Só pela praça')
  expect(toy.container.querySelector('[data-esquina="3,0"]')).toBeNull()
  for (const esquina of ['1,1', '2,1', '2,2', '3,1', '3,2'])
    await toy.tapSel(`[data-esquina="${esquina}"]`)
  expect(toy.said.at(-1)).toBe('Pela praça, 6 caminhos! Volte ao cartão e escolha.')
  await toy.close()
})

// ── V11 · Metade do retângulo ────────────────────────────────────────────────────────────

test('V11 R1: conta, corta na diagonal, vira, escolhe 6 e o porquê', async () => {
  const item = round(11, 0)
  const game = await mount(item)
  game.noDots()
  await game.tap('Retângulo: toque para contar os quadradinhos', 12)
  expect(game.said.at(-1)).toBe('12 quadradinhos no retângulo! Agora corte na diagonal.')
  await game.tap('Cortar na diagonal')
  expect(game.said.at(-1)).toBe(
    'Dois triângulos! Ponha o de cima sobre o outro: arraste ou toque em Virar.',
  )
  await game.tap('Triângulo de cima: arraste ou toque para virar sobre o outro')
  expect(game.said.at(-1)).toBe('Encaixou certinho!')
  expect(game.pedido()).toBe('Quantos quadradinhos de área tem um triângulo?')
  expect(game.state().play).toMatchObject({ cortou: true, virou: [true, false] })
  await game.tap('7')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Os pedaços cortados juntam: dá 6.',
  })
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBe(1)
  await game.tap('6')
  expect(await game.confere()).toMatchObject({ feedback: 'Por que é a metade?', marks: ['porque'] })
  // O número do cartão vem antes do texto (o rótulo do botão é o texto inteiro).
  await game.tap('1Porque o triângulo tem 3 lados')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Não é o número de lados. É que dois iguais fecham o retângulo.',
  })
  await game.tap('3Dois triângulos iguais formam o retângulo')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Dois iguais fazem o retângulo de 12: cada um tem 6.',
  })
  await game.close()
})

test('V11 R2 (de antes): “Não vale”, corta na linha da ponta, vira os dois e escolhe 6', async () => {
  const item = rodadaAntiga('a11.2')
  const game = await mount(item)
  game.noDots()
  await game.tap('Retângulo com o triângulo torto')
  expect(game.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  await game.tap('Não está')
  expect(game.said.at(-1)).toBe('Então prove: corte o retângulo na linha da ponta.')
  await game.tap('Cortar na linha da ponta')
  await game.tap('Retângulo da esquerda: virar o pedaço de fora')
  expect(game.said.at(-1)).toBe('Encaixou: o pedaço de fora cobre o de dentro. Vire o outro.')
  await game.tap('Retângulo da esquerda: virar o pedaço de fora')
  expect(game.said.at(-1)).toBe('Esse pedaço já virou.')
  await game.tap('Retângulo da direita: virar o pedaço de fora')
  expect(game.said.at(-1)).toBe('Os dois encaixaram!')
  expect(game.pedido()).toBe('Qual é a área do triângulo torto?')
  await game.tap('9')
  expect(await game.confere()).toMatchObject({ feedback: '9 é só o retângulo da direita.' })
  expect(game.container.querySelectorAll('.fg-m3-pisca').length).toBe(2)
  await game.tap('6')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('V11 R2 (de antes): “Vale sempre” devolve o engano do Dedé', async () => {
  const item = rodadaAntiga('a11.2')
  const game = await mount(item)
  await game.tap('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso! Agora mostre: corte o retângulo na linha da ponta.',
  })
  expect(
    game.buttons().some((b) => b.getAttribute('aria-label') === 'Cortar na linha da ponta'),
  ).toBe(true)
  await game.close()
})

test('V11 R3 (de antes): o cartão (10) e o brinquedo do 5 × 4', async () => {
  const item = rodadaAntiga('a11.3')
  expectCard(item, 2, 0, 'Esse é o retângulo inteiro.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Cortar na linha da ponta')
  await toy.tap('Retângulo da esquerda: virar o pedaço de fora')
  await toy.tap('Retângulo da direita: virar o pedaço de fora')
  expect(toy.said.at(-1)).toBe('Metade de 20: 10! Volte ao cartão e escolha.')
  await toy.close()
})

// ── V12 · Toques e intervalos ────────────────────────────────────────────────────────────

test('V12 R1: “Vale sempre”, 7 toques, a carta 18 e o porquê', async () => {
  const item = round(12, 0)
  const game = await mount(item)
  game.noDots()
  const sino = 'Sino: toque para o sinal tocar'
  await game.tap(sino)
  expect(game.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  expect(game.state().play).toMatchObject({ n: 0 })
  await game.tap('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Toque o sino 7 vezes.',
  })
  await game.tap(sino)
  expect(game.said.at(-1)).toBe('Primeiro toque! Toque de novo.')
  await game.tap(sino)
  expect(game.said.at(-1)).toBe('2 toques, 1 intervalo.')
  await game.tap(sino, 5)
  expect(game.said.at(-1)).toBe('7 toques!')
  expect(game.pedido()).toBe('Quanto tempo passa do primeiro ao último toque?')
  expect(game.container.querySelectorAll('[aria-label="Intervalo de 3 segundos"]')).toHaveLength(6)
  await game.tap(sino)
  expect(game.said.at(-1)).toBe('O sinal toca só 7 vezes.')
  await game.tap('21')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse é o do Dedé: ele contou um intervalo a mais.',
  })
  expect(game.container.querySelectorAll('.fg-m3-pisca')).toHaveLength(6)
  await game.tap('18')
  expect(await game.confere()).toMatchObject({
    feedback: 'Por que não é 7 vezes 3?',
    marks: ['porque'],
  })
  await game.tap('3Porque 3 segundos é pouco')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com 10 segundos também seriam 6 intervalos.',
  })
  await game.tap('1Entre 7 toques há 6 intervalos')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Seis intervalos de 3 segundos: 18.',
  })
  await game.close()
})

test('V12 R2: a tabela, os 100 toques e 8 toques de 4 em 4 segundos', async () => {
  const item = round(12, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('2 toques')
  expect(game.said.at(-1)).toBe('2 toques, 1 intervalo.')
  await game.tap('3 toques')
  await game.tap('4 toques')
  expect(game.container.querySelectorAll('[aria-label="Intervalo"]')).toHaveLength(3)
  await game.tap('5 toques')
  expect(game.said.at(-1)).toBe('5 toques, 4 intervalos.')
  expect(game.pedido()).toBe('E com 100 toques, quantos intervalos?')
  await game.tap('100')
  expect(await game.confere()).toMatchObject({
    result: 'not_yet',
    feedback: 'Olhe a tabela: os intervalos são sempre um a menos.',
  })
  expect(game.container.querySelectorAll('.fg-m3-pisca')).toHaveLength(4)
  await game.tap('99')
  expect(game.said.at(-1)).toBe('Sempre um a menos: 99!')
  expect(game.pedido()).toBe(
    'Um sinal toca 8 vezes, de 4 em 4 segundos. Quanto tempo passa do primeiro ao último toque?',
  )
  await game.tap('32')
  expect(game.evaluate()).toMatchObject({ feedback: '8 × 4 conta um intervalo a mais.' })
  await game.tap('28')
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: explanation(item) })
  await game.close()
})

test('V12 R3: o cartão (24) e o brinquedo do sino', async () => {
  const item = round(12, 2)
  expectCard(item, 1, 0, '5 × 6 conta um intervalo a mais: entre 5 toques há 4.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Sino: toque para o sinal tocar', 5)
  expect(toy.said.at(-1)).toBe('4 intervalos de 6 segundos: 24! Volte ao cartão e escolha.')
  await toy.close()
})
