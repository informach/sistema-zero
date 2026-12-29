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

const espera = (ms: number) => act(async () => new Promise((ok) => setTimeout(ok, ms)))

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

const ESQUERDA = 'Peso de 1 kg, prato da esquerda. Toque para tirar.'
const DIREITA = 'Peso de 1 kg, prato da direita. Toque para tirar.'

/**
 * O módulo 2 do Realizador (aulas 7 a 12) com o caso próprio (`rv2-casos.ts`, revisão de
 * 22/12/2026): cada momento do curso (`AULAS_REALIZADOR`) jogado só com toques, da previsão ao fim
 * da situação nova, com erros típicos de cada brinquedo no caminho.
 */

test('R07 M1: prevê “Passa de 10”; a tabela 2 × 6 com o pentágono; 8 volta; 12; 6 volta; 11; a situação', () =>
  joga(7, 1, 'Passa de 10', async (game) => {
    expect(game.el('Moldura pentágono')).not.toBeNull()
    await game.tap('Par proibido: raio no triângulo')
    expect(game.said.at(-1)).toBe('Esse par é proibido. Ele não entra.')
    for (const s of ['lua', 'raio']) await game.tap(`Símbolo ${s}: testar cada moldura`)
    expect(game.said.at(-1)).toBe(
      'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?',
    )
    expect(game.container.textContent).toContain('2 × 6 =')
    await game.digita(8)
    expect(game.fala()).toBe(
      '2 mais 6 conta as peças, não os pares. Cada linha tem uma casa por moldura.',
    )
    await game.digita(12)
    expect(game.fala()).toBe('Isso, a tabela toda. Agora tire só o par proibido.')
    await game.digita(6)
    expect(game.fala()).toBe('Só sai a casa do cadeado, não a linha inteira do raio.')
    await game.digita(11)
  }))

test('R07 M2: prevê “Mais que antes”; a tabela 4 × 2; 6 volta; 7; a situação', () =>
  joga(7, 2, 'Mais que antes', async (game) => {
    expect(game.el('Par proibido: coração no hexágono')).not.toBeNull()
    for (const s of ['estrela', 'coração', 'gota', 'raio'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    expect(game.said.at(-1)).toBe('Tabela pronta. Quantos pares podem ser feitos?')
    await game.digita(6)
    expect(game.fala()).toBe(
      'Só sai a casa do cadeado: nem a linha inteira do coração, nem 4 mais 2 peças.',
    )
    await game.digita(7)
  }))

test('R08 M1: prevê “É a B”; lê A = 9; a fila B, C, A; a fala não lista as medidas; 5 volta; 4; a situação', () =>
  joga(8, 1, 'É a B', async (game) => {
    await game.digita(9)
    expect(game.fala()).toBe(
      'A = 9 cm. Agora ponha em ordem: toque nas barras da menor para a maior.',
    )
    for (const barra of ['Barra B', 'Barra C', 'Barra A']) await game.tap(barra)
    expect(game.fala()).toBe(
      'Em ordem. Qual é a mediana? Olhe a barra do centro da fila e complete o registro.',
    )
    await game.digita(5)
    expect(game.fala()).toBe('5 é a média: 15 ÷ 3. A mediana é a medida do centro da fila.')
    await game.digita(4)
  }))

test('R08 M2: prevê “Aumenta 2”; sem rótulos; a fila C, A, B; 7 volta; 6; a situação', () =>
  joga(8, 2, 'Aumenta 2', async (game) => {
    for (const barra of ['Barra C', 'Barra A', 'Barra B']) await game.tap(barra)
    expect(game.fala()).toBe('Em ordem. Qual é a mediana? Leia o valor na escala.')
    await game.digita(7)
    expect(game.fala()).toBe('7 é a média: 21 ÷ 3. A mediana é a medida do centro da fila.')
    await game.digita(6)
  }))

test('R09 M1: prevê “Continua igual”; tira de um lado e do outro; a fala não diz os quilos; 14 volta; 10 e 5; a situação', () =>
  joga(9, 1, 'Continua igual', async (game) => {
    await game.tap(ESQUERDA)
    expect(game.said.at(-1)).toBe(
      'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
    )
    await game.tap(DIREITA)
    await game.tap(DIREITA)
    await game.tap(ESQUERDA)
    expect(game.fala()).toBe(
      'Igual! Só as caixas contra os pesos da direita. Complete o registro: quanto ficou à direita?',
    )
    await game.digita(14)
    expect(game.fala()).toBe('Tiramos 2 kg: o total diminui, não aumenta.')
    await game.digita(10)
    expect(game.fala()).toBe('Isso: as duas caixas pesam 10 kg. Agora reparta entre elas.')
    await game.digita(5)
  }))

test('R09 M2: prevê “Mais que 5 kg”; 6 kg junto; 5 volta; tira 6 de cada lado; 3; a situação', () =>
  joga(9, 2, 'Mais que 5 kg', async (game) => {
    expect(game.container.textContent).toContain('2 caixas + 6 = 12')
    await game.digita(5)
    expect(game.fala()).toBe(
      'Esse era o peso com 2 kg junto às caixas. Agora são 6: tire os 6 dos dois lados.',
    )
    for (let k = 0; k < 6; k++) {
      await game.tap(ESQUERDA)
      await game.tap(DIREITA)
    }
    expect(game.fala()).toBe('Igual! 2 caixas contra 6 kg. Quanto pesa cada caixa?')
    await game.digita(3)
  }))

test('R10 M1: prevê “Mais que 5”; um caminho de 5 passos; 4, 6 e 10; a situação das pizzas', () =>
  joga(10, 1, 'Mais que 5', async (game) => {
    for (const p of [
      'Ponto (1, 0)',
      'Ponto (1, 1)',
      'Ponto (2, 1)',
      'Ponto (3, 1)',
      'Estrela (3, 2)',
    ])
      await game.tap(p)
    expect(game.state().play).toMatchObject({ caminho: 'RURRU' })
    await espera(2700)
    await game.tap('Ponto (3, 1)')
    await game.digita(5)
    expect(game.fala()).toBe('Some as duas entradas: a de baixo e a da esquerda.')
    await game.digita(4)
    await game.tap('Ponto (2, 2)')
    await game.digita(6)
    await game.tap('Estrela (3, 2)')
    await game.digita(10)
    expect(game.state().play).toMatchObject({ registro: [4, 6, 10] })
  }))

test('R10 M2: prevê “Mais que o dobro”; 5 → e 2 ↑; a linha 1 por toque; 2 volta, 3; 6, 10, 15; 7 volta na estrela; 21', () =>
  joga(10, 2, 'Mais que o dobro', async (game) => {
    for (let x = 1; x <= 5; x++) await game.tap(`Ponto (${x}, 1)`)
    expect(game.state().play).toMatchObject({ tocados: [0, 1, 2, 3, 4] })
    await game.tap('Ponto (1, 2)')
    await game.digita(2)
    expect(game.fala()).toBe('2 é só uma entrada. Some as duas: a de baixo e a da esquerda.')
    await game.digita(3)
    for (const [p, v] of [
      ['Ponto (2, 2)', 6],
      ['Ponto (3, 2)', 10],
      ['Ponto (4, 2)', 15],
      ['Estrela (5, 2)', 7],
    ] as const) {
      await game.tap(p)
      await game.digita(v)
    }
    expect(game.fala()).toBe('7 é o tamanho de um caminho: 5 + 2 passos. Aqui é quantos caminhos.')
    await game.digita(21)
    expect(game.state().play).toMatchObject({ registro: [3, 6, 10, 15, 21] })
  }))

test('R11 M1: prevê “8”; 15 volta; 54; tira o pedaço; 48 volta; 46; a situação', () =>
  joga(11, 1, '8', async (game) => {
    expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 30')
    await game.digita(15)
    expect(game.fala()).toBe(
      'Somar os lados não conta os quadradinhos. Conte uma linha e quantas linhas iguais há.',
    )
    await game.digita(54)
    await game.tap('O pedaço de 4 por 2')
    expect(game.state().play).toMatchObject({ tirou: true })
    await game.digita(48)
    expect(game.fala()).toBe(
      'Tirar 4 + 2 soma os lados do pedaço. Ele tem 2 linhas de 4 quadradinhos.',
    )
    await game.digita(46)
  }))

test('R11 M2: prevê “Mais de 30”; tira o pedaço; 34 volta; 31; a situação', () =>
  joga(11, 2, 'Mais de 30', async (game) => {
    await game.tap('Fora do retângulo')
    await game.digita(34)
    expect(game.fala()).toBe(
      'Tirar 3 + 3 soma os lados do pedaço. Ele tem 3 linhas de 3 quadradinhos.',
    )
    await game.digita(31)
  }))

test('R12 M1: prevê “8 blocos”; o 8º bloco fecha no 24; 3 volta sem dizer a sobra; 0; a estrela volta; o quadrado; a situação', () =>
  joga(12, 1, '8 blocos', async (game) => {
    for (const f of ['estrela', 'círculo', 'quadrado'])
      await game.tap(`Posição ${['estrela', 'círculo', 'quadrado'].indexOf(f) + 1}: ${f}`)
    for (let k = 0; k < 8; k++) await game.tap('Pular mais 1 bloco')
    expect(game.fala()).toBe(
      '8 blocos chegam ao 24. Complete o registro: quanto sobra depois deles?',
    )
    await game.digita(3)
    expect(game.fala()).toBe(
      'Com mais 3 seria outro bloco, até o 27, depois do 24. Conte só o que fica depois dos blocos inteiros.',
    )
    await game.digita(0)
    await game.tap('estrela')
    expect(game.fala()).toBe('A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.')
    await game.tap('quadrado')
  }))

test('R12 M2: prevê “Muda”; 15 blocos; parar; o quadrado volta; a estrela; a situação', () =>
  joga(12, 2, 'Muda', async (game) => {
    for (let k = 0; k < 15; k++) await game.tap('Pular mais 1 bloco')
    await game.tap('Parar aqui')
    expect(game.fala()).toBe('15 blocos chegam ao 45. Qual símbolo fica no 46?')
    await game.tap('quadrado')
    expect(game.fala()).toBe(
      'O quadrado fecha o bloco: seria sobra zero. Confira se sobra alguma posição depois dos blocos.',
    )
    await game.tap('estrela')
  }))
