import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { RR3_AULAS } from '@sistemazero/core/activity-games/explorador/rr3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = RR3_AULAS[aula]?.[m - 1]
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
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos caminhos e das razões). Como o palco: o que decide (`onDecide`, ou uma
 * mudança que `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a
 * conferência do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
 * comparação da previsão). Um caminho que não usa a mesma matemática treme e o Zappy diz a fala
 * dele; o certo ganha o selo "mesma ideia", o Zappy diz a fala dele e aparecem a pergunta e as 3
 * razões; a razão errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  metodoErrado: number,
  razaoErrada: number,
) {
  const { situacao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { metodo: certo, certa } = solucao.situacao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(situacao.contexto)
  expect(painel()?.textContent).toContain('Qual caminho usa a mesma matemática da aula?')
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const metodo = (indice: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          (botao.textContent ?? '').replace(/mesma ideia$/, '') === situacao.metodos[indice],
      )
  const razao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${situacao.razoes[indice]}`)
  expect([0, 1, 2].every((indice) => metodo(indice))).toBe(true)
  expect(razao(0)).toBeUndefined()
  expect(painel()?.textContent).not.toContain(situacao.pergunta)

  // Um caminho que não serve: treme, o Zappy diz a fala dele e a situação continua.
  expect(metodoErrado).not.toBe(certo)
  await game.press(metodo(metodoErrado), `caminho ${metodoErrado}`)
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[metodoErrado])
  expect(game.passou()).toBe(false)
  expect(metodo(metodoErrado)?.classList).toContain('fg-wrong')
  expect(metodo(metodoErrado)?.getAttribute('aria-pressed')).toBe('true')
  expect(razao(0)).toBeUndefined()

  // O caminho certo: o selo, a fala dele; os caminhos travam; a pergunta e as 3 razões.
  await game.press(metodo(certo), `caminho ${certo} (certo)`)
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[certo])
  expect(game.fala()).toMatch(/^É a mesma (matemática|ideia) da aula/)
  expect(game.passou()).toBe(false)
  expect(metodo(certo)?.textContent).toBe(`${situacao.metodos[certo]}mesma ideia`)
  expect(metodo(certo)?.disabled).toBe(true)
  expect(metodo(metodoErrado)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(situacao.pergunta)
  expect([0, 1, 2].every((indice) => razao(indice))).toBe(true)

  // Uma razão errada: o cartão treme e o Zappy diz o porquê.
  expect(razaoErrada).not.toBe(certa)
  await game.press(razao(razaoErrada), `razão ${razaoErrada}`)
  expect(game.fala()).toBe(solucao.situacao.falas[razaoErrada])
  expect(game.passou()).toBe(false)
  expect(razao(razaoErrada)?.classList).toContain('fg-wrong')
  expect(razao(razaoErrada)?.getAttribute('aria-pressed')).toBe('true')

  // A certa passa, com a festa.
  await game.press(razao(certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(certa)?.disabled).toBe(true)
}

test('R36 M1 (V15): prevê “2 cópias”; liga os lados; cobre com toques; 2 e 12 voltam; 4, 24; a situação', async () => {
  const item = momento(36, 1)
  const game = await mount(item)
  await preve(game, item, '2 cópias')
  for (const [menor, maior] of [
    [3, 6],
    [4, 8],
    [5, 10],
  ]) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.')
  await game.tap('Cópia do menor')
  await game.tap('Espaço 1 do maior, vazio')
  for (const espaco of [2, 3, 4]) await game.tap(`Espaço ${espaco} do maior, vazio`)
  await game.digita(2)
  expect(game.fala()).toBe('O lado é que dobrou. Conte as cópias que cobrem o maior.')
  await game.digita(4)
  await game.digita(12)
  expect(game.fala()).toBe('12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.')
  await game.digita(24)
  await situa(game, item, 'diferente', 0, 2)
  await game.close()
})

test('R36 M2 (V15): prevê “Continua 4”; liga os lados; 24 volta; 48; a situação', async () => {
  const item = momento(36, 2)
  const game = await mount(item)
  await preve(game, item, 'Continua 4')
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 10 do maior')
  await game.tap('Lado 6 do menor')
  await game.tap('Lado 12 do maior')
  await game.tap('Lado 10 do maior')
  await game.tap('Lado 5 do menor')
  expect(game.fala()).toBe('Razão 2 nos três lados. Qual é a área do maior?')
  await game.digita(24)
  expect(game.fala()).toBe('24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.')
  await game.digita(48)
  await situa(game, item, 'certa', 2, 1)
  await game.close()
})

test('R37 M1 (V16): prevê “Exatamente 16”; a hipotenusa; 16 volta; 576; 36 volta; 24; a situação', async () => {
  const item = momento(37, 1)
  const game = await mount(item)
  await preve(game, item, 'Exatamente 16')
  await game.tap('Lado: diagonal 26')
  await game.digita(16)
  expect(game.fala()).toBe('Isso tira os lados. Aqui são os quadrados: 676 − 100.')
  await game.digita(576)
  await game.digita(36)
  expect(game.fala()).toBe('Um cateto é menor que a hipotenusa 26.')
  await game.digita(24)
  await situa(game, item, 'diferente', 0, 2)
  await game.close()
})

test('R37 M2 (V16): prevê “Dobra”; a hipotenusa 52; 32 volta; 48; a situação', async () => {
  const item = momento(37, 2)
  const game = await mount(item)
  await preve(game, item, 'Dobra')
  await game.tap('Lado: diagonal 52')
  await game.digita(32)
  expect(game.fala()).toBe(
    '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.',
  )
  await game.digita(48)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}

test('R38 M1 (V11): prevê “Menos de 9”; toque-toque; as 6 filas; 12 e 9 voltam; 6; a situação', async () => {
  const item = momento(38, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 9')
  for (const [a, b] of [
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
    [3, 4],
  ] as const) {
    await poe(game, 1, a)
    await poe(game, 2, b)
  }
  expect(game.fala()).toBe(
    'Todas na lista! Agora conte sem listar: 4 posições, escolha 2. 4 × 3 ÷ 2 = ?',
  )
  await game.digita(12)
  expect(game.fala()).toBe(
    '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
  )
  await game.digita(9)
  expect(game.fala()).toBe('3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.')
  await game.digita(6)
  await situa(game, item, 'certa', 2, 0)
  await game.close()
})

test('R38 M2 (V11): prevê “Dobram”; a fila 1, 2, 1; 30 e 3 voltam; 15; a situação', async () => {
  const item = momento(38, 2)
  const game = await mount(item)
  await preve(game, item, 'Dobram')
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  expect(game.fala()).toBe('Esta fila é a distribuição 1, 2, 1. Quantas filas diferentes existem?')
  await game.digita(30)
  expect(game.fala()).toBe(
    '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
  )
  await game.digita(3)
  expect(game.fala()).toBe('Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.')
  await game.digita(15)
  await situa(game, item, 'diferente', 1, 2)
  await game.close()
})

test('R40 M1 (V08): prevê “É preciso”; −2 recusado; x = 2; 6 e 12 voltam; 8, 4, 17; a situação', async () => {
  const item = momento(40, 1)
  const game = await mount(item)
  await preve(game, item, 'É preciso')
  await game.tap('x = −2')
  expect(game.said.at(-1)).toBe(
    'Em x = −2, x − 2 vale −4: a parcela com Q não some. O sinal engana.',
  )
  await game.tap('x = 2')
  expect(game.fala()).toBe('Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?')
  await game.digita(6)
  expect(game.fala()).toBe('2³ não é 3 · 2: são três fatores 2 multiplicados.')
  await game.digita(8)
  await game.digita(4)
  expect(game.fala()).toBe('Isso. Agora some as três parcelas.')
  await game.digita(12)
  expect(game.fala()).toBe('Faltou o 5: o termo constante também entra.')
  await game.digita(17)
  await situa(game, item, 'diferente', 1, 0)
  await game.close()
})

test('R40 M2 (V08): prevê “Serve”; x = 2; 9 e 17 voltam; 20; a situação', async () => {
  const item = momento(40, 2)
  const game = await mount(item)
  await preve(game, item, 'Serve')
  await game.tap('x = 2')
  expect(game.fala()).toBe('Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.')
  await game.digita(9)
  expect(game.fala()).toBe('9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.')
  await game.digita(17)
  expect(game.fala()).toBe('17 era o resto de x³ + 2x + 5. Aqui as parcelas mudaram.')
  await game.digita(20)
  await situa(game, item, 'certa', 0, 2)
  await game.close()
})

/** Toque-toque: o termo e a entrada da máquina. */
async function entra(game: Jogo, termo: string, entrada: 1 | 2) {
  await game.tap(termo)
  await game.tap(`Entrada ${entrada} da máquina, vazia`)
}

test('R41 M1 (V09): prevê “3”; a máquina por toque-toque; 2 e 31 voltam; 4, 7, 11; a situação', async () => {
  const item = momento(41, 1)
  const game = await mount(item)
  await preve(game, item, '3')
  await entra(game, 'a₂ = 3', 1)
  expect(game.said.at(-1)).toBe('Isso. E a outra entrada?')
  await entra(game, 'a₁ = 1', 2)
  expect(game.fala()).toBe('A máquina tem os dois. Quanto dá o a₃? Use o teclado.')
  await game.digita(2)
  expect(game.fala()).toBe('A máquina soma, não subtrai.')
  await game.digita(31)
  expect(game.fala()).toBe('31 junta os algarismos. A máquina soma os dois.')
  await game.digita(4)
  expect(game.fala()).toBe('Isso: a₃ = 4. Agora o a₄: quais dois termos vão para a máquina?')
  await entra(game, 'a₃ = 4', 1)
  await entra(game, 'a₂ = 3', 2)
  await game.digita(7)
  await entra(game, 'a₄ = 7', 1)
  await entra(game, 'a₃ = 4', 2)
  expect(game.fala()).toBe('A máquina tem os dois. Quanto dá o a₅? Use o teclado.')
  await game.digita(11)
  await situa(game, item, 'certa', 0, 2)
  await game.close()
})

test('R41 M2 (V09): prevê “Sobe só 1”; sem a máquina; 8 e 13 voltam; 5, 9, 14; a situação', async () => {
  const item = momento(41, 2)
  const game = await mount(item)
  await preve(game, item, 'Sobe só 1')
  expect(game.el('Entrada 1 da máquina')).toBeNull()
  await game.digita(8)
  expect(game.fala()).toBe(
    '8 = 4 + 4: somou o último com ele mesmo. A regra soma os dois anteriores.',
  )
  await game.digita(5)
  await game.digita(9)
  await game.digita(13)
  expect(game.fala()).toBe('13 = 9 + 4: pulou o a₃. Use os dois termos logo antes do a₅.')
  await game.digita(14)
  await situa(game, item, 'diferente', 2, 1)
  await game.close()
})

test('R42 M1 (V10): prevê “É um quadrado”; 5 primeiro recusada; camadas por toque-toque; 14 e 36 voltam; 49; a situação', async () => {
  const item = momento(42, 1)
  const game = await mount(item)
  await preve(game, item, 'É um quadrado')
  await game.tap('Camada 5')
  await game.tap('Quadrado de lado 0')
  expect(game.said.at(-1)).toBe(
    'A camada 5 tem braços de 3: deixa um buraco no canto. Comece pelo menor.',
  )
  expect(game.state().play).toMatchObject({ camadas: [] })
  await game.tap('Camada 1')
  await game.tap('Quadrado de lado 0')
  for (const n of [3, 5, 7, 9, 11, 13]) {
    await game.tap(`Camada ${n}`)
    await game.tap('Quadrado de lado')
  }
  expect(game.fala()).toBe('Lado 7! Quantos quadradinhos somam as 7 camadas? Use o teclado.')
  await game.digita(14)
  expect(game.fala()).toBe('14 = 7 + 7 só conta dois lados. O quadrado tem 7 linhas de 7.')
  await game.digita(36)
  expect(game.fala()).toBe('36 é o quadrado 6 × 6: falta a camada 13.')
  await game.digita(49)
  await situa(game, item, 'certa', 2, 0)
  await game.close()
})

test('R42 M2 (V10): prevê “É preciso”; 2k mostra o canto; 2k + 1; (k + 1)²; 24 volta; 25; a situação', async () => {
  const item = momento(42, 2)
  const game = await mount(item)
  await preve(game, item, 'É preciso')
  await game.tap('Camada nova: 2k')
  expect(game.said.at(-1)).toBe('2k = 8 cobre os dois braços de 4, mas o canto fica vazio.')
  await game.tap('Camada nova: 2k + 1')
  await game.tap('Quadrado: (k + 1)²')
  expect(game.fala()).toBe('k² + 2k + 1 = (k + 1)². Confira com k = 4: quanto dá 16 + 9?')
  await game.digita(24)
  expect(game.fala()).toBe('16 + 8 esquece o canto: a camada tem 9.')
  await game.digita(25)
  await situa(game, item, 'diferente', 0, 2)
  await game.close()
})

test('R43 M1 (V17): prevê “De 28”; anda até B; 28 volta; 400 e 20; a situação', async () => {
  const item = momento(43, 1)
  const game = await mount(item)
  await preve(game, item, 'De 28')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 4')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 4')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 12 e 16. Some os quadrados: 144 + 256.')
  await game.digita(28)
  expect(game.fala()).toBe('12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.')
  await game.digita(400)
  await game.digita(20)
  await situa(game, item, 'diferente', 2, 1)
  await game.close()
})

test('R43 M2 (V17): prevê “Não: AB dobra”; cada quadrado vale 8; 56 volta; 40; a situação', async () => {
  const item = momento(43, 2)
  const game = await mount(item)
  await preve(game, item, 'Não: AB dobra')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 8')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 8')
  await game.digita(56)
  expect(game.fala()).toBe('Pela malha são 56. AB é a reta.')
  await game.digita(40)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R44 M1 (V19): prevê “Passa de 30”; 35 volta; 25; etiquetas por toque-toque; 4 volta; 3/5; a situação', async () => {
  const item = momento(44, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa de 30')
  await game.digita(35)
  expect(game.fala()).toBe('15 + 20 soma os lados: 35 × 35 = 1225, não 625.')
  await game.digita(25)
  await game.tap('Etiqueta do lado: cateto 20')
  await game.tap('Em cima da fração')
  expect(game.said.at(-1)).toBe(
    'O 20 encosta no ângulo θ: é o adjacente. O oposto fica de frente para θ.',
  )
  await game.tap('Etiqueta do lado: cateto 15')
  await game.tap('Em cima da fração, vazio')
  expect(game.said.at(-1)).toBe('Isso: o 15 fica de frente para θ. E embaixo?')
  await game.tap('Etiqueta do lado: hipotenusa')
  await game.tap('Embaixo da fração')
  expect(game.fala()).toBe(
    'sen θ = 15/25. Simplifique: divida em cima e embaixo pelo mesmo número.',
  )
  await game.digita(3)
  await game.digita(4)
  expect(game.fala()).toBe('4 = 20 ÷ 5 viria do adjacente. Embaixo fica a hipotenusa 25.')
  await game.digita(5)
  await situa(game, item, 'diferente', 1, 2)
  await game.close()
})

test('R44 M2 (V19): prevê “É a metade”; 8 volta; altura 4; 32 volta; 16; a situação', async () => {
  const item = momento(44, 2)
  const game = await mount(item)
  await preve(game, item, 'É a metade')
  await game.digita(8)
  expect(game.fala()).toBe(
    '8 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
  )
  await game.digita(4)
  expect(game.fala()).toBe('Altura 4. Agora a área do triângulo, com base 8.')
  await game.digita(32)
  expect(game.fala()).toBe('8 × 4 = 32 é o retângulo. O triângulo é metade dele.')
  await game.digita(16)
  await situa(game, item, 'certa', 0, 1)
  await game.close()
})

test('R45 M1 (V20, a verificação): prevê “Mesma chance”; a tabela das moedas; 3 e 4 voltam; 4, 3; a situação', async () => {
  const item = momento(45, 1)
  const game = await mount(item)
  await preve(game, item, 'Mesma chance')
  await game.tap('1ª moeda: cara. Testar as faces da 2ª')
  await game.tap('coroa na 1ª, coroa na 2ª')
  await game.tap('coroa na 1ª, cara na 2ª')
  expect(game.said.at(-1)).toBe(
    'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?',
  )
  await game.digita(3)
  expect(game.fala()).toBe(
    '3 conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
  )
  await game.digita(4)
  expect(game.fala()).toBe('Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem cara.')
  await game.digita(4)
  expect(game.fala()).toBe('4 conta também coroa-coroa, que não tem cara. Tire esse caso.')
  await game.digita(3)
  expect(game.state().play).toMatchObject({ registro: [4, 3] })
  await situa(game, item, 'diferente', 1, 2)
  await game.close()
})

test('R45 M2 (V20): prevê “A 7”; a tabela dos dados; marca a soma 7; 11 volta; 6; a situação', async () => {
  const item = momento(45, 2)
  const game = await mount(item)
  await preve(game, item, 'A 7')
  for (const n of [1, 2, 3, 4, 5, 6]) await game.tap(`1º dado: ${n}. Preencher a linha`)
  expect(game.said.at(-1)).toBe('Tabela pronta. Agora toque nas casas com soma 7.')
  await game.tap('3 e 5')
  expect(game.said.at(-1)).toBe('3 + 5 = 8, e não 7.')
  for (const par of ['1 e 6', '2 e 5', '3 e 4', '4 e 3', '5 e 2', '6 e 1']) await game.tap(par)
  expect(game.said.at(-1)).toBe('6 casas com soma 7, entre 36. A chance é 1 em quantas?')
  await game.digita(11)
  expect(game.fala()).toBe(
    'Há 11 somas, de 2 a 12, mas não valem igual: a 7 tem 6 casas; a 2, só 1.',
  )
  await game.digita(6)
  await situa(game, item, 'certa', 0, 1)
  await game.close()
})

test('R47 M1 (V23): prevê “Dá”; 3 passes; 27 e 40 voltam; 12 e 13; a situação', async () => {
  const item = momento(47, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  expect(game.fala()).toBe(
    'O a passou por 5, mas o b estava em 7, não em 8. Some a 1ª dupla: 3 + 9.',
  )
  await game.digita(27)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 3 mais 9.')
  await game.digita(12)
  await game.digita(40)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 5 mais 8.')
  await game.digita(13)
  await situa(game, item, 'diferente', 2, 0)
  await game.close()
})

test('R47 M2 (V23): prevê “Não dá”; 4 jogadas; 0 e 3 voltam; 1; a situação', async () => {
  const item = momento(47, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (const jogada of ['Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  expect(game.fala()).toBe('Todos ímpares, e 12 é par! Com +2 ou −2, que sobra fica no monte?')
  await game.digita(0)
  expect(game.fala()).toBe('+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.')
  await game.digita(3)
  expect(game.fala()).toBe('Os 2 que entram formam um par novo: a sobra não muda.')
  await game.digita(1)
  await situa(game, item, 'certa', 0, 1)
  await game.close()
})

test('R48 M1 (V27): prevê “Mais que 6”; tira 6 de cada lado; 22 volta; 10, 5 e 16; a situação', async () => {
  const item = momento(48, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 6')
  for (let k = 0; k < 6; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 16')
  }
  await game.digita(22)
  expect(game.fala()).toBe('22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.')
  await game.digita(10)
  await game.digita(5)
  await game.digita(16)
  await situa(game, item, 'diferente', 1, 0)
  await game.close()
})

test('R48 M2 (V27): prevê “Menos”; 6 volta; estrela 8, lua 5 e 18; a situação', async () => {
  const item = momento(48, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.digita(6)
  expect(game.fala()).toBe('6 mais 6 dá 12, não 16.')
  await game.digita(8)
  await game.digita(5)
  await game.digita(18)
  await situa(game, item, 'certa', 0, 2)
  await game.close()
})

test('R49 M1 (V35): prevê “Precisa mais”; as caixas; 30 e 6 voltam; 1, 7; a situação', async () => {
  const item = momento(49, 1)
  const game = await mount(item)
  await preve(game, item, 'Precisa mais')
  for (let k = 1; k <= 6; k++) await game.tap(`Caixa ${k}`)
  await game.digita(30)
  expect(game.fala()).toBe('30 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(1)
  await game.tap('Peça solta')
  await game.digita(6)
  expect(game.fala()).toBe('A peça que sobrou também precisa de caixa.')
  await game.digita(7)
  await situa(game, item, 'certa', 0, 2)
  await game.close()
})

test('R49 M2 (V35): prevê “Fica certinho”; as caixas; 7 volta; a caixa 8; 8; a situação', async () => {
  const item = momento(49, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica certinho')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  await game.digita(7)
  expect(game.fala()).toBe('Sobraram 5 peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 8')
  await game.digita(8)
  await situa(game, item, 'diferente', 1, 0)
  await game.close()
})

test('R50 M1 (V36): prevê “Mais de 1 kg”; 600 volta; 6000; os pesos; 5644 volta; 350; a situação', async () => {
  const item = momento(50, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 1 kg')
  await game.digita(600)
  expect(game.fala()).toBe('1 kg são 1000 g. 600 g não chega nem a 1 kg.')
  await game.digita(6000)
  for (let i = 0; i < 3; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 50 gramas:')
  await game.digita(5644)
  expect(game.fala()).toBe('6 está em quilos e 5650 em gramas.')
  await game.digita(350)
  await situa(game, item, 'diferente', 1, 0)
  await game.close()
})

test('R50 M2 (V36): prevê “Mais que antes”; 3000; os pesos; 2997 volta; 525; a situação', async () => {
  const item = momento(50, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que antes')
  await game.digita(3000)
  for (let i = 0; i < 5; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 25 gramas:')
  await game.digita(2997)
  expect(game.fala()).toBe('3 está em quilos e 2475 em gramas.')
  await game.digita(525)
  await situa(game, item, 'certa', 2, 1)
  await game.close()
})

test('R51 M1 (V37): prevê “Mais de 1 hora”; até as 10h; 45 volta; 15; 75; a situação', async () => {
  const item = momento(51, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 1 hora')
  await game.tap('+15 min')
  await game.digita(45)
  expect(game.fala()).toBe('45 é o minuto do começo. Conte de 9h45 até 10h.')
  await game.digita(15)
  for (let i = 0; i < 5; i++) await game.tap('+15 min')
  await game.digita(75)
  await situa(game, item, 'certa', 2, 1)
  await game.close()
})

test('R51 M2 (V37): prevê “Menos”; os pedaços de 10 min; 10 volta; 90; a situação', async () => {
  const item = momento(51, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  for (let i = 0; i < 10; i++) await game.tap('Pedaço de 10 minutos')
  await game.digita(10)
  expect(game.fala()).toBe('10 é antes das 15h.')
  await game.digita(90)
  await situa(game, item, 'diferente', 0, 2)
  await game.close()
})

test('R52 M1 (V38): prevê “Tem”; guarda os retângulos; 12 volta; 16, 14; 3 por 4; a situação', async () => {
  const item = momento(52, 1)
  const game = await mount(item)
  await preve(game, item, 'Tem')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(12)
  expect(game.fala()).toBe('12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.')
  await game.digita(16)
  await game.digita(14)
  await game.tap('3 por 4')
  await situa(game, item, 'diferente', 2, 1)
  await game.close()
})

test('R52 M2 (V38): prevê “Sim”; guarda os 4; 25 volta; 50, 28, 22, 20; 4 por 6; a situação', async () => {
  const item = momento(52, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Guardar')
  for (let i = 0; i < 3; i++) {
    await game.tap('Uma linha a mais')
    await game.tap('Guardar')
  }
  await game.tap('Uma linha a mais')
  await game.digita(25)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 24 + 1 + 24.')
  for (const n of [50, 28, 22, 20]) await game.digita(n)
  await game.tap('4 por 6')
  await situa(game, item, 'certa', 0, 2)
  await game.close()
})
