import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K4_AULAS } from '@sistemazero/core/activity-games/explorador/k4-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = K4_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label`). Como o palco: o que
 * decide já confere (`evaluateFaiscaGame`) e as marcas voltam para a tela; passar trava o jogo.
 */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let passou = false
  let decided = 0
  const said: (string | null)[] = []
  const falas: string[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={passou}
        marks={marks}
        onChange={(next) => {
          state = next
          marks = new Set()
          render()
        }}
        onDecide={(next) => {
          decided++
          state = next
          const result = evaluateFaiscaGame(item.config, item.solution, state)
          falas.push(result.feedback)
          marks = new Set(result.result === 'not_yet' ? (result.marks ?? []) : [])
          passou = result.result === 'passed'
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Toca no `nth` botão cujo nome começa com `label`. */
  const tap = async (label: string, nth = 0) =>
    press(
      buttons().filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))[
        nth
      ],
      `${label} (${nth})`,
    )
  /** Digita um número no teclado de toque e aperta ✓ (Pronto). */
  const digita = async (n: number | string) => {
    for (const d of String(n))
      await press(
        buttons().find((element) => element.getAttribute('aria-label') === d),
        `tecla ${d}`,
      )
    await press(
      buttons().find((element) => element.getAttribute('aria-label') === 'Pronto'),
      'Pronto',
    )
  }
  const tecla = async (label: string) =>
    press(
      buttons().find((element) => element.getAttribute('aria-label') === label),
      `tecla ${label}`,
    )
  const teclado = () => container.querySelector('[aria-label="Teclado de números"]') !== null
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const passo = () =>
    container.querySelector('[aria-current="step"]')?.textContent?.replace(/^\d/, '') ?? null
  return {
    container,
    tap,
    digita,
    tecla,
    teclado,
    said,
    fala: () => falas.at(-1),
    close,
    el,
    passo,
    state: () => state,
    marks: () => marks,
    passou: () => passou,
    decided: () => decided,
  }
}

test('C16 M1: o cartão no meio (toque-toque), só A, só B e o total 21', async () => {
  const game = await mount(momento(16, 1))
  expect(game.passo()).toBe('Os dois juntos')
  expect(game.teclado()).toBe(false)
  await game.tap('Região só A')
  expect(game.fala()).toBe('Quem usa os dois fica dentro dos dois aros.')
  expect(game.el('Região só A')?.style.animation).toContain('fg-shake')
  // Toque-toque: o cartão e depois a região do meio.
  await game.tap('Cartão: 3 usam A e B')
  expect(game.said.at(-1)).toBe('Agora toque na região dos aros.')
  await game.tap('Região A e B')
  expect(game.fala()).toBe('Isso: os 3 ficam no meio. Quantos usam só A? 13 − 3.')
  expect(game.el('Região A e B')?.getAttribute('aria-label')).toBe('Região A e B: 3')
  expect(game.el('Cartão')).toBeNull()
  expect(game.teclado()).toBe(true)
  expect(game.passo()).toBe('Só A e só B')
  await game.digita(13)
  expect(game.fala()).toBe('13 conta também os 3 do meio. Só A é sem eles.')
  await game.tecla('1')
  await game.tecla('1')
  await game.tecla('Apagar')
  await game.tecla('0')
  expect(game.el('Só A')?.getAttribute('aria-label')).toBe('Só A: 10')
  await game.tecla('Pronto')
  expect(game.fala()).toBe('Isso: 10 só A. E só B? 11 − 3.')
  expect(game.el('Região só A')?.getAttribute('aria-label')).toBe('Região só A: 10')
  await game.digita(11)
  expect(game.fala()).toBe('11 conta também os 3 do meio. Só B é sem eles.')
  await game.digita(8)
  expect(game.fala()).toBe('Isso: 8 só B. Agora todos: 10 + 3 + 8.')
  expect(game.passo()).toBe('Todos')
  await game.digita(24)
  expect(game.fala()).toBe('Os 3 do meio foram contados duas vezes.')
  await game.digita(21)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 10 + 3 + 8 = 21. Os 3 do meio contam uma vez só.')
  expect(game.teclado()).toBe(false)
  await game.close()
})

test('C16 M2: 5 no meio e direto ao total 22', async () => {
  const game = await mount(momento(16, 2))
  await game.tap('Região só B')
  expect(game.fala()).toBe('Quem usa os dois fica dentro dos dois aros.')
  await game.tap('Região A e B')
  expect(game.fala()).toBe('Isso: os 5 no meio. Quantos usam pelo menos um? Digite o total.')
  expect(game.el('Região só A')?.getAttribute('aria-label')).toBe('Região só A: ?')
  expect(game.passo()).toBe('Todos')
  await game.digita(27)
  expect(game.fala()).toBe('Os 5 do meio foram contados duas vezes.')
  await game.digita(17)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(22)
  expect(game.passou()).toBe(true)
  await game.close()
})

test('C17 M1: tirar 6 de cada lado (toque em vez de arrasto), 10, 5 e 16', async () => {
  const game = await mount(momento(17, 1))
  expect(game.passo()).toBe('Tirar o 6')
  expect(game.teclado()).toBe(false)
  await game.tap('Cubinho do lado das peças')
  expect(game.said.at(-1)).toBe('A balança inclinou. Tire o mesmo do outro lado.')
  await game.tap('Cubinho do lado das peças')
  expect(game.said.at(-1)).toBe('A balança inclinou. Agora tire do outro lado.')
  // Toque no cubinho tirado: ele volta (no lugar de arrastar de volta).
  await game.tap('Cubinho tirado, toque para devolver')
  expect(game.said.at(-1)).toBe('Devolveu. A balança ficou reta de novo.')
  expect(game.state()).toMatchObject({ play: { tirados: [0, 0] } })
  for (let k = 0; k < 6; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 16')
  }
  expect(game.fala()).toBe(
    'Tirou 6 dos dois lados. Complete o registro: 16 menos 6 é igual a quanto?',
  )
  expect(game.teclado()).toBe(true)
  await game.digita(22)
  expect(game.fala()).toBe('22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.')
  await game.digita(10)
  expect(game.fala()).toBe('Isso: 2 peças valem 10. Agora reparta: 10 dividido por 2.')
  expect(game.passo()).toBe('Repartir')
  await game.digita(4)
  expect(game.fala()).toBe('Duas peças de 4 dão 8, não 10.')
  await game.digita(5)
  expect(game.fala()).toBe('5 e 5 dá 10. Agora confira: as duas peças e mais 6 dão quanto?')
  expect(game.passo()).toBe('Conferir')
  await game.digita(11)
  expect(game.fala()).toBe('São duas peças de 5, e mais 6.')
  await game.digita(16)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! Cada peça vale 5: 5 + 5 + 6 = 16.')
  await game.close()
})

test('C17 M2: estrela 8, lua 5 e a pista 3 dá 18', async () => {
  const game = await mount(momento(17, 2))
  expect(game.teclado()).toBe(true)
  await game.tap('Lua')
  expect(game.said.at(-1)).toBe('Comece pela estrela: a pista 1 só tem estrelas.')
  await game.digita(6)
  expect(game.fala()).toBe('6 mais 6 dá 12, não 16.')
  await game.digita(8)
  expect(game.fala()).toBe('8 mais 8 dá 16! A estrela vale 8 em todas as pistas. E a lua?')
  expect(game.el('Estrela')?.getAttribute('aria-label')).toBe('Estrela, vale 8')
  expect(game.passo()).toBe('Achar a lua')
  await game.digita(4)
  expect(game.fala()).toBe('8 mais 4 dá 12, não 13.')
  await game.digita(5)
  expect(game.fala()).toBe('8 mais 5 dá 13! A lua vale 5. Agora a pista 3, com os mesmos valores.')
  expect(game.passo()).toBe('Conferir a pista 3')
  await game.digita(13)
  expect(game.fala()).toBe('São três símbolos: duas luas e uma estrela.')
  await game.digita(18)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Estrela 8 e lua 5 em todas as pistas. A pista 3 dá 18.')
  await game.close()
})

test('C18 M1: 6 caixas cheias, sobra 1 (toque na peça em vez de arrasto), 7 caixas', async () => {
  const game = await mount(momento(18, 1))
  expect(game.passo()).toBe('Encher caixas')
  // As caixas cheias só entram no registro depois de enchidas.
  expect(document.body.textContent).toContain('__ × 5 = __')
  expect(document.body.textContent).not.toContain('6 × 5 = 30')
  await game.tap('Peça solta')
  expect(game.said.at(-1)).toBe('Essa caixa ainda tem lugar.')
  expect(game.el('Caixa 1')?.getAttribute('aria-label')).toBe('Caixa 1, com 1')
  await game.tap('Caixa 2')
  expect(game.said.at(-1)).toBe('Termine de encher a caixa que você começou.')
  await game.tap('Caixa 1')
  expect(game.said.at(-1)).toBe('1 caixa cheia. Sobram 26 peças.')
  for (let k = 2; k <= 6; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe(
    '6 caixas cheias: 6 × 5 = 30. Quantas peças sobraram? Escreva no registro.',
  )
  expect(game.passo()).toBe('Ver a sobra')
  expect(game.teclado()).toBe(true)
  expect(document.body.textContent).toContain('6 × 5 = 30')
  await game.tap('Caixa 7')
  expect(game.said.at(-1)).toBe('Primeiro escreva a sobra no registro.')
  await game.digita(30)
  expect(game.fala()).toBe('30 já estão nas caixas. Quantas ficaram fora?')
  expect(game.el('Peça solta')?.style.animation).toContain('fg-pulso')
  await game.digita(1)
  expect(game.fala()).toBe('Sobrou uma. E ela? Ela também precisa de caixa.')
  expect(game.teclado()).toBe(false)
  await game.tap('Peça solta')
  expect(game.fala()).toBe('Todas guardadas! Quantas caixas você usou? Escreva no registro.')
  expect(game.passo()).toBe('Contar caixas')
  expect(game.teclado()).toBe(true)
  await game.digita(6)
  expect(game.fala()).toBe('A peça que sobrou também precisa de caixa.')
  expect(game.el('Caixa 7')?.style.animation).toContain('fg-shake')
  await game.digita(7)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 6 caixas guardam 30. A peça que sobrou precisa da caixa 7.')
  await game.close()
})

test('C18 M2: 7 caixas cheias de 6, a sobra de 5 na caixa 8', async () => {
  const game = await mount(momento(18, 2))
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe('Não dá mais uma caixa cheia. Quantas caixas para guardar todas as 47?')
  expect(game.teclado()).toBe(true)
  await game.digita(7)
  expect(game.fala()).toBe('Sobraram 5 peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 8')
  expect(game.fala()).toBe('Todas guardadas! Quantas caixas você usou?')
  expect(game.el('Caixas')?.getAttribute('aria-label')).toBe('Caixas: vazia')
  await game.digita(7)
  expect(game.fala()).toBe('A caixa com as 5 da sobra também conta.')
  await game.digita(8)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 7 caixas guardam 42. As 5 que sobram precisam da caixa 8.')
  await game.close()
})

test('C19 M1: coluna por coluna com trocas, 2250 e a conferência 4006', async () => {
  const game = await mount(momento(19, 1))
  expect(game.passo()).toBe('Trocar quando falta')
  expect(game.teclado()).toBe(true)
  await game.digita(0)
  expect(game.fala()).toBe('Dezenas: 0 − 5 não dá. Falta: troque uma ficha da ordem de cima.')
  await game.tap('dezenas:')
  expect(game.said.at(-1)).toBe('Falta: troque uma ficha da ordem de cima.')
  await game.tap('centenas:')
  expect(game.said.at(-1)).toBe('Não há centenas para trocar. Troque da ordem de cima.')
  await game.tap('milhares:')
  expect(game.said.at(-1)).toBe('Trocou 1 milhar por 10 centenas. E agora?')
  expect(game.el('centenas:')?.getAttribute('aria-label')).toContain('10 fichas')
  await game.digita(5)
  expect(game.fala()).toBe('Não dá para tirar 5 de 0. Troque primeiro.')
  expect(game.el('centenas:')?.style.animation).toContain('fg-shake')
  await game.tap('centenas:')
  expect(game.said.at(-1)).toBe('10 dezenas! Agora dá: 10 − 5. Escreva o resultado.')
  expect(game.passo()).toBe('Tirar por ordem')
  expect(game.el('Resultado das dezenas')?.getAttribute('aria-label')).toBe(
    'Resultado das dezenas: vazia',
  )
  await game.digita(5)
  expect(game.fala()).toBe('Isso. Agora as centenas.')
  await game.digita(3)
  expect(game.fala()).toBe('Depois de trocar, a ordem fica com uma a menos: são 9.')
  await game.digita(2)
  expect(game.fala()).toBe('Isso. Agora os milhares.')
  await game.digita(3)
  expect(game.fala()).toBe('Depois de trocar, a ordem fica com uma a menos: são 3.')
  await game.digita(2)
  expect(game.fala()).toBe('2250! Agora confira: some 2250 com o que foi tirado, 1756.')
  expect(game.passo()).toBe('Conferir somando')
  await game.digita(494)
  expect(game.fala()).toBe('Para conferir, some: 2250 mais 1756.')
  await game.digita(4006)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 4006 − 1756 = 2250, e 2250 + 1756 volta a 4006.')
  await game.close()
})

test('C19 M2: as trocas em cadeia, 1757 e a conferência 3005', async () => {
  const game = await mount(momento(19, 2))
  expect(game.teclado()).toBe(true)
  await game.tap('unidades:')
  expect(game.said.at(-1)).toBe('As unidades são a menor ordem: não se trocam.')
  await game.tap('dezenas:')
  expect(game.said.at(-1)).toBe('Não há dezenas aqui para trocar.')
  await game.digita(2243)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  expect(game.said.at(-1)).toBe('Trocou 1 milhar por 10 centenas.')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  expect(game.said.at(-1)).toBe(
    'Trocou! Agora dá para tirar em todas as ordens. Escreva o resultado.',
  )
  expect(game.passo()).toBe('Tirar por ordem')
  await game.tap('dezenas:')
  expect(game.said.at(-1)).toBe('Já há 15 unidades. Não precisa trocar de novo.')
  expect(game.el('Resultado')?.getAttribute('aria-label')).toBe('Resultado: vazia')
  await game.digita(1767)
  expect(game.fala()).toBe('Depois de trocar, a ordem de cima fica com uma a menos.')
  await game.digita(1757)
  expect(game.fala()).toBe('1757! Agora confira: some 1757 com 1248.')
  await game.digita(3005)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 3005 − 1248 = 1757, e 1757 + 1248 volta a 3005.')
  await game.close()
})

test('C20 M1: cortar 20 | 6 e 10 | 5, as áreas 60 e 100 e a soma 390', async () => {
  const game = await mount(momento(20, 1))
  expect(game.passo()).toBe('Cortar os lados')
  expect(game.teclado()).toBe(false)
  await game.tap('Retângulo 26 por 15')
  expect(game.said.at(-1)).toBe('Primeiro corte os dois lados em dezenas e unidades.')
  await game.tap('Cortar em 13 e 13')
  expect(game.fala()).toBe('Corte em dezenas e unidades: 20 e 6.')
  expect(game.el('Cortar em 13 e 13')?.style.animation).toContain('fg-shake')
  await game.tap('Cortar em 20 e 6')
  expect(game.fala()).toBe('26 = 20 + 6. Agora corte o outro lado.')
  expect(game.el('Cortar em 20 e 6')).toBeNull()
  await game.tap('Cortar em 10 e 5')
  expect(game.fala()).toBe(
    'Quatro retângulos! 200 e 30 já estão feitos. Toque num outro e escreva a área.',
  )
  expect(game.passo()).toBe('Quatro áreas')
  await game.tap('Retângulo 20 por 10')
  expect(game.said.at(-1)).toBe('20 × 10 = 200. Esse já está feito.')
  await game.tap('Retângulo 6 por 10')
  expect(game.said.at(-1)).toBe('6 × 10: quanto é a área?')
  expect(game.teclado()).toBe(true)
  await game.digita(16)
  expect(game.fala()).toBe('6 + 10 soma os lados. A área é 6 vezes 10.')
  expect(game.el('Retângulo 6 por 10')?.style.animation).toContain('fg-shake')
  await game.digita(6)
  expect(game.fala()).toBe('O 10 vale 10, não 1. Confira: 6 vezes 10.')
  await game.digita(60)
  expect(game.fala()).toBe('Isso! 6 × 10 = 60. Toque noutro retângulo.')
  expect(game.teclado()).toBe(false)
  expect(game.el('Retângulo 6 por 10')?.getAttribute('aria-label')).toBe(
    'Retângulo 6 por 10, área 60',
  )
  await game.tap('Retângulo 20 por 5')
  await game.digita(100)
  expect(game.fala()).toBe('As quatro áreas estão prontas. Agora some todas.')
  expect(game.passo()).toBe('Somar')
  expect(game.teclado()).toBe(true)
  await game.digita(230)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(390)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 200 + 100 + 60 + 30 = 390. Então 26 × 15 = 390.')
  await game.close()
})

test('C20 M2: 30 | 4 e 10 | 2, as quatro áreas e a soma 408', async () => {
  const game = await mount(momento(20, 2))
  await game.tap('Cortar em 10 e 2')
  expect(game.fala()).toBe('12 = 10 + 2. Agora corte o outro lado.')
  await game.tap('Cortar em 24 e 10')
  expect(game.fala()).toBe('Corte em dezenas e unidades: quantas dezenas inteiras cabem no 34?')
  await game.tap('Cortar em 30 e 4')
  expect(game.fala()).toBe('Quatro retângulos! Toque num deles e escreva a área.')
  await game.tap('Retângulo 30 por 10')
  await game.digita(300)
  expect(game.fala()).toBe('Isso! 30 × 10 = 300. Toque noutro retângulo.')
  await game.tap('Retângulo 4 por 10')
  await game.digita(40)
  await game.tap('Retângulo 30 por 2')
  await game.digita(32)
  expect(game.fala()).toBe('30 + 2 soma os lados. A área é 30 vezes 2.')
  // Trocar de retângulo apaga o número errado.
  await game.tap('Retângulo 4 por 2')
  expect(game.said.at(-1)).toBe('4 × 2: quanto é a área?')
  expect(game.el('Retângulo 30 por 2')?.textContent).toContain('?')
  await game.digita(8)
  expect(game.fala()).toBe('Isso! 4 × 2 = 8. Toque noutro retângulo.')
  await game.tap('Retângulo 30 por 2')
  await game.digita(60)
  expect(game.fala()).toBe('As quatro áreas estão prontas. Agora some todas.')
  await game.digita(308)
  expect(game.fala()).toBe('Faltaram dois retângulos: 30 × 2 e 4 × 10.')
  expect(game.el('Retângulo 4 por 10')?.style.animation).toContain('fg-shake')
  await game.digita(408)
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe('Isso! 300 + 40 + 60 + 8 = 408. Então 34 × 12 = 408.')
  await game.close()
})
