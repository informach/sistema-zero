import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_V5_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-v5'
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
  const item = EXPLORADOR_V5_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label` ou pelo texto). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  const disabled = false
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
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const tap = async (label: string, nth = 0) =>
    press(
      buttons().filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))[
        nth
      ],
      label,
    )
  /** Os botões sem rótulo próprio (a placa e os cartões do porquê): pelo texto. */
  const tapText = async (text: string) =>
    press(
      buttons().find((element) => (element.textContent ?? '').includes(text)),
      text,
    )
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  /** A tela depois da conferência: as marcas que ela devolveu. */
  const mark = async (next: readonly string[] | undefined) => {
    marks = new Set(next ?? [])
    await act(async () => render())
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const wrong = () => container.querySelectorAll('.fg-wrong').length
  const has = (label: string) => container.querySelector(`[aria-label="${label}"]`) !== null
  /** Nenhum número como bolinha (o Explorador lê algarismos). */
  const noDots = () =>
    expect(container.querySelectorAll('.rounded-full.bg-current')).toHaveLength(0)
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    tapText,
    said,
    state: () => state,
    evaluate,
    mark,
    close,
    wrong,
    has,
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

// ── V17 · Dias e datas ───────────────────────────────────────────────────────────────────

test('V17 R1: “Vale sempre” diz o engano; o sapinho pula do 28 de abril ao 3 de maio; 5 e o porquê', async () => {
  const item = round(17, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  // Antes da placa, o sapinho não pula (a placa cobre o botão de pular).
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === 'Pular um dia')).toBe(false)
  await game.tap('29 de abril')
  expect(game.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  expect(game.state().play).toMatchObject({ pulos: 0 })
  expect(game.has('28 de abril, partida')).toBe(true)
  expect(game.has('3 de maio, chegada')).toBe(true)
  await game.tapText('Está certo')
  expect(game.state().play).toMatchObject({ veredito: 'certo' })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso! Agora mostre: pule de dia em dia até a chegada.',
  })
  expect(game.buttons().some((b) => b.textContent === 'Não vale')).toBe(false)
  // Pulo fora de ordem: explica e acende o dia seguinte.
  await game.tap('1 de maio')
  expect(game.said.at(-1)).toBe('Pule para o dia seguinte.')
  expect(game.state().play).toMatchObject({ pulos: 0 })
  expect(game.container.querySelector('[aria-label="29 de abril"].fg-wrong')).not.toBeNull()
  await game.tap('28 de abril')
  expect(game.said.at(-1)).toBe('O sapinho está aqui. Pule para o dia seguinte.')
  await game.tap('29 de abril')
  expect(game.state().play).toMatchObject({ pulos: 1 })
  expect(game.said.at(-1)).toBe('Pulo 1.')
  await game.tap('Pular um dia')
  await game.tap('Pular um dia')
  expect(game.said.at(-1)).toBe('Abril acabou no 30. Agora é 1º de maio! Pulo 3.')
  expect(game.buttons().some((b) => (b.getAttribute('aria-label') ?? '').startsWith('Carta'))).toBe(
    false,
  )
  await game.tap('Pular um dia')
  await game.tap('Pular um dia')
  expect(game.said.at(-1)).toBe('Pulo 5. Chegou no 3 de maio!')
  expect(game.pedido()).toBe('Quantos dias se passaram?')
  expect(game.has('2 de maio, pulo 4')).toBe(true)
  expect(game.has('3 de maio, chegada, pulo 5')).toBe(true)
  expect(game.container.querySelectorAll('svg path[stroke="#2e9d57"]')).toHaveLength(7)
  await game.tap('Pular um dia')
  expect(game.said.at(-1)).toBe('Passou da chegada.')
  await game.tap('4 de maio')
  expect(game.said.at(-1)).toBe('Passou da chegada.')
  expect(game.state().play).toMatchObject({ pulos: 5 })
  // As cartas: 6 é o do Dedé (as 6 datas acendem, o contador treme).
  await game.tap('Carta 6')
  const seis = game.evaluate()
  expect(seis).toMatchObject({
    result: 'not_yet',
    feedback: 'Seis são as datas. Conte os pulos de uma para a outra.',
    marks: ['carta-6', 'datas'],
  })
  await game.mark(seis.marks)
  expect(game.wrong()).toBe(8)
  await game.tap('Carta 4')
  const quatro = game.evaluate()
  expect(quatro).toMatchObject({ feedback: 'Faltou um pulo: do 2 para o 3.' })
  await game.mark(quatro.marks)
  expect(game.container.querySelector('[aria-label^="3 de maio"].fg-wrong')).not.toBeNull()
  // O 5 abre o porquê.
  await game.tap('Carta 5')
  const cinco = game.evaluate()
  expect(cinco).toMatchObject({ result: 'not_yet', marks: ['porque'] })
  await game.mark(cinco.marks)
  expect(game.pedido()).toBe('Por que 6 datas e só 5 dias?')
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === 'Pular um dia')).toBe(false)
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === 'Carta 5')).toBe(false)
  await game.tapText('Porque abril tem 31 dias')
  expect(game.state().play).toMatchObject({ porque: 0 })
  const errado = game.evaluate()
  expect(errado).toMatchObject({
    result: 'not_yet',
    feedback: 'Abril tem 30. Olhe o calendário.',
    marks: ['porque', 'porque-0'],
  })
  await game.mark(errado.marks)
  expect(game.container.querySelector('[aria-label^="30 de abril"].fg-wrong')).not.toBeNull()
  await game.tapText('O 28 é a partida')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Seis datas, cinco pulos. Os dias que passam são os pulos!',
  })
  await game.close()
})

test('V17 R1: “Não vale” só libera o calendário', async () => {
  const game = await mount(round(17, 0))
  await game.tapText('Não está')
  expect(game.state().play).toMatchObject({ veredito: 'errado' })
  expect(game.said.at(-1)).toBe('Vamos ver. Pule de dia em dia, da partida até a chegada.')
  expect(game.evaluate()).toMatchObject({
    feedback: 'Pule de dia em dia até a chegada, no 3 de maio.',
  })
  for (let i = 0; i < 5; i++) await game.tap('Pular um dia')
  await game.tap('Carta 7')
  const sete = game.evaluate()
  expect(sete).toMatchObject({ feedback: 'Passou da chegada: pare no 3.' })
  await game.mark(sete.marks)
  expect(game.container.querySelector('[aria-label^="3 de maio"].fg-wrong')).not.toBeNull()
  await game.close()
})

test('V17 R2: a reta pula até o fim de maio e depois até a chegada; 8 passa', async () => {
  const game = await mount(round(17, 1))
  game.noDots()
  expect(game.has('27 de maio, partida')).toBe(true)
  expect(game.has('4 de junho, chegada')).toBe(true)
  await game.tap('Pular até o fim do mês')
  expect(game.said.at(-1)).toBe('Do 27 ao 31: 4 dias. Maio acabou!')
  expect(game.pedido()).toBe('Agora pule até a chegada.')
  expect(game.container.textContent).toContain('4 dias')
  expect(game.state().play).toMatchObject({ etapa: 1 })
  await game.tap('Pular até a chegada')
  expect(game.said.at(-1)).toBe('Do 31 de maio ao 4 de junho: mais 4 dias.')
  expect(game.pedido()).toBe('Quantos dias se passaram, do 27 de maio até o 4 de junho?')
  expect(game.state().play).toMatchObject({ etapa: 2 })
  await game.tap('Carta 9')
  const nove = game.evaluate()
  expect(nove).toMatchObject({
    result: 'not_yet',
    feedback: 'Nove são as datas. Conte os pulos de uma para a outra.',
  })
  await game.mark(nove.marks)
  expect(game.wrong()).toBe(10)
  await game.tap('Carta 7')
  const sete = game.evaluate()
  expect(sete).toMatchObject({ feedback: 'Faltou um pulo: maio tem 31.' })
  await game.mark(sete.marks)
  expect(game.container.querySelector('[aria-label="31 de maio"].fg-wrong')).not.toBeNull()
  await game.tap('Carta 23')
  const vinte = game.evaluate()
  expect(vinte).toMatchObject({ feedback: 'Fez 27 − 4: o mês virou.', marks: ['carta-23', 'mes'] })
  await game.mark(vinte.marks)
  expect(game.wrong()).toBe(4)
  await game.tap('Carta 8')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: '4 até o fim de maio, mais 4: 8 dias. Vale para qualquer virada de mês!',
  })
  await game.close()
})

test('V17 R3: o cartão (3) e o calendário do brinquedo, do 29 de abril ao 2 de maio', async () => {
  const item = round(17, 2)
  expectCard(item, 1, 0, '4 são as datas: 29, 30, 1 e 2. Os dias são os pulos.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(toy.container.textContent).toContain('partida: 29 de abril')
  expect(toy.container.textContent).toContain('chegada: 2 de maio')
  expect(toy.container.textContent).not.toContain('Vale sempre')
  await toy.tap('2 de maio')
  expect(toy.said.at(-1)).toBe('Pule para o dia seguinte.')
  await toy.tap('Pular um dia')
  await toy.tap('Pular um dia')
  expect(toy.said.at(-1)).toBe('Abril acabou no 30. Agora é 1º de maio! Pulo 2.')
  await toy.tap('Pular um dia')
  expect(toy.state().play).toMatchObject({ pulos: 3 })
  expect(toy.said.at(-1)).toBe('Três pulos: 30, 1 e 2! Volte ao cartão e escolha.')
  expect(toy.container.textContent).not.toContain('Quantos dias se passaram?')
  await toy.close()
})

// ── V18 · Ninguém tem contorno menor ─────────────────────────────────────────────────────

test('V18 R1: os três retângulos de 18 no álbum, “Achei todos” e o porquê', async () => {
  const item = round(18, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  expect(game.container.textContent).toContain('A Debinha achou o 3 por 6')
  expect(game.container.textContent).toContain('Contorno: 38 palitos')
  await game.tap('Largura menos um')
  expect(game.said.at(-1)).toBe('A menor largura é 1.')
  await game.tap('Largura mais um')
  await game.tap('Largura mais um')
  expect(game.said.at(-1)).toBe('3 por 6: contorno de 18 palitos.')
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Guardou o 3 por 6: contorno 18 palitos.')
  expect(game.state().play).toMatchObject({ album: ['3x6'] })
  // O erro típico: achar o da Debinha e dizer que achou todos.
  await game.tap('Achei todos')
  expect(game.state().play).toMatchObject({ achei: true })
  const falta = game.evaluate()
  expect(falta).toMatchObject({
    result: 'not_yet',
    feedback: 'Falta largura: tente 1, 2, 3…',
    marks: ['album'],
  })
  await game.mark(falta.marks)
  expect(game.wrong()).toBe(2)
  await game.tap('Largura mais um')
  expect(game.said.at(-1)).toBe('Largura 4. Não fecha: sobra quadradinho.')
  expect(game.container.textContent).toContain('Não fecha: sobra quadradinho')
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Não fecha: sobra quadradinho.')
  expect(game.wrong()).toBe(2)
  await game.tap('Largura mais um')
  await game.tap('Largura mais um')
  await game.tap('Guardar no álbum')
  expect(game.said.at(-1)).toBe('Esse é o 3 por 6 deitado: é o mesmo.')
  expect(
    game.container.querySelector('[aria-label="Retângulo 3 por 6, contorno 18"].fg-wrong'),
  ).not.toBeNull()
  expect(game.state().play).toMatchObject({ album: ['3x6'] })
  for (let i = 0; i < 5; i++) await game.tap('Largura menos um')
  await game.tap('Guardar no álbum')
  await game.tap('Largura mais um')
  await game.tap('Guardar no álbum')
  expect(game.state().play).toMatchObject({ album: ['3x6', '1x18', '2x9'] })
  expect(game.container.textContent).toContain('No álbum: 3 retângulos')
  await game.tap('Retângulo 1 por 18')
  expect(game.said.at(-1)).toBe('1 por 18: contorno 38 palitos.')
  await game.tap('Achei todos')
  const todos = game.evaluate()
  expect(todos).toMatchObject({
    result: 'not_yet',
    feedback: 'Contornos 38, 22 e 18. Como saber que 18 é o menor?',
    marks: ['porque'],
  })
  await game.mark(todos.marks)
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === 'Achei todos')).toBe(false)
  await game.tapText('Achar um com 18 já prova')
  const errado = game.evaluate()
  expect(errado).toMatchObject({ feedback: 'Achar um não prova. Precisa ver todos.' })
  await game.mark(errado.marks)
  expect(game.wrong()).toBe(1)
  await game.tapText('Testei 1, 2 e 3.')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback:
      'Os contornos são 38, 22 e 18. As larguras 4 e 5 não fecham, e a 6 repete o 3 por 6. O menor é 18!',
  })
  await game.close()
})

test('V18 R2: “Vale sempre” diz o engano; o do canto deixa o contorno em 14 e abre o porquê', async () => {
  const game = await mount(round(18, 1))
  game.noDots()
  await game.tap('Quadradinho 1 da coluna 1')
  expect(game.said.at(-1)).toBe('Primeiro diga: vale sempre ou não vale?')
  expect(game.state().play).toMatchObject({ tirado: null })
  await game.tapText('Vale sempre')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Tire um quadradinho do canto.',
  })
  expect(game.has('Contorno: 14 palitos')).toBe(true)
  await game.tap('Quadradinho 2 da coluna 2, do meio')
  expect(game.said.at(-1)).toBe('Esse fica no meio: tire um da borda.')
  expect(game.wrong()).toBe(1)
  expect(game.state().play).toMatchObject({ tirado: null })
  // O do meio da borda: sai 1 palito e entram 3.
  await game.tap('Quadradinho 1 da coluna 2')
  expect(game.state().play).toMatchObject({ tirado: 1 })
  const subiu = game.evaluate()
  expect(subiu).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse aumentou para 16! Tente um do canto.',
    marks: ['contorno'],
  })
  await game.mark(subiu.marks)
  expect(game.has('Contorno: 16 palitos')).toBe(true)
  expect(game.wrong()).toBe(1)
  await game.tap('Desfazer')
  expect(game.said.at(-1)).toBe('Voltou o 3 por 4: contorno 14.')
  expect(game.state().play).toMatchObject({ tirado: null })
  await game.tap('Quadradinho 1 da coluna 2')
  await game.tap('Lugar do quadradinho tirado')
  expect(game.state().play).toMatchObject({ tirado: null })
  await game.tap('Quadradinho 4 da coluna 3')
  const canto = game.evaluate()
  expect(canto).toMatchObject({
    result: 'not_yet',
    feedback: 'Tirou um, e o contorno ficou 14! Por que o contorno não mudou?',
    marks: ['porque'],
  })
  await game.mark(canto.marks)
  expect(game.has('Contorno: 14 palitos')).toBe(true)
  expect(game.buttons().some((b) => b.getAttribute('aria-label') === 'Desfazer')).toBe(false)
  await game.tap('Quadradinho 1 da coluna 1')
  expect(game.said.at(-1)).toBe('Escolha o porquê.')
  await game.tapText('Porque o quadradinho era pequeno')
  const errado = game.evaluate()
  expect(errado).toMatchObject({ feedback: 'Todos são do mesmo tamanho. Conte os palitos.' })
  await game.mark(errado.marks)
  expect(game.wrong()).toBe(1)
  await game.tapText('Saíram 2 palitos e entraram 2')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: "No canto saem dois palitos e entram dois. Um caso derruba o 'sempre'!",
  })
  await game.close()
})

test('V18 R2: “Não vale” só libera a malha', async () => {
  const game = await mount(round(18, 1))
  await game.tapText('Não vale')
  expect(game.state().play).toMatchObject({ veredito: 'errado' })
  expect(game.said.at(-1)).toBe('Então teste: tire um quadradinho da borda e conte o contorno.')
  expect(game.pedido()).toBe('Tire um quadradinho da borda e conte o contorno. Ele diminui sempre?')
  await game.tap('Quadradinho 1 da coluna 1')
  expect(game.evaluate()).toMatchObject({ marks: ['porque'] })
  await game.close()
})

test('V18 R3: o cartão e o álbum do brinquedo com 24 quadradinhos', async () => {
  const item = round(18, 2)
  expectCard(item, 2, 0, 'Contou deitado e em pé como diferentes.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(toy.buttons().some((b) => b.getAttribute('aria-label') === 'Achei todos')).toBe(false)
  await toy.tap('Guardar no álbum')
  for (let i = 0; i < 3; i++) await toy.tap('Largura mais um')
  await toy.tap('Guardar no álbum')
  expect(toy.state().play).toMatchObject({ album: ['1x24', '4x6'] })
  for (let i = 0; i < 2; i++) await toy.tap('Largura mais um')
  await toy.tap('Guardar no álbum')
  expect(toy.said.at(-1)).toBe('Esse é o 4 por 6 deitado: é o mesmo.')
  await toy.tap('Largura menos um')
  await toy.tap('Guardar no álbum')
  expect(toy.said.at(-1)).toBe('Não fecha: sobra quadradinho.')
  for (let i = 0; i < 3; i++) await toy.tap('Largura menos um')
  await toy.tap('Guardar no álbum')
  await toy.tap('Largura mais um')
  await toy.tap('Guardar no álbum')
  expect(toy.state().play).toMatchObject({ album: ['1x24', '4x6', '2x12', '3x8'] })
  expect(toy.said.at(-1)).toBe(
    'Quatro retângulos: 1 por 24, 2 por 12, 3 por 8 e 4 por 6! Volte ao cartão e escolha.',
  )
  await toy.close()
})
