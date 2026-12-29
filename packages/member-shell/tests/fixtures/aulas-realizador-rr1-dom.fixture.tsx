import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { tabelaFalaPronta } from '@sistemazero/core/activity-games/explorador/k2'
import { K_SITUACAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { RR1_AULAS } from '@sistemazero/core/activity-games/explorador/rr1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = RR1_AULAS[aula]?.[m - 1]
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

// ── Os brinquedos da base (as mesmas jogadas do Visionário) ─────────────────────────────────

async function casas1(game: Jogo) {
  await game.tap('Cartão 3')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  await game.tap('Cartão 4')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 3')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(7)
  expect(game.fala()).toBe('4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.')
  await game.digita(430)
}
async function casas2(game: Jogo) {
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 4')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
  )
  await game.tap('Cartão 4')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
}
async function bloco(game: Jogo) {
  await game.tap('Posição 1: estrela')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: quadrado')
}
async function ciclo1(game: Jogo) {
  await bloco(game)
  for (let k = 0; k < 7; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 24.')
  await game.digita(2)
  await game.tap('estrela')
  expect(game.fala()).toBe('Sobra 2: é o 2º do bloco.')
  await game.tap('círculo')
}
async function ciclo2(game: Jogo) {
  for (let k = 0; k < 10; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('círculo')
  expect(game.fala()).toBe('Círculo fica no meio do bloco.')
  await game.tap('quadrado')
}
async function tabela1(game: Jogo) {
  await game.tap('Símbolo estrela: testar cada moldura')
  await game.tap('Símbolo lua: testar cada moldura')
  await game.digita(9)
  expect(game.fala()).toBe(
    '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  )
  await game.digita(10)
  await game.digita(9)
}
async function tabela2(game: Jogo) {
  for (const s of ['estrela', 'lua', 'coração', 'gota'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(8)
  expect(game.fala()).toBe('4 mais 4 conta as peças, não os pares.')
  await game.digita(15)
}
async function caixas1(game: Jogo) {
  for (let k = 0; k < 3; k++) await game.tap('Caixa 1')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 2')
  expect(game.fala()).toBe('3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?')
  await game.digita(6)
  await game.tap('Caixa 1')
  await game.digita(6)
  expect(game.fala()).toBe('Com 6 dá para não ter 4. Conte a peça a mais.')
  await game.digita(7)
}
async function caixas2(game: Jogo) {
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4']) await game.tap(caixa)
  await game.tap('Caixa 3')
  await game.digita(12)
  expect(game.fala()).toBe('Com 12 todas ficam com 3.')
  await game.digita(13)
}
async function fracoes1(game: Jogo) {
  await game.tap('Cortar depois da peça 6')
  await game.tap('Parte de 6 peças', 1)
  await game.digita(6)
  await game.tap('Cortar depois da peça 2')
  await game.tap('Cortar depois da peça 4')
  await game.tap('Parte de 2 peças')
  await game.digita(4)
  expect(game.fala()).toBe('4 é o terço de 12. O inteiro agora é o resto: 6.')
  await game.digita(2)
  await game.digita(4)
}
async function fracoes2(game: Jogo) {
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 12 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 4 peças')
  await game.digita(4)
  expect(game.fala()).toBe('O terço é do resto, 12 peças, não das 24.')
  await game.digita(8)
}
async function pistas1(game: Jogo) {
  await game.tap('A regra: todo triângulo é listrado')
  await game.tap('O cartão')
  await game.tap('liso')
  expect(game.fala()).toBe('Liso não pode: a regra vale para todo triângulo.')
  await game.tap('listrado')
  await game.tap('Desenho listrado')
  await game.tap('Lacuna do registro')
}
async function pistas2(game: Jogo) {
  expect(game.container.textContent).toContain('Concluir')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('triângulo', 'liso')
  expect(game.fala()).toBe('Quebra a regra: todo triângulo é listrado.')
  await fazer('triângulo', 'listrado')
  await fazer('quadrado', 'listrado')
  expect(game.has('Sim')).toBe(false)
  expect(game.has('Não')).toBe(false)
}
async function escala1(game: Jogo) {
  await game.tap('Régua em centímetros')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(6000)
  await game.digita(600)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(60)
}
async function escala2(game: Jogo) {
  await game.tap('Régua em centímetros')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(12000)
  expect(game.fala()).toBe('Isso está em centímetros. A pergunta pede metros.')
  await game.digita(120)
}
async function sinais1(game: Jogo) {
  await game.tap('Sino A: mais 12 segundos')
  await game.tap('Sino A: mais 12 segundos')
  await game.digita(36)
  await game.tap('Apito B: mais 18 segundos')
  await game.tap('Apito B: mais 18 segundos')
  await game.digita(216)
  expect(game.fala()).toBe('12 × 18 também é um encontro, mas não o primeiro.')
  await game.digita(36)
}
async function sinais2(game: Jogo) {
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Apito B: mais 24 segundos')
  await game.tap('Apito B: mais 24 segundos')
  await game.digita(96)
  expect(game.fala()).toBe('Também é encontro, mas antes já tocaram juntos.')
  await game.digita(48)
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

test('R01 M1: prevê “Passa de 400”; o 3 na centena volta; 7 volta; 430; a situação', () =>
  joga(1, 1, 'Passa de 400', casas1))
test('R01 M2: prevê “Fica igual”; 504 volta; 540; a situação', () =>
  joga(1, 2, 'Fica igual', casas2))
test('R02 M1: prevê “Meio”; o bloco; 7 blocos; 3 volta; 2; o círculo; a situação', () =>
  joga(2, 1, 'Meio', ciclo1))
test('R02 M2: prevê “Não”; 10 blocos; o círculo volta; o quadrado; a situação', () =>
  joga(2, 2, 'Não', ciclo2))
test('R07 M1: prevê “Mais de 7”; a linha enche; 9 volta; 10 e 9; a situação', () =>
  joga(7, 1, 'Mais de 7', tabela1))
test('R07 M2: prevê “Não passa”; a tabela 4 × 4; 8 volta; 15; a situação', () =>
  joga(7, 2, 'Não passa', tabela2))

test('R12 M1: prevê “8 blocos”; parar cedo volta; o 8º bloco fecha no 24; 3 volta; 0; a estrela volta; o quadrado; a situação', () =>
  joga(12, 1, '8 blocos', async (game) => {
    await bloco(game)
    expect(game.fala()).toBe(
      'O bloco tem 3 símbolos. Agora pule de 3 em 3 na régua, sem passar do 24.',
    )
    for (let k = 0; k < 7; k++) await game.tap('Pular mais 1 bloco')
    await game.tap('Parar aqui')
    expect(game.said.at(-1)).toBe('Ainda cabe mais um bloco inteiro até o 24.')
    // O 8º bloco chega exatamente ao 24: a régua para sozinha e abre o registro.
    await game.tap('Pular mais 1 bloco')
    expect(game.fala()).toBe(
      '8 blocos chegam ao 24. Complete o registro: quanto sobra depois deles?',
    )
    expect(game.container.textContent).toContain('24 = 8 blocos de 3 +')
    await game.digita(3)
    expect(game.fala()).toBe('Com mais 3 seria outro bloco, até o 27. O 8º bloco já chega ao 24.')
    await game.digita(0)
    expect(game.fala()).toBe('Sobra 0: o 8º bloco termina no 24. Qual símbolo fica no 24?')
    // O registro com o 0 continua visível.
    expect(game.el('A sobra')?.textContent).toContain('0')
    await game.tap('estrela')
    expect(game.fala()).toBe(
      'Sobra 0 não é o começo: o 24 fecha o 8º bloco. A estrela volta no 25.',
    )
    await game.tap('círculo')
    expect(game.fala()).toBe('Círculo fica no meio do bloco. Sobra 0: o 24 fecha o bloco.')
    await game.tap('quadrado')
  }))
test('R12 M2: prevê “Continua quadrado”; 10 blocos; o círculo volta; o quadrado; a situação', () =>
  joga(12, 2, 'Continua quadrado', ciclo2))

test('R13 M1: prevê “Precisa mais”; o pior caso, 3 + 3; mais uma; 6 volta; 7; a situação', () =>
  joga(13, 1, 'Precisa mais', caixas1))
test('R13 M2: prevê “14 ou mais”; 12 no pior caso; a 13ª; 12 volta; 13; a situação', () =>
  joga(13, 2, '14 ou mais', caixas2))
test('R15 M1: prevê “Menos que 6”; metade; o terço do resto; 4 volta; sobram 4; a situação', () =>
  joga(15, 1, 'Menos que 6', fracoes1))
test('R15 M2: prevê “Não”; ÷ 2 e ÷ 3; 4 volta; 8; a situação', () => joga(15, 2, 'Não', fracoes2))

test('R18 M1: prevê “Passa de 15”; a tabela 3 × 6 com o pentágono; 9 volta; 18; 16 volta; 17; a situação', () =>
  joga(18, 1, 'Passa de 15', async (game) => {
    expect(game.has('Moldura pentágono')).toBe(true)
    expect(game.has('Par proibido: lua no triângulo')).toBe(true)
    await game.tap('Par proibido: lua no triângulo')
    expect(game.said.at(-1)).toBe('Esse par é proibido. Ele não entra.')
    for (const s of ['estrela', 'lua', 'coração'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    expect(game.said.at(-1)).toBe(
      'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?',
    )
    expect(game.container.textContent).toContain('3 × 6 =')
    await game.digita(9)
    expect(game.fala()).toBe('3 mais 6 conta as peças, não os pares. Cada linha tem 6 casas.')
    await game.digita(18)
    expect(game.fala()).toBe('Isso, 18 pares ao todo. Agora tire o proibido: 18 − 1.')
    expect(game.container.textContent).toContain('18 − 1 =')
    await game.digita(16)
    expect(game.fala()).toBe('Só um par é proibido. Tire só ele, não dois.')
    await game.digita(17)
  }))
test('R18 M2: prevê “Mais que 17”; a tabela 4 × 4; 8 volta; 15; a situação', () =>
  joga(18, 2, 'Mais que 17', tabela2))

test('R19 M1: prevê “Certeza”; a regra, o cartão; liso volta; o desenho listrado; a situação', () =>
  joga(19, 1, 'Certeza', pistas1))
test('R19 M2: prevê “Certeza”; os cartões; o contraexemplo abre a situação', () =>
  joga(19, 2, 'Certeza', pistas2))
test('R21 M1: prevê “Menos de 100 m”; a régua; 3 cm; 6000 cm; 600 volta; 60; a situação', () =>
  joga(21, 1, 'Menos de 100 m', escala1))
test('R21 M2: prevê “Dobra”; 1 : 4000; 12000 volta; 120; a situação', () =>
  joga(21, 2, 'Dobra', escala2))
test('R24 M1: prevê “Depois”; 12, 24; 36; os toques de B; 216 volta; 36; a situação', () =>
  joga(24, 1, 'Depois', sinais1))
test('R24 M2: prevê “Antes”; dois de A e dois de B; 96 volta; 48; a situação', () =>
  joga(24, 2, 'Antes', sinais2))

test('R26 M1: prevê “Uma”; o bloco; passar do 25 volta; 8 blocos; 0 volta; 1; o círculo volta; a estrela; 26 volta; o 28; a situação', () =>
  joga(26, 1, 'Uma', async (game) => {
    expect(game.container.textContent).toContain('Mesmo símbolo')
    await bloco(game)
    for (let k = 0; k < 8; k++) await game.tap('Pular mais 1 bloco')
    await game.tap('Pular mais 1 bloco')
    expect(game.said.at(-1)).toBe('Passou da posição 25. Esse bloco não cabe inteiro.')
    await game.tap('Parar aqui')
    expect(game.fala()).toBe('8 blocos chegam ao 24. Complete o registro: quanto sobra até o 25?')
    expect(game.container.textContent).toContain('25 = 8 blocos de 3 +')
    await game.digita(0)
    expect(game.fala()).toBe('Os blocos param no 24, e o 25 vem depois: sobra alguma posição.')
    await game.digita(1)
    expect(game.fala()).toBe('Sobra 1: só o 25, o 1º depois do 24. Qual símbolo fica no 25?')
    expect(game.has('Posição 26')).toBe(false)
    await game.tap('círculo')
    expect(game.fala()).toBe('Sobra 1: é o 1º do bloco, não o 2º.')
    await game.tap('estrela')
    // O passo novo: a figura do 25 aparece e os botões de 26 a 30 entram no lugar das figuras.
    expect(game.fala()).toBe(
      'Isso: sobra 1, o 1º do bloco. Agora generalize: de 26 a 30, onde mais há estrela?',
    )
    expect(game.has('Posição 25: estrela')).toBe(true)
    expect(game.has('círculo')).toBe(false)
    expect(game.container.textContent).toContain('De 26 a 30, onde há estrela?')
    await game.tap('Posição 1: estrela')
    expect(game.said.at(-1)).toBe('Agora toque nos números de 26 a 30.')
    await game.tap('Posição 26')
    expect(game.fala()).toBe('26 − 25 = 1: anda 1 dentro do bloco. É círculo.')
    expect(game.el('Posição 26')?.classList).toContain('fg-wrong')
    await game.tap('Posição 30')
    expect(game.fala()).toBe('30 − 25 = 5, que não é múltiplo de 3. O 30 fecha bloco: quadrado.')
    await game.tap('Posição 28')
  }))
test('R26 M2: prevê “Tem estrela”; 10 blocos; o círculo volta; o quadrado; a situação', () =>
  joga(26, 2, 'Tem estrela', ciclo2))

test('R30 M1: prevê “5 + 3”; a tabela 5 × 3 com o raio, sem proibido; 8, 3 e 5 voltam; 15; a situação', () =>
  joga(30, 1, '5 + 3', async (game, item) => {
    expect(game.has('Símbolo raio: testar cada moldura')).toBe(true)
    expect(game.has('Par proibido')).toBe(false)
    expect(game.container.textContent).toContain('cada símbolo com cada moldura')
    expect(game.container.textContent).toContain('5 × 3 =')
    await game.tap('raio no quadrado')
    expect(game.said.at(-1)).toBe('Raio no quadrado.')
    for (const s of ['estrela', 'lua', 'coração', 'gota', 'raio'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    expect(game.said.at(-1)).toBe(
      tabelaFalaPronta(item.config as unknown as Parameters<typeof tabelaFalaPronta>[0]),
    )
    expect(game.said.at(-1)).toBe('Tabela pronta. Complete o registro: quantos pares ao todo?')
    await game.digita(8)
    expect(game.fala()).toBe('5 mais 3 conta as peças, não os pares. Cada linha tem 3 casas.')
    await game.digita(3)
    expect(game.fala()).toBe('3 é uma linha só. São 5 linhas de 3.')
    await game.digita(5)
    expect(game.fala()).toBe('5 são os símbolos. Cada um faz 3 pares.')
    await game.digita(15)
  }))
test('R30 M2: prevê “Uma linha inteira”; a tabela 4 × 4; 8 volta; 15; a situação', () =>
  joga(30, 2, 'Uma linha inteira', tabela2))

test('R39 M1: prevê “Só virando”; a regra, o cartão; liso volta; o desenho listrado; a situação', () =>
  joga(39, 1, 'Só virando', pistas1))
test('R39 M2: prevê “Não continua”; os cartões; o contraexemplo abre a situação', () =>
  joga(39, 2, 'Não continua', pistas2))
test('R46 M1: prevê “Não pode”; a regra, o cartão; liso volta; o desenho listrado; a situação', () =>
  joga(46, 1, 'Não pode', pistas1))
test('R46 M2: prevê “Vale também”; os cartões; o contraexemplo abre a situação', () =>
  joga(46, 2, 'Vale também', pistas2))
