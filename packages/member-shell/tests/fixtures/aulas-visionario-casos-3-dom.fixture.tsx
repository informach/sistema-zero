import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_VISIONARIO } from '@sistemazero/core/activity-games/aulas-visionario'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  previsao: number
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos casos e das condições da fronteira). Como o palco: o que decide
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
  /** Uma tecla do teclado de toque (dentro do “Teclado de números”, quando ele tem esse nome). */
  const tecla = async (nome: string) => {
    const teclado = container.querySelector('[aria-label="Teclado de números"]') ?? container
    await press(
      buttons(teclado).find((element) => element.getAttribute('aria-label') === nome),
      `tecla ${nome}`,
    )
  }
  /** Digita o número no teclado de toque e confirma (✓). */
  const digita = async (n: number) => {
    for (const c of String(n)) await tecla(c)
    await tecla('Pronto')
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    el,
    said,
    fala: () => falas.at(-1),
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação, os 3 casos e a comparação com a
 * previsão). Cada caso que não testa treme e o Zappy diz a fala dele; o caso certo ganha o selo
 * “testa!”, o Zappy diz por que a afirmação cai e aparecem a pergunta e as 3 condições; cada
 * condição errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function testaFronteira(game: Jogo, item: AulaFaiscaMomento, prevista: string) {
  const { previsao, fronteira } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const resposta = solucao.fronteira
  const certa = previsao.opcoes.indexOf(prevista) === solucao.previsao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(fronteira.afirmacao)
  expect(painel()?.textContent).toContain('Toque no caso que testa a afirmação de verdade.')
  expect(painel()?.textContent).toContain(
    certa
      ? `Sua previsão: ${prevista}. Deu certo!`
      : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`,
  )
  const caso = (i: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          botao.textContent === fronteira.casos[i] ||
          botao.textContent === `${fronteira.casos[i]}testa!`,
      )
  const condicao = (i: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[i]}${fronteira.condicoes[i]}`)
  expect([0, 1, 2].every((i) => caso(i) !== undefined)).toBe(true)
  expect(condicao(0)).toBeUndefined()
  // Os casos que não testam: tremem, e o Zappy diz por quê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.caso)) {
    await game.press(caso(i), `caso ${i}`)
    expect(game.fala()).toBe(resposta.falasCasos[i])
    expect(game.passou()).toBe(false)
    expect(caso(i)?.classList).toContain('fg-wrong')
    expect(caso(i)?.getAttribute('aria-pressed')).toBe('true')
    expect(condicao(0)).toBeUndefined()
  }
  // O caso que testa: ganha o selo, e aparecem a pergunta e as 3 condições.
  await game.press(caso(resposta.caso), 'caso certo')
  expect(game.fala()).toBe(resposta.falasCasos[resposta.caso])
  expect(game.passou()).toBe(false)
  expect(caso(resposta.caso)?.textContent).toBe(`${fronteira.casos[resposta.caso]}testa!`)
  expect(caso(resposta.caso)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(fronteira.pergunta)
  expect([0, 1, 2].every((i) => condicao(i) !== undefined)).toBe(true)
  // As condições erradas: tremem, e o Zappy diz o porquê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.certa)) {
    await game.press(condicao(i), `condição ${i}`)
    expect(game.fala()).toBe(resposta.falas[i])
    expect(game.passou()).toBe(false)
    expect(condicao(i)?.classList).toContain('fg-wrong')
    expect(condicao(i)?.getAttribute('aria-pressed')).toBe('true')
  }
  // A certa passa, com a festa.
  await game.press(condicao(resposta.certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(resposta.certa)?.disabled).toBe(true)
}

async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}

/**
 * O módulo 3 do Visionário (aulas 11 a 15) com o caso próprio (`wv3-casos.ts`, revisão de
 * 22/12/2026), jogado só com toques: a previsão, o brinquedo com um erro típico e a fala dele, o
 * acerto e a fronteira inteira (cada caso, cada condição errada e a certa, que passa com a festa).
 */

test('V11 M1: prevê “O mesmo número”; 1 objeto, as 3 filas; 6 e 2 voltam; 3; a fronteira', async () => {
  const item = momento(11, 1)
  const game = await mount(item)
  await preve(game, item, 'O mesmo número')
  await poe(game, 1, 1)
  await poe(game, 2, 2)
  expect(game.said.at(-1)).toBe('Nova: 0, 0, 1. Monte outra fila.')
  await poe(game, 1, 1)
  await poe(game, 2, 3)
  await poe(game, 1, 2)
  await poe(game, 2, 3)
  expect(game.fala()).toBe(
    'Todas na lista! Agora conte sem listar: 3 posições, escolha 2. 3 × 2 ÷ 2 = ?',
  )
  await game.digita(6)
  expect(game.fala()).toBe(
    '6 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.',
  )
  await game.digita(2)
  expect(game.fala()).toBe('2 são os separadores. Conte as filas da sua lista.')
  await game.digita(3)
  await testaFronteira(game, item, 'O mesmo número')
  await game.close()
})

test('V11 M2: prevê “Triplicam”; 3 objetos, a fila 1, 1, 1; 20 e 1 voltam; 10; a fronteira', async () => {
  const item = momento(11, 2)
  const game = await mount(item)
  await preve(game, item, 'Triplicam')
  await poe(game, 1, 2)
  await poe(game, 2, 4)
  expect(game.fala()).toBe('Esta fila é a distribuição 1, 1, 1. Quantas filas diferentes existem?')
  await game.digita(20)
  expect(game.fala()).toBe('20 conta cada fila duas vezes: trocar os separadores dá a mesma fila.')
  await game.digita(1)
  expect(game.fala()).toBe('Caixa vazia vale: a fila 3, 0, 0 também conta. 1 é sem caixa vazia.')
  await game.digita(10)
  await testaFronteira(game, item, 'Triplicam')
  await game.close()
})

test('V12 M1: prevê “Passa”; a tabela 3 × 3; 6 e 7 voltam; 9 e 8; a fronteira', async () => {
  const item = momento(12, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  for (const s of ['lua', 'gota', 'raio']) await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(6)
  expect(game.fala()).toBe(
    '3 mais 3 conta as peças, não os pares. Cada linha tem uma casa por moldura.',
  )
  await game.digita(9)
  expect(game.fala()).toBe('Isso, a tabela toda. Agora tire só o par proibido.')
  await game.digita(7)
  expect(game.fala()).toBe('Só um par é proibido. Tire só ele.')
  await game.digita(8)
  await testaFronteira(game, item, 'Passa')
  await game.close()
})

test('V12 M2: prevê “Não passa”; a tabela 5 × 5; 20 volta; 24; a fronteira', async () => {
  const item = momento(12, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (const s of ['estrela', 'lua', 'coração', 'gota', 'raio'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  expect(game.el('Par proibido: gota no pentágono')).not.toBeNull()
  await game.digita(20)
  expect(game.fala()).toBe('Só sai a casa do cadeado, não a linha inteira da gota.')
  await game.digita(24)
  await testaFronteira(game, item, 'Não passa')
  await game.close()
})

test('V13 M1: prevê “Precisa mais”; 3 caixas, 3 em cada; 6 volta; 9; a 10ª; 12 volta; 10; a fronteira', async () => {
  const item = momento(13, 1)
  const game = await mount(item)
  await preve(game, item, 'Precisa mais')
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3']) await game.tap(caixa)
  expect(game.fala()).toBe('Todas com 3: é o pior caso. Registre quantas peças há nas caixas.')
  await game.digita(6)
  expect(game.fala()).toBe('Faltou uma caixa: conte as peças das 3 caixas.')
  await game.digita(9)
  expect(game.fala()).toBe('Ainda nenhuma caixa com 4. Ponha mais uma.')
  await game.tap('Caixa 2')
  expect(game.fala()).toBe('Mais uma fez 4 numa caixa! Registre: quantas peças ao todo?')
  await game.digita(12)
  expect(game.fala()).toBe('12 é 4 em todas. Basta uma caixa com 4.')
  await game.digita(10)
  await testaFronteira(game, item, 'Precisa mais')
  await game.close()
})

test('V13 M2: prevê “Precisa de mais”; 5 caixas, 1 em cada; a 6ª; 5 volta; 6; a fronteira', async () => {
  const item = momento(13, 2)
  const game = await mount(item)
  await preve(game, item, 'Precisa de mais')
  for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4', 'Caixa 5']) await game.tap(caixa)
  expect(game.fala()).toBe('Todas com uma: é o pior caso. E a próxima peça?')
  await game.tap('Caixa 4')
  expect(game.fala()).toBe('Com mais uma, uma caixa ficou com 2! Quantas peças garantem 2?')
  await game.digita(5)
  expect(game.fala()).toBe('Com uma em cada caixa ainda não há 2 numa. Conte a peça a mais.')
  await game.digita(6)
  await testaFronteira(game, item, 'Precisa de mais')
  await game.close()
})

test('V14 M1: prevê “Menos de 15”; 12 diagonais; 13 triângulos; 15 e 2700 voltam; 2340; a fronteira', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 15')
  for (let c = 3; c <= 14; c++) await game.tap(`Canto ${c}`)
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(13)
  await game.digita(15)
  expect(game.fala()).toBe('15 são os lados. Conte os triângulos pintados.')
  await game.digita(13)
  await game.digita(2700)
  expect(game.fala()).toBe(
    '15 × 180 conta um triângulo por lado. Use os triângulos que você contou.',
  )
  await game.digita(2340)
  await testaFronteira(game, item, 'Menos de 15')
  await game.close()
})

test('V14 M2: prevê “Cresce 360°”; 16 lados; 2880 volta; 2520; a fronteira', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Cresce 360°')
  for (let c = 3; c <= 15; c++) await game.tap(`Canto ${c}`)
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(14)
  await game.digita(2880)
  expect(game.fala()).toBe('16 × 180 conta um por lado. De um canto saem menos triângulos.')
  await game.digita(2520)
  await testaFronteira(game, item, 'Cresce 360°')
  await game.close()
})

test('V15 M1: prevê “Não passa”; 5-12-13 liga os lados; cobre; 2 e 60 voltam; 4, 120; a fronteira', async () => {
  const item = momento(15, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (const [menor, maior] of [
    [5, 10],
    [12, 24],
    [13, 26],
  ]) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.')
  await game.tap('Cópia do menor')
  await game.tap('Espaço 1 do maior, vazio')
  for (const espaco of [2, 3, 4]) await game.tap(`Espaço ${espaco} do maior, vazio`)
  expect(game.fala()).toBe('As cópias cobrem o maior todo. Registre: a área ficou vezes quanto?')
  await game.digita(2)
  expect(game.fala()).toBe('2 é o fator do lado. Conte as cópias que cobrem o maior.')
  await game.digita(4)
  await game.digita(60)
  expect(game.fala()).toBe(
    '60 = 30 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
  )
  await game.digita(120)
  await testaFronteira(game, item, 'Não passa')
  await game.close()
})

test('V15 M2: prevê “Fica 2 vezes”; 13-14-15 liga os lados; 168 volta; 336; a fronteira', async () => {
  const item = momento(15, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica 2 vezes')
  // O lado errado é recusado na tela; depois os três pares certos.
  await game.tap('Lado 13 do menor')
  await game.tap('Lado 28 do maior')
  expect(game.said.at(-1)).toBe('13 e 28 não correspondem: 28 não é o dobro de 13.')
  for (const [menor, maior] of [
    [13, 26],
    [14, 28],
    [15, 30],
  ]) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Razão 2 nos três lados. Qual é a área do maior?')
  await game.digita(168)
  expect(game.fala()).toBe('168 = 84 × 2 usa o fator do lado. Veja quantas cópias cabem no maior.')
  await game.digita(336)
  await testaFronteira(game, item, 'Fica 2 vezes')
  await game.close()
})
