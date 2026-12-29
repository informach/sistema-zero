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
import { RR4_AULAS } from '@sistemazero/core/activity-games/explorador/rr4-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = RR4_AULAS[aula]?.[m - 1]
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
  situacao: Readonly<{ metodo: number; certa: number }>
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia e a comparação da
 * previsão). Um caminho que não usa a mesma matemática treme e o Zappy diz a fala dele; o caminho
 * certo ganha o selo “mesma ideia”, os caminhos travam e aparecem a pergunta e as 3 razões; a
 * razão errada fica marcada e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  metodoErrado: readonly [indice: number, fala: string],
  metodoCerto: string,
  razaoErrada: readonly [indice: number, porque: string],
) {
  const { situacao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { metodo: certo, certa } = solucao.situacao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(situacao.pedido ?? K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(situacao.contexto)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  expect(painel()?.textContent).toContain('Qual caminho usa a mesma matemática da aula?')
  const caminho = (indice: number) =>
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
  expect(razao(0)).toBeUndefined()
  // Um caminho que não usa a mesma matemática: treme, e o Zappy diz a fala dele.
  const [errado, falaErrada] = metodoErrado
  expect(errado).not.toBe(certo)
  await game.press(caminho(errado), `caminho ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(caminho(errado)?.classList).toContain('fg-wrong')
  expect(razao(0)).toBeUndefined()
  // O caminho certo: o selo, os caminhos travam e aparecem a pergunta e as 3 razões.
  await game.press(caminho(certo), `caminho ${certo}`)
  expect(game.fala()).toBe(metodoCerto)
  expect(caminho(certo)?.textContent).toBe(`${situacao.metodos[certo]}mesma ideia`)
  expect(caminho(errado)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(situacao.pergunta)
  for (const indice of [0, 1, 2]) expect(razao(indice)).toBeDefined()
  // Uma razão errada: fica marcada, e o Zappy diz o porquê dela.
  const [errada, porque] = razaoErrada
  expect(errada).not.toBe(certa)
  await game.press(razao(errada), `razão ${errada}`)
  expect(game.fala()).toBe(porque)
  expect(game.passou()).toBe(false)
  expect(razao(errada)?.classList).toContain('fg-wrong')
  expect(razao(errada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa com a festa.
  await game.press(razao(certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(certa)?.disabled).toBe(true)
}

/** V24: escolhe x e y por toque-toque (cartão de entrada, depois a casa). */
async function escolhe(game: Jogo, x: number, y: number) {
  await game.tap(`Cartão de entrada ${x}`)
  await game.tap('Entrada x')
  await game.tap(`Cartão de entrada ${y}`)
  await game.tap('Entrada y')
}

/** V33: põe o separador `s` na posição `p` por toque-toque. */
async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}

test('R53 M1 (base V30): prevê “Dá menos”; um cartão no meio; 10, 8; 24 volta; 21; a situação nova', async () => {
  const item = momento(53, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá menos')
  await game.tap('Cartão: 3 usam A e B')
  await game.tap('Região A e B')
  await game.digita(10)
  await game.digita(8)
  await game.digita(24)
  expect(game.fala()).toBe('Os 3 do meio foram contados duas vezes.')
  await game.digita(21)
  await situa(
    game,
    item,
    'certa',
    [1, '16 conta duas vezes as 4 pessoas que falam as duas línguas.'],
    'É a mesma matemática da aula: 9 + 7 − 4 = 12. Quem fala as duas conta uma vez só.',
    [1, 'Sai quem está nos dois grupos, não o menor. Com 9, 7 e 0 nos dois, são 16.'],
  )
  await game.close()
}, 20_000)

test('R53 M2 (base V30): prevê “Passa”; 5 no meio; 17 volta; 22; a situação nova', async () => {
  const item = momento(53, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Região A e B')
  await game.digita(17)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(22)
  await situa(
    game,
    item,
    'diferente',
    [2, 'Dá 28 e apaga quem tirou os dois documentos: essas 10 pessoas também foram atendidas.'],
    'É a mesma matemática da aula: 30 + 18 − 10 = 38. Quem tirou os dois conta uma vez.',
    [1, 'Passar de 30 não basta: 48 também passa, e conta 10 pessoas duas vezes.'],
  )
  await game.close()
}, 20_000)

test('R54 M1 (base V39): prevê “Menos”; as trocas; 2250; 494 volta; 4006; a situação nova', async () => {
  const item = momento(54, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.digita(0)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(5)
  await game.digita(2)
  await game.digita(2)
  await game.digita(494)
  expect(game.fala()).toBe('Para conferir, some: 2250 mais 1756.')
  await game.digita(4006)
  await situa(
    game,
    item,
    'diferente',
    [0, 'Dá 1.385: nas dezenas, 0 − 8 virou 8 − 0. Quando falta, é preciso trocar.'],
    'É a mesma matemática da aula: 2.005 − 1.380 = 625, e 625 + 1.380 volta a 2.005.',
    [2, 'A troca não muda o valor: 1 centena vale o mesmo que 10 dezenas.'],
  )
  await game.close()
}, 20_000)

test('R54 M2 (base V39): prevê “Vai”; 2243 volta; as trocas em cadeia; 1757 e 3005; a situação nova', async () => {
  const item = momento(54, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai')
  await game.digita(2243)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(1757)
  await game.digita(3005)
  await situa(
    game,
    item,
    'certa',
    [2, 'Dá 2.000 e esquece as trocas: 0 − 5 não é 0. Troque 1 milhar e desça até as unidades.'],
    'É a mesma matemática da aula: 3.000 − 1.465 = 1.535, e 1.535 + 1.465 = 3.000.',
    [0, 'Perto não prova: 1.500 também fica, e 1.500 + 1.465 = 2.965, não 3.000.'],
  )
  await game.close()
}, 20_000)

test('R55 M1 (base V40): prevê “Passa”; corta 20 | 6 e 10 | 5; 230 volta; 390; a situação nova', async () => {
  const item = momento(55, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 20 e 6')
  await game.tap('Cortar em 10 e 5')
  await game.tap('Retângulo 6 por 10')
  await game.digita(60)
  await game.tap('Retângulo 20 por 5')
  await game.digita(100)
  await game.digita(230)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(390)
  await situa(
    game,
    item,
    'certa',
    [0, '10 × 10 + 3 × 2 = 106 esquece 2 partes: 10 × 2 e 3 × 10. São 4 áreas.'],
    'É a mesma matemática da aula: 100 + 20 + 30 + 6 = 156 m² de piso.',
    [2, '10 × 10 = 100 cobre só um pedaço: a laje 13 × 12 tem mais 3 partes.'],
  )
  await game.close()
}, 20_000)

test('R55 M2 (base V40): prevê “Não passa”; 30 | 4 e 10 | 2; as quatro áreas; 308 volta; 408; a situação nova', async () => {
  const item = momento(55, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cortar em 10 e 2')
  await game.tap('Cortar em 30 e 4')
  for (const [rotulo, area] of [
    ['Retângulo 30 por 10', 300],
    ['Retângulo 4 por 10', 40],
    ['Retângulo 30 por 2', 60],
    ['Retângulo 4 por 2', 8],
  ] as const) {
    await game.tap(rotulo)
    await game.digita(area)
  }
  await game.digita(308)
  expect(game.fala()).toBe('Faltaram dois retângulos: 30 × 2 e 4 × 10.')
  await game.digita(408)
  await situa(
    game,
    item,
    'diferente',
    [1, 'O 1 do 12 vale 10: a linha é 45 × 10 = 450, não 45.'],
    'É a mesma matemática da aula: 450 + 90 = 540. O total é R$ 540.',
    [0, 'Terminar em 0 não prova: 530 também termina, e 530 não é 45 × 12.'],
  )
  await game.close()
}, 20_000)

test('R56 M1 (base V41): prevê “Menos de 100”; grupos grandes, depois menores; 16 volta; 160 e 5; a situação nova', async () => {
  const item = momento(56, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 100')
  await game.tap('100 grupos de 7')
  for (let i = 0; i < 6; i++) await game.tap('10 grupos de 7')
  await game.digita(16)
  expect(game.fala()).toBe('Cada toque do meio são 10 grupos. Veja o contador de grupos.')
  await game.digita(160)
  await game.digita(5)
  await situa(
    game,
    item,
    'diferente',
    [0, '8 × 28 = 224: sobram 6 convidados sem lugar. O resto também precisa de mesa.'],
    'É a mesma matemática da aula: 230 = 8 × 28 + 6. Os 6 de fora pedem mais uma: 29 mesas.',
    [2, 'Com resto 1, essa pessoa também precisaria de mesa. Não é o tamanho do resto.'],
  )
  await game.close()
}, 20_000)

test('R56 M2 (base V41): prevê “Não pode”; 950 ÷ 6; 158 volta; 2; a situação nova', async () => {
  const item = momento(56, 2)
  const game = await mount(item)
  await preve(game, item, 'Não pode')
  await game.tap('100 grupos de 6')
  for (let i = 0; i < 5; i++) await game.tap('10 grupos de 6')
  for (let i = 0; i < 8; i++) await game.tap('1 grupo de 6')
  await game.digita(158)
  expect(game.fala()).toBe('158 são os grupos. A pergunta é o resto.')
  await game.digita(2)
  await situa(
    game,
    item,
    'certa',
    [2, 'Faz sentido na escala, mas não responde: a pergunta é quantos minutos sobram.'],
    'É a mesma matemática da aula: 500 = 45 × 11 + 5. Sobram 5 minutos.',
    [0, 'O último algarismo de 500 é 0, e sobram 5. O resto vem da divisão, não do número.'],
  )
  await game.close()
}, 20_000)

test('R57 M1 (base A31): prevê “7”; 6 diagonais; 6 volta; 7 triângulos; 1260; a situação nova', async () => {
  const item = momento(57, 1)
  const game = await mount(item)
  await preve(game, item, '7')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  for (const c of [3, 4, 5, 6, 7, 8]) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('6 diagonais! O polígono virou triângulos. Quantos triângulos?')
  await game.digita(6)
  expect(game.fala()).toBe('6 são as diagonais. Conte os triângulos pintados.')
  await game.digita(7)
  await game.digita(1260)
  await situa(
    game,
    item,
    'certa',
    [0, '8 × 180 = 1440 conta um triângulo por lado. De um canto, saem 2 triângulos a menos.'],
    'É a mesma matemática da aula: de um canto saem 6 triângulos. 6 × 180 = 1080°.',
    [1, 'Do quadrado (360°) ao pentágono (540°), um lado a mais somou 180°, não 90°.'],
  )
  await game.close()
}, 20_000)

test('R57 M2 (base A31): prevê “Igual”; heptágono; 1260 volta; 900; a situação nova', async () => {
  const item = momento(57, 2)
  const game = await mount(item)
  await preve(game, item, 'Igual')
  for (const c of [3, 4, 5, 6]) await game.tap(`Canto ${c}`)
  await game.digita(1260)
  expect(game.fala()).toBe('1260 é para 9 lados.')
  await game.digita(900)
  await situa(
    game,
    item,
    'diferente',
    [1, 'Faz sentido na oficina, mas não responde: a pergunta é o que a soma 900° garante.'],
    'É a mesma matemática da aula: 5 triângulos saem de um polígono de 7 lados.',
    [1, 'Então 7 lados dariam 1260°. São os triângulos que valem 180°, e há 2 a menos que lados.'],
  )
  await game.close()
}, 20_000)

test('R58 M1 (base V28): prevê “Outro número”; em ordem por toque-toque; 9 volta; 8, 8; a situação nova', async () => {
  const item = momento(58, 1)
  const game = await mount(item)
  await preve(game, item, 'Outro número')
  await game.tap('Barra 13')
  await game.tap('Lugar: maior')
  await game.tap('Barra 6')
  await game.tap('Lugar: menor')
  await game.digita(8)
  await game.digita(9)
  expect(game.fala()).toBe('9 é a média, a conta dividida. A mediana é a do meio, em ordem.')
  await game.digita(8)
  await situa(
    game,
    item,
    'diferente',
    [0, 'R$ 4 está no meio só na ordem dos dias. Antes, ponha os valores em ordem.'],
    'É a mesma matemática da aula: 4, 7, 9, 12, 30. O do meio é R$ 9.',
    [2, 'Nenhum valor se repete aqui; isso seria a moda. A mediana vem da ordem.'],
  )
  await game.close()
}, 20_000)

test('R58 M2 (base V28): prevê “A média”; o 13 vira 31; 15 volta; 8 e 15; a situação nova', async () => {
  const item = momento(58, 2)
  const game = await mount(item)
  await preve(game, item, 'A média')
  await game.tap('O 13 virou 31')
  await game.digita(15)
  expect(game.fala()).toBe('15 é a média, a conta dividida. A mediana é a barra do meio.')
  await game.digita(8)
  await game.digita(15)
  await situa(
    game,
    item,
    'certa',
    [2, 'Faz sentido na vida, mas não responde: um só salário não resume os 5.'],
    'É a mesma matemática da aula: em ordem, o do meio é 2200. O salário alto quase não mexe nela.',
    [0, 'Aqui é menor: 2200 contra 4000. Sem o salário alto, as duas ficam perto.'],
  )
  await game.close()
}, 20_000)

test('R59 M1 (base V29): prevê “Quase iguais”; tira o pedaço; 10, 5; devolve; 11 volta; 6; a situação nova', async () => {
  const item = momento(59, 1)
  const game = await mount(item)
  await preve(game, item, 'Quase iguais')
  await game.tap('Tirar a diferença')
  await game.digita(10)
  await game.digita(5)
  await game.tap('Pedaço da diferença, 1, fora da barra')
  await game.digita(11)
  expect(game.fala()).toBe('11 é a soma dos dois.')
  await game.digita(6)
  await situa(
    game,
    item,
    'certa',
    [0, '5,5 e 5,5 têm diferença 0, não 1. Falta usar a segunda condição.'],
    'É a mesma matemática da aula: 11 − 1 = 10, metade 5, mais 1: 6 kg.',
    [2, 'Ser inteiro não prova: 8 e 3 também somam 11, mas a diferença é 5.'],
  )
  await game.close()
}, 20_000)

test('R59 M2 (base V29): prevê “Não passa”; tira o pedaço 4; 7 volta; 9; a situação nova', async () => {
  const item = momento(59, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Pedaço da diferença, 4, na barra do maior')
  await game.digita(7)
  expect(game.fala()).toBe('7 é a metade da soma; o maior tem 4 a mais que o menor.')
  await game.digita(9)
  await situa(
    game,
    item,
    'diferente',
    [2, 'Faz sentido na vida, mas não responde: a pergunta pede os km da primeira etapa.'],
    'É a mesma matemática da aula: 14 − 4 = 10, metade 5, mais 4: 9 km.',
    [0, '8 também é, e 8 e 6 têm diferença 2, não 4. Só conferir as condições garante.'],
  )
  await game.close()
}, 20_000)

test('R60 M1 (base V42): prevê “Não passa”; 36 volta; 45 e 15; a peça que estoura volta; a grade; a situação nova', async () => {
  const item = momento(60, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.digita(36)
  expect(game.fala()).toBe('Faltou o 9.')
  await game.digita(45)
  await game.digita(15)
  expect(game.fala()).toBe(
    'Isso: cada linha soma 15. Complete a grade: toque numa peça e depois numa casa.',
  )
  await game.tap('Peça 9')
  await game.tap('Casa 2')
  expect(game.fala()).toBe('Essa linha passou de 15.')
  for (const [peca, casa] of [
    ['Peça 7', 'Casa 2'],
    ['Peça 9', 'Casa 4'],
    ['Peça 1', 'Casa 6'],
    ['Peça 3', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await situa(
    game,
    item,
    'diferente',
    [1, '9 ÷ 3 reparte a quantidade de volumes, não o peso. O peso todo é 1 + 2 + … + 9.'],
    'É a mesma matemática da aula: 45 ÷ 3 = 15 kg em cada viagem.',
    [1, 'O 9 não decide: com volumes de 2 a 10 kg, cada viagem leva 18, não 10.'],
  )
  await game.close()
}, 20_000)

test('R60 M2 (base V42): prevê “3”; 15 volta; 18; a grade de 2 a 10; a situação nova', async () => {
  const item = momento(60, 2)
  const game = await mount(item)
  await preve(game, item, '3')
  await game.digita(15)
  expect(game.fala()).toBe('Os números agora vão de 2 a 10: a soma de todos é 54.')
  await game.digita(18)
  for (const [peca, casa] of [
    ['Peça 8', 'Casa 2'],
    ['Peça 5', 'Casa 7'],
    ['Peça 2', 'Casa 6'],
    ['Peça 10', 'Casa 4'],
    ['Peça 4', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await situa(
    game,
    item,
    'certa',
    [1, 'Faz sentido na vida, mas não responde: a pergunta é o tempo igual de cada turno.'],
    'É a mesma matemática da aula: 54 ÷ 3 = 18 minutos por turno.',
    [1, 'Cada turno tem 3 tarefas: cresce 3, de 15 para 18. Crescer 1 daria 16.'],
  )
  await game.close()
}, 20_000)

test('R61 M1 (base V32): prevê “Não passa”; 22 volta; 12, 6 e 17; a situação nova', async () => {
  const item = momento(61, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Desfazer + 5')
  expect(game.fala()).toBe('Desfazer o + 5 é tirar 5. Quanto é 17 − 5?')
  await game.digita(22)
  expect(game.fala()).toBe('Desfazer o + 5 é tirar 5, não somar.')
  await game.digita(12)
  await game.tap('Desfazer × 2')
  await game.digita(6)
  await game.digita(17)
  await situa(
    game,
    item,
    'certa',
    [0, 'Isso desfaz na mesma ordem. O desconto veio por último: desfaça ele primeiro.'],
    'É a mesma ideia da aula: 80 ÷ 0,8 = 100, depois 100 − 10 = 90. O preço era R$ 90.',
    [2, 'Preço comum não confere nada: o que confere é refazer as contas e chegar a 80.'],
  )
  await game.close()
}, 20_000)

test('R61 M2 (base V32): prevê “Não: agora do primeiro”; desfaz os dois; 10 volta; 8; a situação nova', async () => {
  const item = momento(61, 2)
  const game = await mount(item)
  await preve(game, item, 'Não: agora do primeiro')
  await game.tap('Desfazer × 3')
  await game.tap('Desfazer + 3')
  await game.digita(10)
  expect(game.fala()).toBe('Confira: (10 + 3) × 3 = 39. O último passo foi × 3.')
  await game.digita(8)
  await situa(
    game,
    item,
    'diferente',
    [2, 'Faz sentido na vida, mas não responde: a pergunta pede o maior pedaço sem sobra.'],
    'É a mesma ideia da aula: 30 e 18 → 18 e 12 → 12 e 6 → 6 e 0. Pedaços de 6 m.',
    [0, 'Menor não basta: no par 18 e 12, o 12 era o menor e ainda deixava resto.'],
  )
  await game.close()
}, 20_000)

test('R62 M1 (base A23): prevê “Acima de 15”; bordas; 12 por 12; 72 e 11 voltam; −12 volta; 12; a situação nova', async () => {
  const item = momento(62, 1)
  const game = await mount(item)
  await preve(game, item, 'Acima de 15')
  for (let k = 0; k < 11; k++) await game.tap('+ borda')
  expect(game.fala()).toBe(
    'Pronto: 144 num quadrado. Quantos quadradinhos tem o lado? Conte e digite.',
  )
  await game.digita(72)
  expect(game.fala()).toBe('144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.')
  await game.digita(11)
  expect(game.fala()).toBe('Com lado 11 seriam 11 × 11 = 121, não 144. Conte a fila de cima.')
  await game.digita(12)
  expect(game.fala()).toBe(
    'Isso: 12 × 12 = 144. E −12 × −12 também dá 144. Qual é a raiz principal?',
  )
  await game.tap('Raiz −12')
  expect(game.fala()).toBe(
    '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
  )
  await game.tap('Raiz 12')
  await situa(
    game,
    item,
    'diferente',
    [0, '81 ÷ 2 = 40,5 é a metade, não o lado: 40,5 × 40,5 passa de 1.600.'],
    'É a mesma matemática da aula: 9 × 9 = 81. Cada lado tem 9 m.',
    [2, 'Dá 81, mas um lado não mede −9 m: a raiz principal é a não negativa.'],
  )
  await game.close()
}, 20_000)

test('R62 M2 (base A23): prevê “2”; 14 por 14; 98 e 13 voltam; 14; a situação nova', async () => {
  const item = momento(62, 2)
  const game = await mount(item)
  await preve(game, item, '2')
  for (let k = 0; k < 13; k++) await game.tap('+ borda')
  expect(game.fala()).toBe('196 num quadrado. Quanto mede o lado?')
  await game.digita(98)
  expect(game.fala()).toBe('196 ÷ 2 = 98 é a metade, não o lado. 98 × 98 = 9.604.')
  await game.digita(13)
  expect(game.fala()).toBe('Com lado 13 seriam 13 × 13 = 169, não 196. Conte a fila de cima.')
  await game.digita(14)
  await situa(
    game,
    item,
    'certa',
    [2, 'Faz sentido na vida, mas não responde: a conta dá a medida exata.'],
    'É a mesma matemática da aula: 60 × 60 = 3600. A diagonal tem 60 cm.',
    [0, 'Regra inventada: √(9 + 16) = √25 = 5, e não 3 + 4 = 7.'],
  )
  await game.close()
}, 20_000)

test('R63 M1 (base V31): prevê “1 inteiro”; toque-toque tira; 9 volta; 11 e 6; a situação nova', async () => {
  const item = momento(63, 1)
  const game = await mount(item)
  await preve(game, item, '1 inteiro')
  await game.tap('2ª barra')
  await game.tap('1ª barra')
  expect(game.fala()).toBe('A parte igual saiu: sobrou 1 inteiro. Complete: 28 − 17 = ?')
  await game.digita(9)
  expect(game.fala()).toBe(
    'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(11)
  await game.digita(6)
  await situa(
    game,
    item,
    'certa',
    [0, '26 ÷ 8 = 3,25 põe a taxa dentro do km. Com 17 ÷ 5 daria 3,40: não bate.'],
    'É a mesma matemática da aula: a taxa some, e 3 km custam 26 − 17 = 9. Cada km, R$ 3.',
    [1, '26 ÷ 8 = 3,25 e 17 ÷ 5 = 3,40: dividir mistura a taxa. Ficar perto foi acaso.'],
  )
  await game.close()
}, 20_000)

test('R63 M2 (base V31): prevê “Não dá mais”; o botão tira; 11 volta; 13 e 8; a situação nova', async () => {
  const item = momento(63, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá mais')
  await game.tap('Tirar a 2ª da 1ª')
  expect(game.fala()).toBe('Sobrou 1 inteiro. Quanto custa o inteiro?')
  await game.digita(11)
  expect(game.fala()).toBe(
    'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(13)
  await game.digita(8)
  await situa(
    game,
    item,
    'diferente',
    [1, '125 e 125 não têm R$ 70 de diferença: a 2ª condição falha.'],
    'É a mesma matemática da aula: luz + água = 250 e luz − água = 70 dão 2 × luz = 320. Luz: R$ 160.',
    [0, 'Ser a mais cara não fixa o valor: 140 e 110 também, e a diferença é 30, não 70.'],
  )
  await game.close()
}, 20_000)

test('R64 M1 (base V24): prevê “6 + 5 = 11”; f(2), f(3) e f(5) por toques; 8 e 31 voltam; a situação nova', async () => {
  const item = momento(64, 1)
  const game = await mount(item)
  await preve(game, item, '6 + 5 = 11')
  await escolhe(game, 1, 1)
  expect(game.said.at(-1)).toBe('Essa revela f(2). Some as saídas: quanto dá?')
  await game.digita(8)
  expect(game.fala()).toBe('f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).')
  await game.digita(12)
  await escolhe(game, 2, 1)
  await game.digita(18)
  await escolhe(game, 3, 2)
  await game.digita(31)
  expect(game.fala()).toBe('Confira a soma: 18 + 12.')
  await game.digita(30)
  await situa(
    game,
    item,
    'diferente',
    [0, '12 + 2 = 14 soma caixas com mililitros. 2 caixas gastam 2 × 4 = 8 ml, não 2.'],
    'É a mesma matemática da aula: 3 caixas = 12 ml, então 1 caixa = 4 ml. 5 caixas = 20 ml.',
    [2, 'Os 4 ml saíram destes dados: 12 ÷ 3. Com outro folheto, o gasto por caixa muda.'],
  )
  await game.close()
}, 20_000)

test('R64 M2 (base V24): prevê “4 × 7 = 28”; f(2) e f(4) por toques; 9 volta; a situação nova', async () => {
  const item = momento(64, 2)
  const game = await mount(item)
  await preve(game, item, '4 × 7 = 28')
  await escolhe(game, 1, 1)
  await game.digita(9)
  expect(game.fala()).toBe('f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).')
  await game.digita(14)
  await escolhe(game, 2, 2)
  expect(game.said.at(-1)).toBe('Quanto vale f(4)?')
  await game.digita(28)
  await situa(
    game,
    item,
    'certa',
    [1, 'Faz sentido na vida, mas não responde: a pergunta é quanto vai custar antes de pagar.'],
    'É a mesma matemática da aula: só as horas somam, 4 × 3 = 12. Com a entrada, R$ 17.',
    [0, 'Não é desconto: 1 hora custa 5 + 3 = R$ 8, mais que a metade de 11.'],
  )
  await game.close()
}, 20_000)

test('R65 M1 (base V25): prevê “Menor que 36”; 3 e 5 voltam; 6t = 36; t = 6; P pelo controle; a situação nova', async () => {
  const item = momento(65, 1)
  const game = await mount(item)
  await preve(game, item, 'Menor que 36')
  await game.digita(3)
  expect(game.fala()).toBe('Só 3t olha o z. Junte os três: t + 2t + 3t.')
  await game.digita(6)
  await game.digita(5)
  expect(game.fala()).toBe('Com t = 5: 5 + 10 + 15 = 30, não 36.')
  await game.digita(6)
  expect(game.fala()).toBe('t = 6. Confira no desenho: leve P até t = 6 com o +.')
  for (let k = 0; k < 6; k++) await game.tap('Aumentar t')
  await situa(
    game,
    item,
    'certa',
    [0, '360 ÷ 30 = 12 olha um depósito só. Os três entram juntos: R$ 60 por semana.'],
    'É a mesma matemática da aula: 10t + 20t + 30t = 60t = 360. São 6 semanas.',
    [2, 'Só com os R$ 30 seriam 12 semanas. Os três juntos chegam em 6.'],
  )
  await game.close()
}, 20_000)

test('R65 M2 (base V25): prevê “Igual a 6”; 8 volta; t = 4; P pelo controle; a situação nova', async () => {
  const item = momento(65, 2)
  const game = await mount(item)
  await preve(game, item, 'Igual a 6')
  await game.digita(8)
  expect(game.fala()).toBe('3t = 24 olha só o z. A soma toda é t + 2t + 3t.')
  await game.digita(4)
  expect(game.fala()).toBe('t = 4. Confira no desenho: leve P até t = 4 com o +.')
  for (let k = 0; k < 4; k++) await game.tap('Aumentar t')
  await situa(
    game,
    item,
    'diferente',
    [2, 'Faz sentido na vida, mas não responde: a pergunta é quando ficam a 480 km um do outro.'],
    'É a mesma matemática da aula: 50t + 70t = 120t = 480. São 4 horas.',
    [0, 'Costume não prova: a 40 km/h cada um, levariam 6 h. Quem decide é a conta.'],
  )
  await game.close()
}, 20_000)

test('R66 M1 (base V26): prevê “2 vezes”; base 90; 92 volta; 180; três despejos; 30 volta; 60; a situação nova', async () => {
  const item = momento(66, 1)
  const game = await mount(item)
  await preve(game, item, '2 vezes')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  expect(game.fala()).toBe('Duas camadas de 90. Complete o registro: 90 × 2 = ?')
  await game.digita(92)
  expect(game.fala()).toBe('90 + 2 soma. São 2 camadas de 90: 90 × 2.')
  await game.digita(180)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  expect(game.fala()).toBe('Três pirâmides encheram o prisma! Complete: 180 ÷ 3 = ?')
  await game.digita(30)
  expect(game.fala()).toBe('30 é um terço da base. A pirâmide é um terço do prisma todo.')
  await game.digita(60)
  await situa(
    game,
    item,
    'diferente',
    [0, 'Metade daria 150 ml. Com mesma base e altura, 3 cones enchem o cilindro: é um terço.'],
    'É a mesma matemática da aula: mesma base e mesma altura, um terço. 300 ÷ 3 = 100 ml.',
    [1, 'Só a boca não basta: com metade da altura, o cone levaria 50 ml, não 100.'],
  )
  await game.close()
}, 20_000)

test('R66 M2 (base V26): prevê “Não passa”; base 48; 16 volta; 32; a situação nova', async () => {
  const item = momento(66, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(16)
  expect(game.fala()).toBe('Um terço de 96, e não de 48.')
  await game.digita(32)
  await situa(
    game,
    item,
    'certa',
    [2, 'Faz sentido na vida, mas não responde: a pergunta é quantos m³ há no monte.'],
    'É a mesma matemática da aula: base 3 × 3 = 9 m², e 9 × 2 ÷ 3 = 6 m³.',
    [0, 'Não: uma caixa de 3 × 3 × 2 tem 18 m³, sem dividir. O ÷ 3 é da pirâmide.'],
  )
  await game.close()
}, 20_000)

test('R67 M1 (base V33): prevê “De 20 a 40”; 3 filas por toque-toque; 56 volta; 28; a situação nova', async () => {
  const item = momento(67, 1)
  const game = await mount(item)
  await preve(game, item, 'De 20 a 40')
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  await poe(game, 1, 7)
  await poe(game, 2, 8)
  await poe(game, 1, 1)
  await poe(game, 2, 8)
  expect(game.fala()).toBe(
    'Listar todas daria trabalho. Conte sem listar: 8 posições, escolha 2. 8 × 7 ÷ 2 = ?',
  )
  await game.digita(56)
  expect(game.fala()).toBe(
    '8 × 7 = 56 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
  )
  await game.digita(28)
  await situa(
    game,
    item,
    'certa',
    [0, 'Faz sentido na vida, mas não responde: a pergunta é quantas divisões existem.'],
    'É a mesma matemática da aula: 10 lugares, 2 separadores. 10 × 9 ÷ 2 = 45.',
    [2, 'Vale, mas não conta: 9 opções por pessoa dariam 9 × 9 × 9 = 729, sem somar 8.'],
  )
  await game.close()
}, 20_000)

test('R67 M2 (base V33): prevê “Caem 1”; a fila 2, 2, 1 por toque-toque; 42 volta; 21; a situação nova', async () => {
  const item = momento(67, 2)
  const game = await mount(item)
  await preve(game, item, 'Caem 1')
  await poe(game, 1, 3)
  await poe(game, 2, 6)
  expect(game.fala()).toBe('Esta fila é a distribuição 2, 2, 1. Quantas filas diferentes existem?')
  await game.digita(42)
  expect(game.fala()).toBe(
    '7 × 6 = 42 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
  )
  await game.digita(21)
  await situa(
    game,
    item,
    'diferente',
    [2, '15 seria levando pelo menos 1 de cada tipo. Aqui um tipo pode ficar de fora.'],
    'É a mesma matemática da aula: 9 lugares, 2 separadores. 9 × 8 ÷ 2 = 36.',
    [0, 'Coincidência: com 6 pães seriam 8 × 7 ÷ 2 = 28, que não é quadrado.'],
  )
  await game.close()
}, 20_000)

test('R68 M1 (base V34): prevê “Sim, é inteiro”; bordas até 7 por 7; 18 volta; 6; 5 e 6 volta; 6 e 7; a situação nova', async () => {
  const item = momento(68, 1)
  const game = await mount(item)
  await preve(game, item, 'Sim, é inteiro')
  for (let k = 0; k < 6; k++) await game.tap('+ borda')
  expect(game.fala()).toBe(
    '49 passou de 37. Sem a borda amarela sobra um quadrado de 36, que cabe. Qual é √36?',
  )
  await game.digita(18)
  expect(game.fala()).toBe('36 ÷ 2 = 18 é a metade, não a raiz. 18 × 18 = 324.')
  await game.digita(6)
  expect(game.fala()).toBe(
    'Isso: 6 × 6 = 36 cabe e 7 × 7 = 49 passa. Entre quais inteiros fica √37?',
  )
  await game.tap('Entre 5 e 6')
  expect(game.fala()).toBe('6 × 6 = 36 ainda é menos que 37: a raiz passa de 6.')
  await game.tap('Entre 6 e 7')
  await situa(
    game,
    item,
    'diferente',
    [0, '25 × 25 = 625 m², muito mais que 50. A metade não é a raiz.'],
    'É a mesma matemática da aula: 49 < 50 < 64, então o lado fica entre 7 e 8 m.',
    [1, '40 também termina em 0, e o lado fica entre 6 e 7: 36 < 40 < 49.'],
  )
  await game.close()
}, 20_000)

test('R68 M2 (base V34): prevê “Não chega”; bordas até 10 por 10; 45 volta; 9; a situação nova', async () => {
  const item = momento(68, 2)
  const game = await mount(item)
  await preve(game, item, 'Não chega')
  for (let k = 0; k < 9; k++) await game.tap('+ borda')
  expect(game.fala()).toBe('100 passou de 90. √90 fica entre quais inteiros? Digite o menor.')
  await game.digita(45)
  expect(game.fala()).toBe('90 ÷ 2 = 45 é a metade, não a raiz. 45 × 45 = 2.025.')
  await game.digita(9)
  await situa(
    game,
    item,
    'certa',
    [1, '10 filas de 9 é um retângulo, não um quadrado: filas e colunas precisam ser iguais.'],
    'É a mesma matemática da aula: 81 < 90 < 100. O bloco tem 9 filas de 9, e sobram 9.',
    [0, 'Coincidência: com 50 cadeiras o 1º algarismo é 5, e o bloco tem 7 filas (49).'],
  )
  await game.close()
}, 20_000)
