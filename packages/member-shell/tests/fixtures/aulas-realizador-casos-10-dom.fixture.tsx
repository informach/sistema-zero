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

// O caso próprio do Realizador nas aulas 55 a 61 (`rv10-casos.ts`), jogado só com toques.

test('R55 M1 (46 × 18): prevê “Passa”; o corte errado; 6 × 10 e 40 × 8; 448 volta; 828; a situação nova', async () => {
  const item = momento(55, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 23 e 23')
  expect(game.fala()).toBe('Corte em dezenas e unidades: quantas dezenas inteiras cabem no 46?')
  await game.tap('Cortar em 40 e 6')
  await game.tap('Cortar em 10 e 8')
  await game.tap('Retângulo 6 por 10')
  await game.digita(60)
  await game.tap('Retângulo 40 por 8')
  await game.digita(320)
  await game.digita(448)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(828)
  await situa(
    game,
    item,
    'certa',
    [0, '20 × 10 + 3 × 4 = 212 esquece 2 partes: 3 × 10 e 20 × 4. São 4 áreas.'],
    'É a mesma matemática da aula: as 4 partes do galpão somam 322 m².',
    [2, '20 × 10 = 200 deixa de fora 122 m²: as outras 3 partes também são chão.'],
  )
  await game.close()
}, 20_000)

test('R55 M2 (57 × 16): prevê “Passa”; as quatro áreas; 542 volta; 912; a situação nova', async () => {
  const item = momento(55, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 50 e 7')
  await game.tap('Cortar em 10 e 6')
  for (const [rotulo, area] of [
    ['Retângulo 50 por 10', 500],
    ['Retângulo 7 por 10', 70],
    ['Retângulo 50 por 6', 300],
    ['Retângulo 7 por 6', 42],
  ] as const) {
    await game.tap(rotulo)
    await game.digita(area)
  }
  await game.digita(542)
  expect(game.fala()).toBe('Faltaram dois retângulos: 7 × 10 e 50 × 6.')
  await game.digita(912)
  await situa(
    game,
    item,
    'diferente',
    [1, 'O 1 do 18 vale 10: a linha é 35 × 10 = 350, não 35.'],
    'É a mesma matemática da aula: 10 parcelas mais 8 parcelas dão R$ 630.',
    [0, 'Terminar em 0 não prova: 620 também termina, e 620 não é 35 × 18.'],
  )
  await game.close()
}, 20_000)

test('R56 M1 (1390 ÷ 8): prevê “Não passa”; os grupos; 11 volta; 173; 0 volta; 6; a situação nova', async () => {
  const item = momento(56, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('100 grupos de 8')
  for (let i = 0; i < 7; i++) await game.tap('10 grupos de 8')
  for (let i = 0; i < 3; i++) await game.tap('1 grupo de 8')
  expect(game.fala()).toBe(
    'Não cabe mais nenhum grupo de 8. Agora o registro: some os grupos de cada etapa.',
  )
  await game.digita(11)
  expect(game.fala()).toBe(
    'Cada toque vale 100, 10 ou 1 grupo, pelo tamanho. Confira as tiradas de cada tamanho.',
  )
  await game.digita(173)
  await game.digita(0)
  expect(game.fala()).toBe(
    '0 é o último algarismo de 1390, não o que sobra. Olhe o estoque no fim.',
  )
  await game.digita(6)
  await situa(
    game,
    item,
    'certa',
    [0, '9 × 8 = 72: sobram 3 sacos na loja. O resto também precisa de viagem.'],
    'É a mesma matemática da aula: 75 = 9 × 8 + 3. Os 3 sacos de fora pedem mais uma: 9 viagens.',
    [2, 'Com resto 8, também seria mais uma viagem. Não é o tamanho do resto: é sobrar algum.'],
  )
  await game.close()
}, 20_000)

test('R56 M2 (2475 ÷ 6): prevê “Vai ser 5”; os grupos; 5 volta; 3; a situação nova', async () => {
  const item = momento(56, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai ser 5')
  for (let i = 0; i < 4; i++) await game.tap('100 grupos de 6')
  await game.tap('10 grupos de 6')
  for (let i = 0; i < 2; i++) await game.tap('1 grupo de 6')
  await game.digita(5)
  expect(game.fala()).toBe('5 é o último algarismo de 2475, não o que sobra. Tire os grupos.')
  await game.digita(3)
  await situa(
    game,
    item,
    'diferente',
    [1, '250 ÷ 14 = 17,8…: o 8 depois da vírgula é pedaço de instalação, não metros.'],
    'É a mesma matemática da aula: tirando as instalações completas, sobram 12 m de fio.',
    [0, 'O último algarismo de 250 é 0, e sobram 12. O resto vem da divisão, não do número.'],
  )
  await game.close()
}, 20_000)

test('R57 M1 (11 lados): prevê “9”; um lado recusado; 8 diagonais; 8 volta; 9 e 1620; a situação nova', async () => {
  const item = momento(57, 1)
  const game = await mount(item)
  await preve(game, item, '9')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  for (let c = 3; c <= 10; c++) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('8 diagonais! O polígono virou triângulos. Quantos triângulos?')
  await game.digita(8)
  expect(game.fala()).toBe('8 são as diagonais. Conte os triângulos pintados.')
  await game.digita(9)
  await game.digita(1980)
  expect(game.fala()).toBe('1980 usa os 11 lados. São os triângulos que valem 180° cada.')
  await game.digita(1620)
  await situa(
    game,
    item,
    'certa',
    [0, '6 × 180 = 1080 conta um triângulo por lado. De um canto, saem 2 triângulos a menos.'],
    'É a mesma matemática da aula: 6 lados dão 4 triângulos, e a soma tem que dar 720°.',
    [2, 'Do quadrado (360°) ao pentágono (540°), um lado a mais somou 180°, não 90°.'],
  )
  await game.close()
}, 20_000)

test('R57 M2 (14 lados): prevê “270°”; 11 diagonais; 2520 volta; 2160; a situação nova', async () => {
  const item = momento(57, 2)
  const game = await mount(item)
  await preve(game, item, '270°')
  for (let c = 3; c <= 13; c++) await game.tap(`Canto ${c}`)
  await game.digita(2520)
  expect(game.fala()).toBe('2520 usa os 14 lados. São os triângulos que valem 180° cada.')
  await game.digita(2160)
  await situa(
    game,
    item,
    'diferente',
    [0, '1440 ÷ 180 = 8 conta os triângulos. O contorno tem 2 lados a mais que triângulos.'],
    'É a mesma matemática da aula: 8 triângulos saem de um polígono de 10 lados.',
    [1, 'Então 10 lados dariam 1800°. São os triângulos que valem 180°, e há 2 a menos que lados.'],
  )
  await game.close()
}, 20_000)

test('R58 M1 (12, 3 e 7): prevê “Não é”; em ordem por toque-toque; 7; 22 volta; 7; a situação nova', async () => {
  const item = momento(58, 1)
  const game = await mount(item)
  await preve(game, item, 'Não é')
  await game.tap('Barra 12')
  await game.tap('Lugar: maior')
  await game.tap('Barra 3')
  await game.tap('Lugar: menor')
  await game.digita(7)
  await game.digita(22)
  expect(game.fala()).toBe('22 é a soma das três. A mediana não é conta: é a do meio, em ordem.')
  await game.digita(7)
  await situa(
    game,
    item,
    'certa',
    [0, 'R$ 118 está no meio só na ordem em que as contas chegaram. Antes, ponha em ordem.'],
    'É a mesma matemática da aula: em ordem, o do meio é R$ 61.',
    [1, 'A média é 352 ÷ 5 = 70,40: a conta de 118 puxa a média para cima.'],
  )
  await game.close()
}, 20_000)

test('R58 M2 (o 13 vira 40): prevê “A mediana”; 18 volta; 9; 54 volta; 18; a situação nova', async () => {
  const item = momento(58, 2)
  const game = await mount(item)
  await preve(game, item, 'A mediana')
  await game.tap('O 13 virou 40')
  await game.digita(18)
  expect(game.fala()).toBe('A mediana não é uma conta: é a barra do meio, com a fila em ordem.')
  await game.digita(9)
  await game.digita(54)
  expect(game.fala()).toBe('54 é a soma das três. A média é a parte de cada uma.')
  await game.digita(18)
  await situa(
    game,
    item,
    'diferente',
    [1, '8750 ÷ 5 = 1750: a casa grande puxa a média. Nenhum dos outros 4 aluguéis chega a isso.'],
    'É a mesma matemática da aula: em ordem, o do meio é R$ 1050. O aluguel alto quase não mexe nela.',
    [1, 'A média deu 1750, redondo. O problema é o valor extremo, não a conta.'],
  )
  await game.close()
}, 20_000)

test('R59 M1 (soma 35, diferença 19): prevê “Não passa”; tira o pedaço; 16, 8; devolve; 11 volta; 27; a situação nova', async () => {
  const item = momento(59, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Tirar a diferença')
  await game.digita(54)
  expect(game.fala()).toBe('Tire o pedaço: é menos, não mais.')
  await game.digita(16)
  await game.digita(8)
  await game.tap('Pedaço da diferença, 19, fora da barra')
  await game.digita(11)
  expect(game.fala()).toBe('O pedaço volta para o maior: some, não tire.')
  await game.digita(27)
  await situa(
    game,
    item,
    'certa',
    [0, '950 e 950 têm diferença 0, não 300. Falta usar a segunda condição.'],
    'É a mesma matemática da aula: tira a diferença, reparte e devolve: R$ 1100 no quarto maior.',
    [1, 'Ser redondo não prova: 1200 e 700 também somam 1900, mas a diferença é 500.'],
  )
  await game.close()
}, 20_000)

test('R59 M2 (soma 38, diferença 14): prevê “É 33”; tira o pedaço; 33 volta; 26; a situação nova', async () => {
  const item = momento(59, 2)
  const game = await mount(item)
  await preve(game, item, 'É 33')
  await game.tap('Pedaço da diferença, 14, na barra do maior')
  await game.digita(33)
  expect(game.fala()).toBe(
    'Metade da soma mais o pedaço inteiro passa da conta: o pedaço também foi repartido.',
  )
  await game.digita(26)
  await situa(
    game,
    item,
    'diferente',
    [1, '48 e 48 têm diferença 0, não 18. Metade da soma só serve sem diferença.'],
    'É a mesma matemática da aula: sem os 18 a mais, os dois turnos ficam iguais. De manhã, 57 sacos.',
    [2, 'Ser par não basta: soma 96 e diferença 17 dariam 56,5 e 39,5.'],
  )
  await game.close()
}, 20_000)

test('R60 M1 (de 21 a 29): prevê “Passa”; 196 volta; 225; 25 volta; 75; a peça que estoura volta; a grade; a situação nova', async () => {
  const item = momento(60, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.digita(196)
  expect(game.fala()).toBe('Faltou o 29.')
  await game.digita(225)
  await game.digita(25)
  expect(game.fala()).toBe('25 é o número do centro. A linha soma três números.')
  await game.digita(75)
  expect(game.fala()).toBe(
    'Isso: cada linha soma 75. Complete a grade: toque numa peça e depois numa casa.',
  )
  await game.tap('Peça 26')
  await game.tap('Casa 1')
  expect(game.fala()).toBe('Essa diagonal passou de 75.')
  for (const [peca, casa] of [
    ['Peça 22', 'Casa 1'],
    ['Peça 26', 'Casa 3'],
    ['Peça 21', 'Casa 6'],
    ['Peça 24', 'Casa 7'],
    ['Peça 23', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await situa(
    game,
    item,
    'certa',
    [1, '9 ÷ 3 reparte a quantidade de pacotes, não o peso. O peso todo é 5 + 6 + … + 13.'],
    'É a mesma matemática da aula: os 9 pacotes somam 81 kg, e 81 ÷ 3 = 27 kg.',
    [2, 'O 13 não decide: com pacotes de 6 a 14 kg, cada um levaria 30, não 13.'],
  )
  await game.close()
}, 20_000)

test('R60 M2 (de 34 a 42): prevê “13”; 88 volta; 114; a grade; a situação nova', async () => {
  const item = momento(60, 2)
  const game = await mount(item)
  await preve(game, item, '13')
  await game.digita(88)
  expect(game.fala()).toBe('Cada linha tem 3 números, e cada um deles cresceu 13.')
  await game.digita(114)
  for (const [peca, casa] of [
    ['Peça 42', 'Casa 2'],
    ['Peça 35', 'Casa 3'],
    ['Peça 41', 'Casa 7'],
    ['Peça 36', 'Casa 4'],
    ['Peça 40', 'Casa 6'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await situa(
    game,
    item,
    'diferente',
    [0, 'Cada uma faz 3 plantões, e cada um cresceu 1 h: são 3 h a mais, não 1.'],
    'É a mesma matemática da aula: 72 ÷ 3 = 24 h para cada uma.',
    [1, 'Cada uma tem 3 plantões: cresce 3, de 21 para 24. Crescer 1 daria 22.'],
  )
  await game.close()
}, 20_000)

test('R61 M1 (× 4 e + 13, saiu 81): prevê “Não passa”; 94 volta; 68; 64 volta; 17; 81; a situação nova', async () => {
  const item = momento(61, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Desfazer + 13')
  expect(game.fala()).toBe('Desfazer o + 13 é tirar 13. Quanto é 81 − 13?')
  await game.digita(94)
  expect(game.fala()).toBe('Desfazer o + 13 é tirar 13, não somar.')
  await game.digita(68)
  await game.tap('Desfazer × 4')
  await game.digita(64)
  expect(game.fala()).toBe('Desfazer o × 4 é dividir por 4, não tirar 4.')
  await game.digita(17)
  await game.digita(81)
  await situa(
    game,
    item,
    'certa',
    [0, 'Isso desfaz na mesma ordem. O desconto veio por último: desfaça ele primeiro.'],
    'É a mesma ideia da aula: desfaz o desconto, R$ 120, e depois o frete: o preço era R$ 105.',
    [2, 'Preço comum não confere nada: o que confere é refazer as contas e chegar a 90.'],
  )
  await game.close()
}, 20_000)

test('R61 M2 (− 9 e × 5, saiu 95): prevê “Pelo − 9”; desfaz os dois; 10 volta; 28; a situação nova', async () => {
  const item = momento(61, 2)
  const game = await mount(item)
  await preve(game, item, 'Pelo − 9')
  await game.tap('Desfazer × 5')
  await game.tap('Desfazer − 9')
  await game.digita(10)
  expect(game.fala()).toBe('Desfazer o − 9 é somar 9, não tirar.')
  await game.digita(28)
  await situa(
    game,
    item,
    'diferente',
    [1, 'Isso tira a visita antes de desfazer o dobro: dá 175, e (175 + 30) × 2 = 410, não 380.'],
    'É a mesma ideia da aula: desfaz o dobro e depois a visita. As horas deram R$ 160.',
    [
      0,
      'Não é sempre: se a visita entrasse depois do dobro, o primeiro a desfazer seria a visita.',
    ],
  )
  await game.close()
}, 20_000)
