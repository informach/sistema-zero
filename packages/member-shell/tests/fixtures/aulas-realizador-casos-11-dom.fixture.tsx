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
 * O módulo 11 do Realizador (aulas 62 a 68, o caso próprio de `rv11-casos.ts`) jogado só com
 * toques, num DOM isolado: a previsão, o brinquedo com erros típicos de cada momento, a situação
 * nova (cada caminho que não serve, o certo, cada razão errada e a certa) e a festa.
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
    pedido?: string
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
 * botões da previsão, dos caminhos e das razões da situação nova). Como o palco: o que decide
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
  expect(game.fala()).toBe(s.pedido ?? K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel() === undefined).toBe(false)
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
  expect(razao(0) === undefined).toBe(true)
  // Os caminhos que não usam a mesma matemática: tremem, e o Zappy diz por quê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.metodo)) {
    await game.press(metodo(i), `caminho ${i}`)
    expect(game.fala()).toBe(resposta.falasMetodos[i])
    expect(game.passou()).toBe(false)
    expect(metodo(i)?.classList.contains('fg-wrong')).toBe(true)
    expect(metodo(i)?.getAttribute('aria-pressed')).toBe('true')
    expect(razao(0) === undefined).toBe(true)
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
    expect(razao(i)?.classList.contains('fg-wrong')).toBe(true)
    expect(razao(i)?.getAttribute('aria-pressed')).toBe('true')
  }
  // A certa passa, com a festa.
  await game.press(razao(resposta.certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(resposta.certa)?.disabled).toBe(true)
}

/** V24: escolhe x e y por toque-toque (cartão de entrada, depois a casa). */
async function escolhe(game: Jogo, x: number, y: number) {
  await game.tap(`Cartão de entrada ${x}`)
  await game.tap('Entrada x')
  await game.tap(`Cartão de entrada ${y}`)
  await game.tap('Entrada y')
}

/** V33: põe o separador `s` na posição `p` (1, 2, …) por toque-toque. */
async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}
const posicoes = (game: Jogo) =>
  game.buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Posição')).length
const caixas = (game: Jogo) =>
  /As caixas ficaram com ([^.]*)\./.exec(game.container.textContent ?? '')?.[1]

async function vezes(n: number, gesto: () => Promise<void>) {
  for (let k = 0; k < n; k++) await gesto()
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

test(
  'R62 M1: prevê “Perto de 50”; bordas até 13 por 13; 84 e 12 voltam; −13 volta; 13; a situação',
  () =>
    joga(62, 1, 'Perto de 50', async (game) => {
      await vezes(12, () => game.tap('+ borda'))
      expect(game.fala()).toBe(
        'Pronto: 169 num quadrado. Quantos quadradinhos tem o lado? Conte e digite.',
      )
      await game.digita(84)
      expect(game.fala()).toBe(
        '169 ÷ 2 = 84,5 é a metade, não o lado. Confira: lado × lado tem de dar 169.',
      )
      await game.digita(12)
      expect(game.fala()).toBe('Com lado 12 seriam 12 × 12 = 144, não 169. Conte a fila de cima.')
      await game.digita(13)
      expect(game.fala()).toBe(
        'Isso: 13 × 13 = 169. E −13 × −13 também dá 169. Qual é a raiz principal?',
      )
      await game.tap('Raiz −13')
      expect(game.fala()).toBe(
        '−13 × −13 também dá 169, mas a raiz principal não é negativa. E um lado não mede −13.',
      )
      await game.tap('Raiz 13')
    }),
  20_000,
)

test(
  'R62 M2: prevê “2”; bordas até 15 por 15; 25 e 14 voltam; 15; a situação',
  () =>
    joga(62, 2, '2', async (game) => {
      await vezes(14, () => game.tap('+ borda'))
      expect(game.fala()).toBe('225 num quadrado. Quanto mede o lado?')
      await game.digita(25)
      expect(game.fala()).toBe(
        '225 termina em 25, mas 25 × 25 = 625. O lado é uma fila: conte a de cima.',
      )
      await game.digita(14)
      expect(game.fala()).toBe('Com lado 14 seriam 14 × 14 = 196, não 225. Conte a fila de cima.')
      await game.digita(15)
    }),
  20_000,
)

test(
  'R63 M1: prevê “Menos que a 2ª”; toque-toque tira; 24 volta; 29; 74 volta; 16; a situação',
  () =>
    joga(63, 1, 'Menos que a 2ª', async (game) => {
      await game.tap('2ª barra')
      await game.tap('1ª barra')
      expect(game.fala()).toBe('A parte igual saiu: sobrou 1 inteiro. Complete: 74 − 45 = ?')
      await game.digita(24)
      expect(game.fala()).toBe(
        'Dividir 74 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
      )
      await game.digita(29)
      await game.digita(74)
      expect(game.fala()).toBe('Tire, não some: na 2ª barra, inteiro + reduzido = 45.')
      await game.digita(16)
    }),
  20_000,
)

test(
  'R63 M2: prevê “Mais que 20”; o botão tira; 81 volta; 19; 19 volta; 12; a situação',
  () =>
    joga(63, 2, 'Mais que 20', async (game) => {
      await game.tap('Tirar a 2ª da 1ª')
      expect(game.fala()).toBe('Sobrou 1 inteiro. Quanto custa o inteiro?')
      await game.digita(81)
      expect(game.fala()).toBe('Tire, não some: a 1ª barra menos a 2ª.')
      await game.digita(19)
      await game.digita(19)
      expect(game.fala()).toBe('19 é o inteiro. O reduzido é o resto da 2ª barra.')
      await game.digita(12)
    }),
  20_000,
)

test(
  'R64 M1: prevê “18 + 4”; 20 volta; f(2) = 36, f(3) = 54, f(5) = 90; a situação',
  () =>
    joga(64, 1, '18 + 4', async (game) => {
      expect(game.el('f(1) = 18') === null).toBe(false)
      await escolhe(game, 1, 1)
      expect(game.said.at(-1)).toBe('Essa revela f(2). Some as saídas: quanto dá?')
      await game.digita(20)
      expect(game.fala()).toBe('f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).')
      await game.digita(36)
      expect(game.fala()).toBe('f(2) = 36 entrou na tabela. Que escolha chega mais perto de f(5)?')
      await escolhe(game, 2, 1)
      await game.digita(54)
      await escolhe(game, 3, 2)
      await game.digita(90)
    }),
  20_000,
)

test(
  'R64 M2: prevê “Passa de 40”; 30 volta; f(2) = 32; f(3) = 48; a situação',
  () =>
    joga(64, 2, 'Passa de 40', async (game) => {
      expect(game.el('f(1) = 16') === null).toBe(false)
      await escolhe(game, 1, 1)
      expect(game.said.at(-1)).toBe('Quanto vale f(2)?')
      await game.digita(30)
      expect(game.fala()).toBe('Some as saídas f(1) e f(1) da tabela.')
      await game.digita(32)
      await escolhe(game, 2, 1)
      expect(game.said.at(-1)).toBe('Quanto vale f(3)?')
      await game.digita(48)
    }),
  20_000,
)

test(
  'R65 M1: prevê “Perto de 9”; 3 volta; 6t = 18; 18 volta; t = 3; P pelo controle; a situação',
  () =>
    joga(65, 1, 'Perto de 9', async (game) => {
      await game.digita(3)
      expect(game.fala()).toBe('Só 3t olha o z. Junte os três: t + 2t + 3t.')
      await game.digita(6)
      expect(game.fala()).toBe('6t = 18. Quanto vale t?')
      await game.digita(18)
      expect(game.fala()).toBe('18 é o lado direito. A reta dá 6t = 18: t é bem menor.')
      await game.digita(3)
      expect(game.fala()).toBe('t = 3. Confira no desenho: leve P até t = 3 com o +.')
      await vezes(2, () => game.tap('Aumentar t'))
      expect(game.said.at(-1)).toBe('x + y + z = 12: ainda falta para 18.')
      await game.tap('Aumentar t')
      expect(game.el('Mostrador de P')?.textContent).toContain('P = (3, 6, 9)')
    }),
  20_000,
)

test(
  'R65 M2: prevê “Mais perto”; 6 volta; t = 2; P pelo controle; a situação',
  () =>
    joga(65, 2, 'Mais perto', async (game) => {
      expect(game.container.textContent).toContain('x + y + z = 12')
      await game.digita(6)
      expect(game.fala()).toBe('6 sai de 12 − 6 ou de 2t = 12. A soma toda é 6t = 12: 6 vezes t.')
      await game.digita(2)
      await vezes(2, () => game.tap('Aumentar t'))
      expect(game.el('Mostrador de P')?.textContent).toContain('P = (2, 4, 6)')
    }),
  20_000,
)

test(
  'R66 M1: prevê “Não passa”; base 72; 74 volta; 144; três despejos; 24 volta; 48; a situação',
  () =>
    joga(66, 1, 'Não passa', async (game) => {
      await vezes(2, () => game.tap('Mais uma camada'))
      expect(game.fala()).toBe('Duas camadas de 72. Complete o registro: 72 × 2 = ?')
      await game.digita(74)
      expect(game.fala()).toBe(
        '72 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 72.',
      )
      await game.digita(144)
      await vezes(3, () => game.tap('Despejar a pirâmide no prisma'))
      expect(game.fala()).toBe('Três pirâmides encheram o prisma! Complete: 144 ÷ 3 = ?')
      await game.digita(24)
      expect(game.fala()).toBe('24 é um terço da base: a altura ficou de fora.')
      await game.digita(48)
    }),
  20_000,
)

test(
  'R66 M2: prevê “Passa da metade”; base 45; 90 volta; 30; a situação',
  () =>
    joga(66, 2, 'Passa da metade', async (game) => {
      await vezes(2, () => game.tap('Mais uma camada'))
      await game.espera(1700)
      await vezes(3, () => game.tap('Despejar a pirâmide no prisma'))
      await game.digita(90)
      expect(game.fala()).toBe('90 é o prisma inteiro. A pirâmide enche só uma parte dele.')
      await game.digita(30)
    }),
  20_000,
)

test(
  'R67 M1: prevê “Passam de 30”; a fila longa de 9 posições; três filas; 72 e 15 voltam; 36; a situação',
  () =>
    joga(67, 1, 'Passam de 30', async (game) => {
      expect(posicoes(game)).toBe(9)
      expect(game.container.textContent).toContain('7 peças iguais, 3 caixas')
      await poe(game, 1, 2)
      await poe(game, 2, 5)
      expect(game.said.at(-1)).toBe('Nova: 1, 2, 4. Cada fila é uma distribuição. Monte outra.')
      await poe(game, 1, 5)
      await poe(game, 2, 6)
      expect(game.said.at(-1)).toBe('Nova: 4, 0, 3. Cada fila é uma distribuição. Monte outra.')
      await poe(game, 1, 1)
      await poe(game, 2, 9)
      expect(game.fala()).toBe(
        'Listar todas daria trabalho. Conte sem listar: 9 posições, escolha 2. 9 × 8 ÷ 2 = ?',
      )
      expect(game.container.textContent).toContain('9 × 8 ÷ 2 =')
      await game.digita(72)
      expect(game.fala()).toBe(
        '9 × 8 = 72 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
      )
      await game.digita(15)
      expect(game.fala()).toBe('15 seria sem caixa vazia. Aqui vale: a fila 7, 0, 0 também conta.')
      expect(caixas(game)).toBe('7, 0, 0')
      await game.digita(36)
    }),
  20_000,
)

test(
  'R67 M2: prevê “Crescem 1”; a fila longa de 10 posições; a fila 1, 7, 0; 90 e 21 voltam; 45; a situação',
  () =>
    joga(67, 2, 'Crescem 1', async (game) => {
      expect(posicoes(game)).toBe(10)
      await poe(game, 1, 2)
      await poe(game, 2, 10)
      expect(game.fala()).toBe(
        'Esta fila é a distribuição 1, 7, 0. Quantas filas diferentes existem?',
      )
      await game.digita(90)
      expect(game.fala()).toBe(
        '10 × 9 = 90 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
      )
      await game.digita(21)
      expect(game.fala()).toBe(
        'Caixa vazia vale: a fila 8, 0, 0 também conta. 21 é sem caixa vazia.',
      )
      expect(caixas(game)).toBe('8, 0, 0')
      await game.digita(45)
    }),
  20_000,
)

test(
  'R68 M1: prevê “Perto de 80”; bordas até 13; 13 volta; 12; o intervalo sem antecipar; 11 e 12 volta; 12 e 13; a situação',
  () =>
    joga(68, 1, 'Perto de 80', async (game) => {
      expect(game.container.textContent).toContain('Alvo: 160 quadradinhos')
      await vezes(12, () => game.tap('+ borda'))
      expect(game.fala()).toBe(
        '169 passou de 160. Sem a borda amarela sobra um quadrado de 144, que cabe. Qual é √144?',
      )
      await game.digita(13)
      expect(game.fala()).toBe(
        '13 × 13 = 169 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
      )
      await game.digita(12)
      expect(game.fala()).toBe(
        'Isso. Agora compare 160 com o quadrado que cabe e com o que passou: entre quais inteiros fica √160?',
      )
      await game.tap('Entre 11 e 12')
      expect(game.fala()).toBe(
        'Compare: 160 já passa do quadrado que cabe. A raiz pode ficar antes do lado dele?',
      )
      expect(game.el('Entre 11 e 12')?.classList.contains('fg-wrong')).toBe(true)
      await game.tap('Entre 12 e 13')
    }),
  20_000,
)

test(
  'R68 M2: prevê “Não cai tanto”; bordas até 9; 64 volta; 8; a situação',
  () =>
    joga(68, 2, 'Não cai tanto', async (game) => {
      expect(game.container.textContent).toContain('Alvo: 70 quadradinhos')
      await vezes(8, () => game.tap('+ borda'))
      expect(game.fala()).toBe('81 passou de 70. √70 fica entre quais inteiros? Digite o menor.')
      await game.digita(64)
      expect(game.fala()).toBe(
        '64 é a área do quadrado que cabe, não o lado. Conte a fila de cima sem a borda.',
      )
      await game.digita(8)
      expect(game.el('Entre') === null).toBe(true)
    }),
  20_000,
)
