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

/**
 * O módulo 6 do Visionário (aulas 24 a 29) com o caso próprio (`wv6-casos.ts`), como o curso usa
 * (`AULAS_VISIONARIO`): cada momento jogado só com toques, num DOM isolado, da previsão à
 * fronteira, com alguns erros típicos no caminho.
 */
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
 * botões da previsão e da fronteira). Como o palco: o que decide (`onDecide`, ou uma mudança que
 * `faiscaGameDecides` reconhece) guarda a jogada e o servidor confere; as marcas voltam para a tela
 * e passar trava o jogo.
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
  /** Espera o tempo real (os timers da tela). */
  const espera = async (ms: number) => {
    await act(async () => {
      await new Promise((ok) => setTimeout(ok, ms))
    })
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    tecla,
    digita,
    espera,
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
 * Depois do brinquedo certo: a fronteira abre (com a comparação da previsão). Um caso que não
 * testa treme e o Zappy diz a fala dele; o caso certo ganha o selo “testa!” e aparecem a pergunta
 * e os três cartões de condição; a condição errada treme e o Zappy diz o porquê dela; a certa
 * passa com a festa. Os erros são o primeiro caso e a primeira condição que não são os certos.
 */
async function fronteira(game: Jogo, item: AulaFaiscaMomento, previu: 'certa' | 'diferente') {
  const { fronteira: f } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso, certa } = solucao.fronteira
  const casoErrado = caso === 0 ? 1 : 0
  const condicaoErrada = certa === 0 ? 1 : 0
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(f.afirmacao)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const botaoCaso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').startsWith(f.casos[indice] ?? '-'))
  const cartao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${f.condicoes[indice]}`)
  expect(cartao(0)).toBeUndefined()
  // Um caso que não testa: treme e o Zappy diz por quê.
  await game.press(botaoCaso(casoErrado), `caso ${casoErrado}`)
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[casoErrado])
  expect(botaoCaso(casoErrado)?.classList).toContain('fg-wrong')
  expect(cartao(0)).toBeUndefined()
  expect(game.passou()).toBe(false)
  // O caso certo: o Zappy diz por que a afirmação cai; aparecem a pergunta e as condições.
  await game.press(botaoCaso(caso), 'caso certo')
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[caso])
  expect(botaoCaso(caso)?.textContent).toContain('testa!')
  expect(painel()?.textContent).toContain(f.pergunta)
  for (const indice of [0, 1, 2]) expect(cartao(indice)).toBeDefined()
  // A condição errada: o cartão treme e o Zappy diz o porquê.
  await game.press(cartao(condicaoErrada), `condição ${condicaoErrada}`)
  expect(game.fala()).toBe(solucao.fronteira.falas[condicaoErrada])
  expect(game.passou()).toBe(false)
  expect(cartao(condicaoErrada)?.classList).toContain('fg-wrong')
  // A certa passa, com a festa.
  await game.press(cartao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(certa)?.disabled).toBe(true)
}

/** Toca o cartão `x` e o lugar x, depois o cartão `y` e o lugar y. */
async function escolhe(game: Jogo, x: number, y: number) {
  await game.tap(`Cartão de entrada ${x}`)
  await game.tap('Entrada x')
  await game.tap(`Cartão de entrada ${y}`)
  await game.tap('Entrada y')
}

test('V24 M1: prevê “5 vezes f(1)”; 15, 25 voltam; f(2) = 26, f(3) = 39, f(5) = 65', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, '5 vezes f(1)')
  expect(game.el('f(1) = 13')).not.toBeNull()
  expect(game.el('f(5) = ?, o alvo')).not.toBeNull()
  await escolhe(game, 1, 1)
  expect(game.said.at(-1)).toBe('Essa revela f(2). Some as saídas: quanto dá?')
  expect(game.container.textContent).toContain('f(2) = 13 + 13 =')
  await game.digita(15)
  expect(game.fala()).toBe('f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).')
  await game.digita(25)
  expect(game.fala()).toBe('Confira a soma: 13 + 13.')
  await game.digita(26)
  expect(game.fala()).toBe('f(2) = 26 entrou na tabela. Que escolha chega mais perto de f(5)?')
  await escolhe(game, 2, 1)
  await game.digita(39)
  await escolhe(game, 3, 2)
  expect(game.container.textContent).toContain('f(5) = 39 + 26 =')
  await game.digita(65)
  expect(game.el('f(5) = 65, o alvo')).not.toBeNull()
  await fronteira(game, item, 'certa')
  await game.close()
}, 20_000)

test('V24 M2: prevê “Três”; f(3) desconhecido; 33 volta; f(2) = 34; f(4) = 68', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, 'Três')
  expect(game.el('f(1) = 17')).not.toBeNull()
  await escolhe(game, 1, 3)
  expect(game.said.at(-1)).toBe(
    'f(3) ainda é ?: essa escolha não revela nada. Use entradas que a tabela já tem.',
  )
  await game.espera(1300)
  await escolhe(game, 1, 1)
  expect(game.said.at(-1)).toBe('Quanto vale f(2)?')
  await game.digita(33)
  expect(game.fala()).toBe('Some as saídas f(1) e f(1) da tabela.')
  await game.digita(34)
  await escolhe(game, 2, 2)
  expect(game.said.at(-1)).toBe('Quanto vale f(4)?')
  await game.digita(68)
  await fronteira(game, item, 'diferente')
  await game.close()
}, 20_000)

test('V25 M1: prevê “Abaixo de 10”; 3 volta; 6t = 42; 42 e 8 voltam; t = 7; P pelo controle', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 'Abaixo de 10')
  await game.digita(3)
  expect(game.fala()).toBe('Só 3t olha o z. Junte os três: t + 2t + 3t.')
  await game.digita(6)
  expect(game.fala()).toBe('6t = 42. Quanto vale t?')
  await game.digita(42)
  expect(game.fala()).toBe('42 é o lado direito. A reta dá 6t = 42: t é bem menor.')
  await game.digita(8)
  expect(game.fala()).toBe('Com t = 8: 8 + 16 + 24 = 48, não 42.')
  await game.digita(7)
  expect(game.fala()).toBe('t = 7. Confira no desenho: leve P até t = 7 com o +.')
  for (let k = 0; k < 6; k++) await game.tap('Aumentar t')
  expect(game.said.at(-1)).toBe('x + y + z = 36: ainda falta para 42.')
  expect(game.passou()).toBe(false)
  await game.tap('Aumentar t')
  expect(game.el('Mostrador de P')?.textContent).toContain('P = (7, 14, 21)')
  await fronteira(game, item, 'certa')
  await game.close()
}, 20_000)

test('V25 M2: prevê “Maior que antes”; 10 e 6 voltam; t = 5; P pelo controle', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'Maior que antes')
  expect(game.container.textContent).toContain('x + y + z = 30')
  await game.digita(10)
  expect(game.fala()).toBe('3t = 30 olha só o z. A soma toda é t + 2t + 3t.')
  await game.digita(6)
  expect(game.fala()).toBe('Com t = 6: 6 + 12 + 18 = 36, não 30.')
  await game.digita(5)
  for (let k = 0; k < 5; k++) await game.tap('Aumentar t')
  expect(game.el('Mostrador de P')?.textContent).toContain('P = (5, 10, 15)')
  await fronteira(game, item, 'diferente')
  await game.close()
}, 20_000)

test('V26 M1: prevê “Fica abaixo”; duas camadas; 56 volta; 108; três despejos; 18 volta; 36', async () => {
  const item = momento(26, 1)
  const game = await mount(item)
  await preve(game, item, 'Fica abaixo')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.digita(56)
  expect(game.fala()).toBe(
    '54 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 54.',
  )
  await game.digita(108)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(18)
  expect(game.fala()).toBe('18 é um terço da base: a altura ficou de fora.')
  await game.digita(36)
  await fronteira(game, item, 'certa')
  await game.close()
}, 20_000)

test('V26 M2: prevê “A metade”; base 36; 72 volta; 24', async () => {
  const item = momento(26, 2)
  const game = await mount(item)
  await preve(game, item, 'A metade')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(72)
  expect(game.fala()).toBe('72 é o prisma inteiro. A pirâmide enche só uma parte dele.')
  await game.digita(24)
  await fronteira(game, item, 'diferente')
  await game.close()
}, 20_000)

test('V27 M1: prevê “Menos que a metade”; tira 8 de cada lado; 22 volta; 6; 7 volta; 3 e 14', async () => {
  const item = momento(27, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que a metade')
  for (let k = 0; k < 8; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 14')
  }
  await game.digita(22)
  expect(game.fala()).toBe('22 é 14 mais 8. Tirar é menos: conte o que ficou do lado do 14.')
  await game.digita(6)
  await game.digita(7)
  expect(game.fala()).toBe(
    '14 ÷ 2 reparte também os 8 cubinhos soltos. Reparta só o que ficou com as peças.',
  )
  await game.digita(3)
  await game.digita(14)
  await fronteira(game, item, 'certa')
  await game.close()
}, 20_000)

test('V27 M2: prevê “Não passa”; 16 volta; estrela 17, lua 9; 43 volta; 35', async () => {
  const item = momento(27, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.digita(16)
  expect(game.fala()).toBe('16 mais 16 dá 32, não 34.')
  await game.digita(17)
  await game.digita(9)
  await game.digita(43)
  expect(game.fala()).toBe('A pista 3 tem duas luas e uma estrela, não duas estrelas.')
  await game.digita(35)
  await fronteira(game, item, 'diferente')
  await game.close()
}, 20_000)

test('V28 M1: prevê “Abaixo”; em ordem; 11; 10 volta; 11', async () => {
  const item = momento(28, 1)
  const game = await mount(item)
  await preve(game, item, 'Abaixo')
  await game.tap('Barra 15')
  await game.tap('Lugar: maior')
  await game.tap('Barra 4')
  await game.tap('Lugar: menor')
  expect(game.fala()).toBe('Em ordem! Complete o registro: 4, quanto, 15?')
  await game.digita(11)
  expect(game.fala()).toBe('A fila em ordem está completa. E qual é a mediana?')
  await game.digita(10)
  expect(game.fala()).toBe('10 é a média, a conta dividida. A mediana é a do meio, em ordem.')
  await game.digita(11)
  await fronteira(game, item, 'certa')
  await game.close()
}, 20_000)

test('V28 M2: prevê “Continua abaixo”; o 13 vira 34; 16 volta; 12; 9 volta; 16', async () => {
  const item = momento(28, 2)
  const game = await mount(item)
  await preve(game, item, 'Continua abaixo')
  await game.tap('O 13 virou 34')
  await game.digita(16)
  expect(game.fala()).toBe('A mediana não é uma conta: é a barra do meio, com a fila em ordem.')
  await game.digita(12)
  await game.digita(9)
  expect(game.fala()).toBe('9 era a média de antes. Agora a ponta é 34, não 13.')
  await game.digita(16)
  await fronteira(game, item, 'diferente')
  await game.close()
}, 20_000)

test('V29 M1: prevê “Menor que 15”; tira o pedaço; 48 volta; 18, 9; devolve; 6 volta; 24', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, 'Menor que 15')
  await game.tap('Tirar a diferença')
  await game.digita(48)
  expect(game.fala()).toBe('Tire o pedaço: 33 menos 15, não mais.')
  await game.digita(18)
  await game.digita(9)
  await game.tap('Pedaço da diferença, 15, fora da barra')
  await game.digita(6)
  expect(game.fala()).toBe('O pedaço volta para o maior: some, não tire.')
  await game.digita(24)
  await fronteira(game, item, 'certa')
  await game.close()
}, 20_000)

test('V29 M2: prevê “De 40”; tira o pedaço 18; 20 e 38 voltam; 29', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'De 40')
  await game.tap('Pedaço da diferença, 18, na barra do maior')
  await game.digita(20)
  expect(game.fala()).toBe(
    'Metade da soma não confere a diferença: o maior tem 18 a mais que o menor.',
  )
  await game.digita(38)
  expect(game.fala()).toBe(
    'Metade da soma mais o pedaço inteiro passa da conta: o pedaço também foi repartido.',
  )
  await game.digita(29)
  await fronteira(game, item, 'diferente')
  await game.close()
}, 20_000)
