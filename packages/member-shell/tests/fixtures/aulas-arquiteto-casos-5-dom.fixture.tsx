import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_ARQUITETO } from '@sistemazero/core/activity-games/aulas-arquiteto'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_ARQUITETO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  revisao: Readonly<{ errada: number; certo: number }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, das linhas e dos cartões da revisão). Como o palco: o que decide
 * (`onDecide`, ou uma mudança que `faiscaGameDecides` reconhece) guarda a jogada e o servidor
 * confere; as marcas voltam para a tela e passar trava o jogo.
 */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let passou = false
  let pendente = false
  const said: (string | null)[] = []
  const falas: string[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const confere = () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    falas.push(result.feedback)
    marks = new Set(result.result === 'not_yet' ? (result.marks ?? []) : [])
    passou = result.result === 'passed'
  }
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={passou}
        marks={marks}
        onChange={(next) => {
          const decide = faiscaGameDecides(item.config, state, next)
          state = next
          marks = new Set()
          pendente ||= decide
          render()
        }}
        onDecide={(next) => {
          state = next
          marks = new Set()
          pendente = true
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const buttons = (dentro: ParentNode = container) => [
    ...dentro.querySelectorAll<HTMLButtonElement>('button'),
  ]
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
    if (!pendente) return
    pendente = false
    await act(async () => {
      confere()
      render()
    })
  }
  /** Toca no botão com este nome (exato, se houver; senão o `nth` que começa com ele). */
  const tap = async (label: string, nth = 0) => {
    const exatos = buttons().filter((element) => element.getAttribute('aria-label') === label)
    const found = exatos.length
      ? exatos[nth]
      : buttons().filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))[
          nth
        ]
    await press(found, `${label} (${nth})`)
  }
  /** Uma tecla do teclado de toque (nome exato: a tecla “1” não é “10”). */
  const tecla = async (nome: string) =>
    press(
      buttons().find((element) => element.getAttribute('aria-label') === nome),
      `tecla ${nome}`,
    )
  /** Digita o número no teclado de toque e confirma (✓). */
  const digita = async (n: number) => {
    for (const c of String(n)) await tecla(c)
    await tecla('Pronto')
  }
  /** Uma fração: em cima, “Pronto”; embaixo, “Pronto”. */
  const fracao = async (n: number, d: number) => {
    await digita(n)
    await digita(d)
  }
  /** Espera o tempo real (os timers da tela). */
  const espera = async (ms: number) => {
    await act(async () => {
      await new Promise((ok) => setTimeout(ok, ms))
    })
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const has = (label: string) => el(label) !== null
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    tecla,
    digita,
    fracao,
    espera,
    el,
    has,
    said,
    fala: () => falas.at(-1),
    marks: () => marks,
    state: () => state,
    passou: () => passou,
    buttons,
    press,
    close,
  }
}
type Jogo = Awaited<ReturnType<typeof mount>>

/** Antes de jogar: a previsão cobre o brinquedo; a escolha (toque no texto) vira o selo. */
async function preve(game: Jogo, item: AulaFaiscaMomento, texto: string) {
  const { previsao } = item.config as unknown as Passo
  const painel = game.el('Antes de fazer, preveja')
  expect(painel).not.toBeNull()
  expect(painel?.textContent).toContain(previsao.pergunta)
  expect(previsao.opcoes).toContain(texto)
  await game.press(
    game.buttons(painel ?? undefined).find((botao) => botao.textContent === texto),
    `previsão ${texto}`,
  )
  expect(game.el('Antes de fazer, preveja')).toBeNull()
  expect(game.el(`Sua previsão: ${texto}`)).not.toBeNull()
  expect(game.passou()).toBe(false)
}

/**
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa
 * tocada treme e o Zappy diz por que ela está certa; a linha com o erro fica riscada e aparecem
 * os 3 cartões de correção; o cartão errado fica marcado e o Zappy diz o porquê dele; o certo
 * passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  linhaCerta: readonly [indice: number, fala: string],
  correcaoErrada: readonly [indice: number, fala: string],
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { errada, certo } = solucao.revisao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_REVISAO_PEDIDO)
  const painel = () => game.el(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  expect(painel()?.textContent).toContain('Toque na linha que tem o erro.')
  const linha = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${indice + 1}${revisao.linhas[indice]}`)
  const cartao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${revisao.itens[indice]}`)
  expect(cartao(0)).toBeUndefined()
  // Uma linha certa: treme, e o Zappy diz por que ela está certa.
  const [certa, falaCerta] = linhaCerta
  expect(certa).not.toBe(errada)
  await game.press(linha(certa), `linha ${certa}`)
  expect(game.fala()).toBe(falaCerta)
  expect(game.passou()).toBe(false)
  expect(linha(certa)?.classList).toContain('fg-wrong')
  expect(cartao(0)).toBeUndefined()
  // A linha com o erro: fica riscada, as linhas travam e aparecem os 3 cartões.
  await game.press(linha(errada), `linha ${errada}`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(painel()?.textContent).toContain(revisao.pergunta)
  expect(linha(errada)?.lastElementChild?.getAttribute('style')).toContain('line-through')
  expect(linha(certa)?.disabled).toBe(true)
  for (const indice of [0, 1, 2]) expect(cartao(indice)).toBeDefined()
  // Uma correção errada: fica marcada, e o Zappy diz o porquê dela.
  const [errado, falaErrada] = correcaoErrada
  expect(errado).not.toBe(certo)
  await game.press(cartao(errado), `cartão ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(cartao(errado)?.classList).toContain('fg-wrong')
  expect(cartao(errado)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa com a festa.
  await game.press(cartao(certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(certo)?.disabled).toBe(true)
}

/** A revisão com a primeira linha certa e o primeiro cartão errado do caso (as falas vêm da solução). */
async function revisaCaso(game: Jogo, item: AulaFaiscaMomento, previu: 'certa' | 'diferente') {
  const { errada, certo, falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: {
        errada: number
        certo: number
        falasLinhas: readonly string[]
        falas: readonly string[]
      }
    }
  ).revisao
  const linha = errada === 0 ? 1 : 0
  const cartao = certo === 0 ? 1 : 0
  await revisa(game, item, previu, [linha, falasLinhas[linha] ?? ''], [cartao, falas[cartao] ?? ''])
}

test('A23 M1: prevê “Bem menos”; onze bordas; 72 volta; 12; −12 volta; a raiz principal; a revisão', async () => {
  const item = momento(23, 1)
  const game = await mount(item)
  await preve(game, item, 'Bem menos')
  for (let k = 0; k < 11; k++) await game.tap('+ borda')
  expect(game.fala()).toBe(
    'Pronto: 144 num quadrado. Quantos quadradinhos tem o lado? Conte e digite.',
  )
  await game.digita(72)
  expect(game.fala()).toBe('144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.')
  await game.digita(12)
  await game.tap('Raiz −12')
  expect(game.fala()).toBe(
    '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
  )
  await game.tap('Raiz 12')
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A23 M2: prevê “Cresce 52”; treze bordas; 13 volta; 14; a revisão', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Cresce 52')
  for (let k = 0; k < 13; k++) await game.tap('+ borda')
  await game.digita(13)
  expect(game.fala()).toBe('Com lado 13 seriam 13 × 13 = 169, não 196. Conte a fila de cima.')
  await game.digita(14)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A24 M1: prevê “Mais que 4”; tira 4 de cada lado; 22 volta; 14; 9 volta; 7 e 18; a revisão', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 4')
  for (let k = 0; k < 4; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 18')
  }
  await game.digita(22)
  expect(game.fala()).toBe('22 é 18 mais 4. Tirar é menos: conte o que ficou do lado do 18.')
  await game.digita(14)
  await game.digita(9)
  expect(game.fala()).toBe(
    '18 ÷ 2 reparte também os 4 cubinhos soltos. Reparta só o que ficou com as peças.',
  )
  await game.digita(7)
  await game.digita(18)
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A24 M2: prevê “Menos”; 11 volta; estrela 12, lua 19; 43 volta; 50; a revisão', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.digita(11)
  expect(game.fala()).toBe('11 mais 11 dá 22, não 24.')
  await game.digita(12)
  await game.digita(19)
  await game.digita(43)
  expect(game.fala()).toBe('A pista 3 tem duas luas e uma estrela, não duas estrelas.')
  await game.digita(50)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A25 M1: prevê “Números diferentes”; em ordem; 5; 7 volta; 5; a revisão', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 'Números diferentes')
  await game.tap('Barra 14')
  await game.tap('Lugar: maior')
  await game.tap('Barra 2')
  await game.tap('Lugar: menor')
  expect(game.fala()).toBe('Em ordem! Complete o registro: 2, quanto, 14?')
  await game.digita(5)
  await game.digita(7)
  expect(game.fala()).toBe('7 é a média, a conta dividida. A mediana é a do meio, em ordem.')
  await game.digita(5)
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A25 M2: prevê “A mediana”; o 10 vira 37; 16 volta; 7 e 16; a revisão', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'A mediana')
  await game.tap('O 10 virou 37')
  await game.digita(16)
  expect(game.fala()).toBe('A mediana não é uma conta: é a barra do meio, com a fila em ordem.')
  await game.digita(7)
  await game.digita(16)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A26 M1: prevê “Fica abaixo”; tira o pedaço; 18, 9; devolve; 4 volta; 14; a revisão', async () => {
  const item = momento(26, 1)
  const game = await mount(item)
  await preve(game, item, 'Fica abaixo')
  await game.tap('Tirar a diferença')
  await game.digita(18)
  await game.digita(9)
  await game.tap('Pedaço da diferença, 5, fora da barra')
  await game.digita(4)
  expect(game.fala()).toBe('O pedaço volta para o maior: some, não tire.')
  await game.digita(14)
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A26 M2: prevê “É menor”; tira o pedaço 13; 16 volta; 21; a revisão', async () => {
  const item = momento(26, 2)
  const game = await mount(item)
  await preve(game, item, 'É menor')
  await game.tap('Pedaço da diferença, 13, na barra do maior')
  await game.digita(16)
  expect(game.fala()).toBe('16 são as duas barras iguais juntas.')
  await game.digita(21)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A27 M1: prevê “Dá menos”; o cartão no meio; 26, 19; 61 volta; 53; a revisão', async () => {
  const item = momento(27, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá menos')
  await game.tap('Cartão: 8 usam A e B')
  await game.tap('Região A e B')
  await game.digita(26)
  await game.digita(19)
  await game.digita(61)
  expect(game.fala()).toBe('Os 8 do meio foram contados duas vezes.')
  await game.digita(53)
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A27 M2: prevê “Não passa”; 17 no meio; 39 volta; 56; a revisão', async () => {
  const item = momento(27, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Região A e B')
  await game.digita(39)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(56)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A28 M1: prevê “1 inteiro”; toque-toque tira; 9 volta; 11 e 6; a revisão', async () => {
  const item = momento(28, 1)
  const game = await mount(item)
  await preve(game, item, '1 inteiro')
  expect(item.hints).toEqual([
    'Leve a 2ª barra até a 1ª: a parte que as duas têm igual some. Olhe o que sobra.',
  ])
  await game.tap('2ª barra')
  await game.tap('1ª barra')
  expect(game.fala()).toBe('A parte igual saiu: sobrou 1 inteiro. Complete: 28 − 17 = ?')
  await game.digita(9)
  expect(game.fala()).toBe(
    'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(11)
  await game.digita(6)
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A28 M2: prevê “Não dá mais”; o botão tira; 13 e 8; a revisão', async () => {
  const item = momento(28, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá mais')
  await game.tap('Tirar a 2ª da 1ª')
  await game.digita(13)
  await game.digita(8)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A29 M1: prevê “O − 7”; desfaz o − 7; 25 volta; 39, 13 e 32; a revisão', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, 'O − 7')
  await game.tap('Desfazer × 3')
  expect(game.said.at(-1)).toBe('Desfaça do fim para o começo: o último passo foi − 7.')
  await game.tap('Desfazer − 7')
  expect(game.fala()).toBe('Desfazer o − 7 é somar 7. Quanto é 32 + 7?')
  await game.digita(25)
  expect(game.fala()).toBe('Desfazer o − 7 é somar 7, não tirar de novo.')
  await game.digita(39)
  await game.tap('Desfazer × 3')
  await game.digita(13)
  await game.digita(32)
  expect(game.el('Tabela de estados')?.textContent).toBe('entrada13depois do × 339saída32')
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A29 M2: prevê “Não: ainda é a soma”; desfaz os dois; 13 volta; 7; a revisão', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'Não: ainda é a soma')
  await game.tap('Desfazer × 4')
  await game.tap('Desfazer + 8')
  await game.digita(13)
  expect(game.fala()).toBe('Confira: (13 + 8) × 4 = 84. O último passo foi × 4.')
  await game.digita(7)
  await revisaCaso(game, item, 'diferente')
  await game.close()
})

test('A30 M1: prevê “Não passa”; 68 volta; 81 e 27; a peça que falta volta; a grade; a revisão', async () => {
  const item = momento(30, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.digita(68)
  expect(game.fala()).toBe('Faltou o 13.')
  await game.digita(81)
  await game.digita(27)
  expect(game.fala()).toBe(
    'Isso: cada linha soma 27. Complete a grade: toque numa peça e depois numa casa.',
  )
  await game.tap('Peça 5')
  await game.tap('Casa 2')
  expect(game.fala()).toBe('Essa linha ficou com 19, menos que 27.')
  for (const [peca, casa] of [
    ['Peça 13', 'Casa 2'],
    ['Peça 7', 'Casa 4'],
    ['Peça 11', 'Casa 6'],
    ['Peça 5', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await revisaCaso(game, item, 'certa')
  await game.close()
})

test('A30 M2: prevê “2”; 29 volta; 33; a grade de 7 a 15; a revisão', async () => {
  const item = momento(30, 2)
  const game = await mount(item)
  await preve(game, item, '2')
  await game.digita(29)
  expect(game.fala()).toBe('Cada linha tem 3 números, e cada um deles cresceu 2.')
  await game.digita(33)
  for (const [peca, casa] of [
    ['Peça 7', 'Casa 2'],
    ['Peça 13', 'Casa 4'],
    ['Peça 9', 'Casa 6'],
    ['Peça 8', 'Casa 7'],
    ['Peça 15', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await revisaCaso(game, item, 'diferente')
  await game.close()
})
