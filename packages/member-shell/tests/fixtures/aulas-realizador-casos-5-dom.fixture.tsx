import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_REALIZADOR } from '@sistemazero/core/activity-games/aulas-realizador'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/** O momento como o curso usa (`AULAS_REALIZADOR`: o protótipo com o caso próprio do `rv5-casos.ts`). */
function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos caminhos e das razões da situação). Como o palco: o que decide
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
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    fracao,
    espera,
    el,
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia, os 3 caminhos e a
 * comparação com a previsão). Cada caminho que não serve treme e o Zappy diz a fala dele; o
 * caminho certo ganha o selo “mesma ideia”, o Zappy diz por que ele serve e aparecem a pergunta e
 * as 3 razões; cada razão errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situacao(game: Jogo, item: AulaFaiscaMomento, prevista: string) {
  const { previsao, situacao: s } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const resposta = solucao.situacao
  const certa = previsao.opcoes.indexOf(prevista) === solucao.previsao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(s.contexto)
  expect(painel()?.textContent).toContain('Qual caminho usa a mesma matemática da aula?')
  expect(painel()?.textContent).toContain(
    certa
      ? `Sua previsão: ${prevista}. Deu certo!`
      : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`,
  )
  const metodo = (i: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          botao.textContent === s.metodos[i] || botao.textContent === `${s.metodos[i]}mesma ideia`,
      )
  const razao = (i: number) =>
    game.buttons(painel()).find((botao) => botao.textContent === `${'ABC'[i]}${s.razoes[i]}`)
  expect([0, 1, 2].every((i) => metodo(i) !== undefined)).toBe(true)
  expect(razao(0)).toBeUndefined()
  // Os caminhos que não usam a mesma matemática: tremem, e o Zappy diz por quê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.metodo)) {
    await game.press(metodo(i), `caminho ${i}`)
    expect(game.fala()).toBe(resposta.falasMetodos[i])
    expect(game.passou()).toBe(false)
    expect(metodo(i)?.classList).toContain('fg-wrong')
    expect(metodo(i)?.getAttribute('aria-pressed')).toBe('true')
    expect(razao(0)).toBeUndefined()
  }
  // O caminho certo: ganha o selo, e aparecem a pergunta e as 3 razões.
  await game.press(metodo(resposta.metodo), 'caminho certo')
  expect(game.fala()).toBe(resposta.falasMetodos[resposta.metodo])
  expect(game.passou()).toBe(false)
  expect(metodo(resposta.metodo)?.textContent).toBe(`${s.metodos[resposta.metodo]}mesma ideia`)
  expect(metodo(resposta.metodo)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(s.pergunta)
  expect([0, 1, 2].every((i) => razao(i) !== undefined)).toBe(true)
  // As razões erradas: tremem, e o Zappy diz o porquê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.certa)) {
    await game.press(razao(i), `razão ${i}`)
    expect(game.fala()).toBe(resposta.falas[i])
    expect(game.passou()).toBe(false)
    expect(razao(i)?.classList).toContain('fg-wrong')
    expect(razao(i)?.getAttribute('aria-pressed')).toBe('true')
  }
  // A certa passa, com a festa.
  await game.press(razao(resposta.certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(resposta.certa)?.disabled).toBe(true)
}

/** Joga um momento: a previsão, o brinquedo e a situação nova. */
async function joga(
  aula: number,
  m: 1 | 2,
  prevista: string,
  brinquedo: (game: Jogo, item: AulaFaiscaMomento) => Promise<void>,
) {
  const item = momento(aula, m)
  const game = await mount(item)
  await preve(game, item, prevista)
  await brinquedo(game, item)
  await situacao(game, item, prevista)
  await game.close()
}

test('R25 M1: prevê “Passa”; tira o pedaço 17; 48 volta; 14, 7; devolve; 31 volta; 24; a situação', () =>
  joga(25, 1, 'Passa', async (game) => {
    await game.tap('Pedaço da diferença, 17, na barra do maior')
    await game.digita(48)
    expect(game.fala()).toBe('O pedaço sai da soma: tire, não some.')
    await game.digita(14)
    expect(game.fala()).toBe('Isso: 14 nas duas barras iguais juntas. Reparta: 14 ÷ 2 = ?')
    await game.digita(7)
    await game.tap('Devolver o pedaço')
    await game.digita(31)
    expect(game.fala()).toBe('31 é a soma dos dois.')
    await game.digita(24)
  }))

test('R25 M2: prevê “Não passa”; tira o pedaço 12; 19 e 31 voltam; 25; a situação', () =>
  joga(25, 2, 'Não passa', async (game) => {
    await game.tap('Pedaço da diferença, 12, na barra do maior')
    await game.digita(19)
    expect(game.fala()).toBe(
      '19 é a metade da soma: assim os dois seriam iguais, e a diferença é 12.',
    )
    await game.digita(31)
    expect(game.fala()).toBe(
      '19 + 12 conta o pedaço demais: a metade da soma já tem metade do pedaço.',
    )
    await game.digita(25)
  }))

test('R26 M1: prevê “Uma”; o bloco; 8 blocos; 0 volta; 1; o círculo volta; a estrela; 26 volta; o 28; a situação', () =>
  joga(26, 1, 'Uma', async (game) => {
    expect(game.container.textContent).toContain('Mesmo símbolo')
    await game.tap('Posição 1: estrela')
    await game.tap('Posição 2: círculo')
    await game.tap('Posição 3: quadrado')
    for (let k = 0; k < 8; k++) await game.tap('Pular mais 1 bloco')
    await game.tap('Parar aqui')
    expect(game.fala()).toBe('8 blocos chegam ao 24. Complete o registro: quanto sobra até o 25?')
    await game.digita(0)
    expect(game.fala()).toBe(
      'Com sobra zero, o 25 fecharia um bloco. Confira onde param os blocos inteiros.',
    )
    await game.digita(1)
    expect(game.fala()).toBe('Sobra 1: só o 25, o 1º depois do 24. Qual símbolo fica no 25?')
    await game.tap('círculo')
    expect(game.fala()).toBe(
      'O círculo é o 2º do bloco: seria sobra 2. Confira a sobra do registro.',
    )
    await game.tap('estrela')
    expect(game.fala()).toBe(
      'Isso: sobra 1, o 1º do bloco. Agora generalize: de 26 a 30, onde mais há estrela?',
    )
    await game.tap('Posição 26')
    expect(game.fala()).toBe('26 − 25 = 1: anda 1 dentro do bloco. É círculo.')
    await game.tap('Posição 28')
  }))

test('R26 M2: prevê “Não tem”; 13 blocos; a estrela volta; o quadrado; a situação', () =>
  joga(26, 2, 'Não tem', async (game) => {
    for (let k = 0; k < 13; k++) await game.tap('Pular mais 1 bloco')
    await game.tap('estrela')
    expect(game.fala()).toBe(
      'A estrela abre cada bloco. Confira se depois dos blocos inteiros sobra alguma posição.',
    )
    await game.tap('quadrado')
  }))

test('R27 M1: prevê “Menor”; anda até B = (18, 24); 42 volta; 900 e 30; a situação', () =>
  joga(27, 1, 'Menor', async (game) => {
    for (let k = 0; k < 3; k++) await game.tap('Para a direita 6')
    for (let k = 0; k < 4; k++) await game.tap('Para cima 6')
    await game.digita(42)
    expect(game.fala()).toBe('Somar os lados não dá AB. Some os números dos dois quadrados.')
    await game.digita(900)
    await game.digita(30)
  }))

test('R27 M2: prevê “Passa de 60”; cada quadrado vale 13; 91 volta; 65; a situação', () =>
  joga(27, 2, 'Passa de 60', async (game) => {
    for (let k = 0; k < 4; k++) await game.tap('Para a direita 13')
    for (let k = 0; k < 3; k++) await game.tap('Para cima 13')
    expect(game.fala()).toBe('Chegou em B! Os lados medem 52 e 39. Quanto mede a reta AB?')
    await game.digita(91)
    expect(game.fala()).toBe('Pela malha são 91: os dois lados somados. AB é a reta, mais curta.')
    await game.digita(65)
  }))

test('R28 M1: prevê “7, um por lado”; 4 diagonais; 7 volta; 5; 1260 volta; 900; a situação', () =>
  joga(28, 1, '7, um por lado', async (game) => {
    for (const c of [3, 4, 5, 6]) await game.tap(`Canto ${c}`)
    expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(5)
    await game.digita(7)
    expect(game.fala()).toBe('7 são os lados. Conte os triângulos pintados.')
    await game.digita(5)
    await game.digita(1260)
    expect(game.fala()).toBe('7 × 180 conta um triângulo por lado; de um canto saem menos.')
    await game.digita(900)
  }))

test('R28 M2: prevê “Mais 180°”; o decágono; 1800 volta; 1440; a situação', () =>
  joga(28, 2, 'Mais 180°', async (game) => {
    for (const c of [3, 4, 5, 6, 7, 8, 9]) await game.tap(`Canto ${c}`)
    expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(8)
    await game.digita(1800)
    expect(game.fala()).toBe('10 × 180 conta um triângulo por lado. De um canto saem menos.')
    await game.digita(1440)
  }))

test('R29 M1: prevê “Não passa”; duas camadas; 23 volta; 42; três despejos; 21 volta; 14; a situação', () =>
  joga(29, 1, 'Não passa', async (game) => {
    await game.tap('Mais uma camada')
    await game.tap('Mais uma camada')
    await game.digita(23)
    expect(game.fala()).toBe('Somar base e altura não conta cubinhos. Conte as camadas do prisma.')
    await game.digita(42)
    for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
    await game.digita(21)
    expect(game.fala()).toBe('21 é a área da base, não o volume da pirâmide.')
    await game.digita(14)
  }))

test('R29 M2: prevê “Não passa”; base 60; 120 volta; 40; a situação', () =>
  joga(29, 2, 'Não passa', async (game) => {
    await game.tap('Mais uma camada')
    await game.tap('Mais uma camada')
    await game.espera(1700)
    for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
    await game.digita(120)
    expect(game.fala()).toBe('120 é o prisma inteiro. A pirâmide enche uma parte dele.')
    await game.digita(40)
  }))

test('R30 M1: prevê “Passa de 10”; a tabela 5 × 3, sem proibido; 8 volta; 15; a situação', () =>
  joga(30, 1, 'Passa de 10', async (game) => {
    expect(game.el('Par proibido')).toBeNull()
    for (const s of ['estrela', 'lua', 'coração', 'gota', 'raio'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    expect(game.said.at(-1)).toBe('Tabela pronta. Complete o registro: quantos pares ao todo?')
    await game.digita(8)
    expect(game.fala()).toBe(
      'Somar símbolos e molduras conta as peças, não os pares. Cada linha tem uma casa por moldura.',
    )
    await game.digita(15)
  }))

test('R30 M2: prevê “Só 1”; a tabela 5 × 4 com o raio no quadrado proibido; 20 volta; 19; a situação', () =>
  joga(30, 2, 'Só 1', async (game) => {
    expect(game.el('Símbolo raio: testar cada moldura')).not.toBeNull()
    for (const s of ['estrela', 'lua', 'coração', 'gota', 'raio'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    await game.digita(20)
    expect(game.fala()).toBe('Essa conta inclui a casa do cadeado, e esse par não pode ser feito.')
    await game.digita(19)
  }))
