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
import { arqPitagorasFala } from '@sistemazero/core/activity-games/explorador/q1'
import {
  visInducaoFala,
  visPolinomioFala,
  visRecorrenciaFala,
} from '@sistemazero/core/activity-games/explorador/w1'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/** O momento como o curso o usa: o catálogo do Realizador, com o caso próprio do módulo 7. */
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
  const said: string[] = []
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
  const has = (label: string) => el(label) !== null
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    el,
    has,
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
  expect(painel === null).toBe(false)
  expect(painel?.textContent).toContain(previsao.pergunta)
  expect(previsao.opcoes).toContain(texto)
  await game.press(
    game.buttons(painel ?? undefined).find((botao) => botao.textContent === texto),
    `previsão ${texto}`,
  )
  expect(game.el('Antes de fazer, preveja') === null).toBe(true)
  expect(game.el(`Sua previsão: ${texto}`) === null).toBe(false)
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
  expect(painel() === undefined).toBe(false)
  expect(painel()?.textContent).toContain(s.contexto)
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
  expect(razao(0) === undefined).toBe(true)
  for (const i of [0, 1, 2].filter((k) => k !== resposta.metodo)) {
    await game.press(metodo(i), `caminho ${i}`)
    expect(game.fala()).toBe(resposta.falasMetodos[i])
    expect(game.passou()).toBe(false)
    expect(metodo(i)?.classList.contains('fg-wrong')).toBe(true)
    expect(razao(0) === undefined).toBe(true)
  }
  await game.press(metodo(resposta.metodo), 'caminho certo')
  expect(game.fala()).toBe(resposta.falasMetodos[resposta.metodo])
  expect(metodo(resposta.metodo)?.textContent).toBe(`${s.metodos[resposta.metodo]}mesma ideia`)
  expect(painel()?.textContent).toContain(s.pergunta)
  expect([0, 1, 2].every((i) => razao(i) !== undefined)).toBe(true)
  for (const i of [0, 1, 2].filter((k) => k !== resposta.certa)) {
    await game.press(razao(i), `razão ${i}`)
    expect(game.fala()).toBe(resposta.falas[i])
    expect(game.passou()).toBe(false)
    expect(razao(i)?.classList.contains('fg-wrong')).toBe(true)
  }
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
  brinquedo: (game: Jogo) => Promise<void>,
) {
  const item = momento(aula, m)
  const game = await mount(item)
  await preve(game, item, prevista)
  await brinquedo(game)
  await situacao(game, item, prevista)
  await game.close()
}

/** Um separador numa posição (as duas contam de 1). */
async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}
async function fazer(game: Jogo, forma: string, pintura: string) {
  await game.tap(forma)
  await game.tap(pintura)
  await game.tap('Fazer cartão')
}

test('R37 M1: prevê “Passa de 50”; o cateto recusado; 32 volta; 3136, sem antecipar; 32 e 50 voltam; 56; a situação', () =>
  joga(37, 1, 'Passa de 50', async (game) => {
    await game.tap('Lado: lado 33')
    expect(game.said.at(-1)).toBe(arqPitagorasFala.cateto)
    await game.tap('Lado: diagonal 65')
    expect(game.fala()).toBe(
      'A diagonal é a hipotenusa. Os quadrados: 4225 e 1089. Quanto sobra para o quadrado do outro lado?',
    )
    // `semAntecipar`: o pedido do lado não diz o quadrado antes de ele ser registrado.
    expect(game.container.textContent).toContain('que número vezes ele mesmo dá esse quadrado?')
    expect(game.container.textContent?.includes('3136')).toBe(false)
    await game.digita(32)
    expect(game.fala()).toBe('Isso tira os lados. Aqui são os quadrados, não os lados.')
    await game.digita(3136)
    expect(game.container.textContent).toContain('que número vezes ele mesmo dá 3136?')
    await game.digita(32)
    expect(game.fala()).toBe('32 = 65 − 33 tira os lados. 32 × 32 = 1024, não 3136.')
    await game.digita(50)
    expect(game.fala()).toBe('50 × 50 = 2500: falta para 3136.')
    await game.digita(56)
  }))

test('R37 M2: prevê “Menor”; a hipotenusa; 50 e 39 voltam; 80; a situação', () =>
  joga(37, 2, 'Menor', async (game) => {
    await game.tap('Lado: diagonal 89')
    expect(game.fala()).toBe('A diagonal 89 é a hipotenusa. Quanto mede o outro lado?')
    await game.digita(50)
    expect(game.fala()).toBe(
      '89 − 39 = 50 tira os lados. 50 × 50 = 2500, e o quadrado do outro lado é 7921 − 1521.',
    )
    await game.digita(39)
    expect(game.fala()).toBe('39 é o lado que já está no retângulo. Falta o outro lado.')
    await game.digita(80)
  }))

test('R38 M1: prevê “Mais”; 5 objetos em 7 posições; a fila repetida volta; 4 filas; 42 e 4 voltam; 21; a situação', () =>
  joga(38, 1, 'Mais', async (game) => {
    expect(game.container.textContent).toContain('5 objetos iguais, 3 caixas')
    expect(game.container.textContent).toContain('caixa vazia vale')
    expect(game.has('Posição 7')).toBe(true)
    expect(game.has('Posição 8')).toBe(false)
    await poe(game, 1, 1)
    await poe(game, 2, 2)
    expect(game.said.at(-1)).toBe('Nova: 0, 0, 5. Monte outra fila.')
    await poe(game, 2, 1)
    await poe(game, 1, 2)
    expect(game.said.at(-1)).toBe(
      'Os separadores são iguais: trocar um pelo outro dá a mesma fila, 0, 0, 5.',
    )
    await poe(game, 1, 1)
    await poe(game, 2, 3)
    await poe(game, 1, 2)
    await poe(game, 2, 4)
    expect(game.said.at(-1)).toBe('Nova: 1, 1, 3. Monte outra fila.')
    await poe(game, 1, 3)
    await poe(game, 2, 7)
    expect(game.fala()).toBe(
      'Já são 4 filas diferentes, e há muitas mais. Agora conte sem listar: 7 posições, escolha 2. 7 × 6 ÷ 2 = ?',
    )
    expect(game.container.textContent).toContain('7 × 6 ÷ 2 =')
    await game.digita(42)
    expect(game.fala()).toBe(
      '7 × 6 = 42 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
    )
    await game.digita(4)
    expect(game.fala()).toBe('4 são as filas da sua lista. A conta é de todas as filas possíveis.')
    await game.digita(21)
  }))

test('R38 M2: prevê “Mais jeitos”; 9 objetos, 1 reservado em cada; a fila 1, 3, 5; 55 e 56 voltam; 28; a situação', () =>
  joga(38, 2, 'Mais jeitos', async (game) => {
    expect(game.container.textContent).toContain('9 objetos iguais, 3 caixas')
    expect(game.container.textContent).toContain('pelo menos 1 em cada')
    expect(game.has('Posição 8')).toBe(true)
    await poe(game, 1, 1)
    await poe(game, 2, 4)
    expect(game.fala()).toBe(
      'Esta fila é a distribuição 1, 3, 5. Quantas filas diferentes existem?',
    )
    expect(game.container.textContent).toContain('As caixas ficaram com 1, 3, 5.')
    await game.digita(55)
    expect(game.fala()).toBe('55 põe os 9 na fila, com caixa vazia. Aqui 3 já estão reservados.')
    await game.digita(56)
    expect(game.fala()).toBe(
      '8 × 7 = 56 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
    )
    await game.digita(28)
  }))

test('R39 M1: prevê “Basta”; a regra “todo quadrado é listrado”; liso volta; o desenho listrado; a situação', () =>
  joga(39, 1, 'Basta', async (game) => {
    await game.tap('A regra: todo quadrado é listrado')
    expect(game.fala()).toBe('A regra: todo quadrado é listrado. Agora toque no cartão.')
    await game.tap('O cartão')
    expect(game.fala()).toBe('O cartão é um quadrado. Como ele é por dentro?')
    await game.tap('liso')
    expect(game.fala()).toBe('Liso iria contra a regra: ela fala de todos os quadrados.')
    await game.tap('listrado')
    await game.tap('Desenho liso')
    await game.tap('Lacuna do registro')
    expect(game.fala()).toBe(
      'O registro repete a conclusão: pela regra, um quadrado não pode ser liso.',
    )
    await game.tap('Desenho listrado')
    await game.tap('Lacuna do registro')
  }))

test('R39 M2: prevê “Dá”; a regra “todo círculo é liso”; o contraexemplo liso abre a situação', () =>
  joga(39, 2, 'Dá', async (game) => {
    expect(game.container.textContent).toContain('Concluir')
    await fazer(game, 'círculo', 'listrado')
    expect(game.fala()).toBe('Quebra a regra: todo círculo é liso.')
    await fazer(game, 'círculo', 'liso')
    await fazer(game, 'quadrado', 'listrado')
    expect(game.fala()).toBe(
      'Respeita a regra: ela só fala de círculos. Teste outras formas lisas.',
    )
    await fazer(game, 'triângulo', 'liso')
    expect(game.has('Sim')).toBe(false)
    expect(game.has('Não')).toBe(false)
  }))

test('R40 M1: prevê “Não passa”; x = 1 recusado; x = 2; 6, 62 e 20 voltam; 8, 12, 27; a situação', () =>
  joga(40, 1, 'Não passa', async (game) => {
    expect(game.container.textContent).toContain('P(x) = x³ + 6x + 7')
    await game.tap('x = 1')
    expect(game.said.at(-1)).toBe(visPolinomioFala.x(3))
    await game.tap('x = 2')
    expect(game.fala()).toBe('Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?')
    expect(game.container.textContent).toContain('P(2) = 2³ + 6 · 2 + 7')
    await game.digita(6)
    expect(game.fala()).toBe('2³ não é 3 · 2: são três fatores 2 multiplicados.')
    await game.digita(8)
    expect(game.fala()).toBe('Isso: 2³ = 8. E a parcela 6x, com x = 2?')
    await game.digita(62)
    expect(game.fala()).toBe('6x é 6 vezes x, não o número 62.')
    await game.digita(12)
    expect(game.fala()).toBe('Isso. Agora some as três parcelas.')
    await game.digita(20)
    expect(game.fala()).toBe('Faltou o 7: o termo constante também entra.')
    await game.digita(27)
    expect(game.el('O resto')?.textContent).toContain('27')
  }))

test('R40 M2: prevê “Aumenta”; x = 2; 9 e 27 voltam; 21; a situação', () =>
  joga(40, 2, 'Aumenta', async (game) => {
    expect(game.container.textContent).toContain('P(x) = x³ + 5x + 3')
    await game.tap('x = 2')
    expect(game.fala()).toBe('Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.')
    await game.digita(9)
    expect(game.fala()).toBe('9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.')
    await game.digita(27)
    expect(game.fala()).toBe('27 era o resto de x³ + 6x + 7. Aqui as parcelas mudaram.')
    await game.digita(21)
    expect(game.el('O resto')?.textContent).toContain('21')
  }))

test('R41 M1: prevê “Passa de 30”; a máquina por toques; 3 e 15 voltam; 11, 18, 29; a situação', () =>
  joga(41, 1, 'Passa de 30', async (game) => {
    expect(game.container.textContent).toContain('a₁ = 4, a₂ = 7')
    await game.tap('a₂ = 7')
    await game.tap('Entrada 1 da máquina, vazia')
    expect(game.said.at(-1)).toBe('Isso. E a outra entrada?')
    await game.tap('a₁ = 4')
    await game.tap('Entrada 2 da máquina, vazia')
    expect(game.fala()).toBe(visRecorrenciaFala.cheia(2))
    await game.digita(3)
    expect(game.fala()).toBe('A máquina soma, não subtrai.')
    await game.digita(11)
    expect(game.fala()).toBe('Isso: a₃ = 11. Agora o a₄: quais dois termos vão para a máquina?')
    await game.tap('a₃ = 11')
    await game.tap('Entrada 1 da máquina, vazia')
    await game.tap('a₂ = 7')
    await game.tap('Entrada 2 da máquina, vazia')
    expect(game.fala()).toBe(visRecorrenciaFala.cheia(3))
    await game.digita(15)
    expect(game.fala()).toBe('15 = 11 + 4: pulou o a₂. A regra usa os dois vizinhos de trás.')
    await game.digita(18)
    await game.tap('a₄ = 18')
    await game.tap('Entrada 1 da máquina, vazia')
    await game.tap('a₃ = 11')
    await game.tap('Entrada 2 da máquina, vazia')
    await game.digita(29)
    expect(game.el('a₅ = 29') === null).toBe(false)
  }))

test('R41 M2: prevê “Sobe 6”; sem a máquina; 14 e 19 mostram a conta; 13, 20, 33; a situação', () =>
  joga(41, 2, 'Sobe 6', async (game) => {
    expect(game.el('Entrada 1 da máquina') === null).toBe(true)
    await game.digita(14)
    expect(game.fala()).toBe(
      '14 = 7 + 7: somou o último com ele mesmo. A regra soma os dois anteriores.',
    )
    expect(game.container.textContent).toContain('7 + 7 = 14')
    await game.digita(13)
    expect(game.fala()).toBe('Isso: a₃ = 13. E o a₄?')
    await game.digita(19)
    expect(game.fala()).toBe('19 = 13 + 6: pulou o a₂. Use os dois termos logo antes do a₄.')
    await game.digita(20)
    await game.digita(40)
    expect(game.fala()).toBe(
      '40 = 20 + 20: somou o último com ele mesmo. A regra soma os dois anteriores.',
    )
    await game.digita(33)
    expect(game.el('a₅ = 33') === null).toBe(false)
  }))

test('R42 M1: prevê “Não passa”; a camada 3 primeiro recusada; cinco camadas; 16 volta; 25; a situação', () =>
  joga(42, 1, 'Não passa', async (game) => {
    await game.tap('Camada 3')
    await game.tap('Quadrado de lado 0')
    expect(game.said.at(-1)).toBe(visInducaoFala.errada(3, 0))
    expect(game.state().play).toMatchObject({ camadas: [] })
    for (const v of [1, 3, 5, 7, 9]) {
      await game.tap(`Camada ${v}`)
      await game.tap('Quadrado de lado')
    }
    expect(game.fala()).toBe('Lado 5! Quantos quadradinhos somam as 5 camadas? Use o teclado.')
    expect(game.container.textContent).toContain('1 + 3 + 5 + 7 + 9 =')
    await game.digita(16)
    expect(game.fala()).toBe('16 é o quadrado 4 × 4: falta a camada 9.')
    await game.digita(25)
  }))

test('R42 M2: prevê “Ímpar”; 2k mostra o canto; k² + 1 volta; 35 volta; 36; a situação', () =>
  joga(42, 2, 'Ímpar', async (game) => {
    expect(game.container.textContent).toContain('k = 5')
    await game.tap('Camada nova: 2k')
    expect(game.said.at(-1)).toBe('2k = 10 cobre os dois braços de 5, mas o canto fica vazio.')
    await game.tap('Camada nova: 2k + 1')
    expect(game.fala()).toBe(visInducaoFala.camadaCerta)
    await game.tap('Quadrado: k² + 1')
    expect(game.said.at(-1)).toBe(
      'k² + 1 só junta 1 quadradinho. Com k = 5 dá 26, e o desenho tem 25 + 11.',
    )
    await game.tap('Quadrado: (k + 1)²')
    expect(game.fala()).toBe('k² + 2k + 1 = (k + 1)². Confira com k = 5: quanto dá 25 + 11?')
    await game.digita(35)
    expect(game.fala()).toBe('25 + 10 esquece o canto: a camada tem 11.')
    await game.digita(36)
  }))
