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

/**
 * O módulo 6 do Realizador (aulas 31 a 36, `rv6-casos.ts`, revisão de 22/12/2026) jogado só com
 * toques, num DOM isolado: a previsão, o brinquedo com o caso próprio (os erros típicos com a fala
 * exata) e a situação nova até passar.
 */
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
  for (const i of [0, 1, 2].filter((k) => k !== resposta.metodo)) {
    await game.press(metodo(i), `caminho ${i}`)
    expect(game.fala()).toBe(resposta.falasMetodos[i])
    expect(game.passou()).toBe(false)
    expect(metodo(i)?.classList).toContain('fg-wrong')
    expect(metodo(i)?.getAttribute('aria-pressed')).toBe('true')
    expect(razao(0)).toBeUndefined()
  }
  await game.press(metodo(resposta.metodo), 'caminho certo')
  expect(game.fala()).toBe(resposta.falasMetodos[resposta.metodo])
  expect(game.passou()).toBe(false)
  expect(metodo(resposta.metodo)?.textContent).toBe(`${s.metodos[resposta.metodo]}mesma ideia`)
  expect(metodo(resposta.metodo)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(s.pergunta)
  expect([0, 1, 2].every((i) => razao(i) !== undefined)).toBe(true)
  for (const i of [0, 1, 2].filter((k) => k !== resposta.certa)) {
    await game.press(razao(i), `razão ${i}`)
    expect(game.fala()).toBe(resposta.falas[i])
    expect(game.passou()).toBe(false)
    expect(razao(i)?.classList).toContain('fg-wrong')
    expect(razao(i)?.getAttribute('aria-pressed')).toBe('true')
  }
  await game.press(razao(resposta.certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(resposta.certa)?.disabled).toBe(true)
}

test('R31 M1: prevê “Não passa”; 3/6 volta; 3/9; tira uma A; 3/9 volta; 2/8; 1/9 volta; 6/72; a situação', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.fracao(3, 6)
  expect(game.fala()).toBe('Embaixo vão todas as peças, A e B juntas.')
  await game.fracao(3, 9)
  await game.tap('Peça A')
  expect(game.state().play).toMatchObject({ tirada: 1 })
  await game.fracao(3, 9)
  expect(game.fala()).toBe('A A que saiu não voltou: a urna não é mais a do começo.')
  await game.fracao(2, 8)
  await game.fracao(1, 9)
  expect(game.fala()).toBe('Isso usa 3/9 nas duas. A 2ª chance é a da urna depois da retirada.')
  await game.fracao(6, 72)
  await situacao(game, item, 'Não passa')
  await game.close()
})

test('R31 M2: prevê “A mesma”; tira uma A; 4/9 volta; 3/9; 4/25 volta; 12/90; a situação', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, 'A mesma')
  await game.tap('Tirar uma A da urna')
  await game.fracao(4, 9)
  expect(game.fala()).toBe('Uma A saiu: conte as A que sobraram.')
  await game.fracao(3, 9)
  await game.fracao(4, 25)
  expect(game.fala()).toBe('Isso usa 4/10 nas duas. A 2ª chance é a da urna depois da retirada.')
  await game.fracao(12, 90)
  await situacao(game, item, 'A mesma')
  await game.close()
})

test('R32 M1: prevê “Não dá”; 4 jogadas; 6 volta; sobra 1; 0 volta; 1; a situação', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (const jogada of ['Põe 2 peças', 'Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  expect(game.fala()).toBe(
    'Olhe o histórico: o que todos os números têm em comum? Registro: 13 em pares, sobra quanto?',
  )
  await game.digita(6)
  expect(game.fala()).toBe('Esses são os pares. A sobra é o que ficou fora deles.')
  await game.digita(1)
  await game.digita(0)
  expect(game.fala()).toBe('+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.')
  await game.digita(1)
  await situacao(game, item, 'Não dá')
  await game.close()
})

test('R32 M2: prevê “Dá”; 4 passes; 70 volta; 19; 19 volta; 20; a situação', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (let k = 0; k < 4; k++) await game.tap('Passa 1 de b para a')
  await game.digita(70)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar.')
  await game.digita(19)
  await game.digita(19)
  expect(game.fala()).toBe('Essa é a soma do começo. Agora some os dois números do alvo.')
  await game.digita(20)
  await situacao(game, item, 'Dá')
  await game.close()
})

test('R33 M1: prevê “Vários”; 5 e 3 recusado; 6 e 2; 4 volta; 8, 4; 6 volta; 12; a situação', async () => {
  const item = momento(33, 1)
  const game = await mount(item)
  await preve(game, item, 'Vários')
  await game.tap('Par 5 e 3')
  expect(game.said.at(-1)).toBe('5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 4.')
  await game.tap('Par 6 e 2')
  expect(game.fala()).toBe('O ponto cai na linha. Volte ao enunciado: 6 + 2 = ?')
  await game.digita(4)
  expect(game.fala()).toBe('4 é a diferença. Aqui é a soma: o maior mais o menor.')
  await game.digita(8)
  await game.digita(4)
  await game.digita(6)
  expect(game.fala()).toBe('Aqui são dois maiores: maior + maior.')
  await game.digita(12)
  await situacao(game, item, 'Vários')
  await game.close()
})

test('R33 M2: prevê “Acima”; 5 e 2 recusado; 4 e 3; 3 volta; 4; a situação', async () => {
  const item = momento(33, 2)
  const game = await mount(item)
  await preve(game, item, 'Acima')
  await game.tap('Par 5 e 2')
  expect(game.said.at(-1)).toBe('5 + 2 = 7, mas 5 − 2 = 3: diferença 3, não 1.')
  await game.tap('Par 4 e 3')
  expect(game.fala()).toBe('Achou o par que cumpre as duas condições. Leia o maior dele.')
  await game.digita(3)
  expect(game.fala()).toBe('Confira: a pergunta pede o maior do par.')
  await game.digita(4)
  await situacao(game, item, 'Acima')
  await game.close()
})

test('R34 M1: prevê “Igual”; 300 na barra; 30 volta; 60, 360; nova barra; 75 volta; 90; 270; a situação', async () => {
  const item = momento(34, 1)
  const game = await mount(item)
  await preve(game, item, 'Igual')
  expect(game.container.textContent).toContain('100% = 300')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.digita(30)
  expect(game.fala()).toBe('30 é 10%, uma coluna só. 20% são duas colunas.')
  await game.digita(60)
  await game.digita(360)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(75)
  expect(game.fala()).toBe('75 é 25% de 300. Os 25% são do novo valor, 360.')
  await game.digita(90)
  await game.digita(270)
  await situacao(game, item, 'Igual')
  await game.close()
})

test('R34 M2: prevê “Fica abaixo”; 520 na barra; 3 colunas, nova barra, um quarto; 546 volta; 507; a situação', async () => {
  const item = momento(34, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica abaixo')
  expect(game.container.textContent).toContain('100% = 520')
  for (let k = 0; k < 3; k++) await game.tap('Lugar de coluna nova')
  expect(game.fala()).toBe('Três colunas: 30% a mais. Agora a base mudou: toque em Nova barra.')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  expect(game.fala()).toBe('Agora digite o resultado: quanto ficou?')
  await game.digita(546)
  expect(game.fala()).toBe('Os 25% são do novo valor, não de 520.')
  await game.digita(507)
  await situacao(game, item, 'Fica abaixo')
  await game.close()
})

test('R35 M1: prevê “Não passam”; avança x; empate em 6; 15 e 12 voltam; 9, 6; a situação', async () => {
  const item = momento(35, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passam')
  for (let k = 0; k < 6; k++) await game.tap('Avançar x um passo')
  await game.tap('x = 6: f dá 15, g dá 15')
  expect(game.fala()).toBe(
    'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.',
  )
  await game.digita(15)
  expect(game.fala()).toBe('Esse número é a saída. Aqui é o lado direito sem o x: x + 9 menos x.')
  await game.digita(9)
  await game.digita(12)
  expect(game.fala()).toBe('Tire 3 dos dois lados; não some.')
  await game.digita(6)
  await situacao(game, item, 'Não passam')
  await game.close()
})

test('R35 M2: prevê “Vem antes”; empate em 5; 11 e 6 voltam; 5; a situação', async () => {
  const item = momento(35, 2)
  const game = await mount(item)
  await preve(game, item, 'Vem antes')
  for (let k = 0; k < 5; k++) await game.tap('Avançar x um passo')
  await game.tap('x = 5: f dá 11, g dá 11')
  await game.digita(11)
  expect(game.fala()).toBe('Esse número é a saída das duas regras. A pergunta pede a entrada x.')
  await game.digita(6)
  expect(game.fala()).toBe('6 é a saída de g em x = 0. Leia o x da coluna do empate.')
  await game.digita(5)
  await situacao(game, item, 'Vem antes')
  await game.close()
})

test('R36 M1: prevê “Passa”; liga os lados; cobre com toques; 2 e 120 voltam; 4, 240; a situação', async () => {
  const item = momento(36, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  expect(game.container.textContent).toContain('menor: área 60')
  for (const [menor, maior] of [
    [8, 16],
    [15, 30],
    [17, 34],
  ]) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.')
  await game.tap('Cópia do menor')
  await game.tap('Espaço 1 do maior, vazio')
  for (const espaco of [2, 3, 4]) await game.tap(`Espaço ${espaco} do maior, vazio`)
  await game.digita(2)
  expect(game.fala()).toBe('2 é o fator do lado. Conte as cópias que cobrem o maior.')
  await game.digita(4)
  await game.digita(120)
  expect(game.fala()).toBe(
    '120 = 60 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
  )
  await game.digita(240)
  await situacao(game, item, 'Passa')
  await game.close()
})

test('R36 M2: prevê “Muda”; liga os lados; 96 volta; 192; a situação', async () => {
  const item = momento(36, 2)
  const game = await mount(item)
  await preve(game, item, 'Muda')
  expect(game.container.textContent).toContain('menor: área 48')
  await game.tap('Lado 16 do menor')
  await game.tap('Lado 32 do maior')
  await game.tap('Lado 10 do menor')
  await game.tap('Lado 20 do maior')
  await game.tap('Lado 20 do maior')
  await game.tap('Lado 10 do menor')
  expect(game.fala()).toBe('Razão 2 nos três lados. Qual é a área do maior?')
  await game.digita(96)
  expect(game.fala()).toBe('96 = 48 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.')
  await game.digita(192)
  await situacao(game, item, 'Muda')
  await game.close()
})
