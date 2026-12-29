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

const HORA_COMO_CEM = 'Isso conta a hora como 100 minutos. Uma hora tem 60.'
const BASE_CEM =
  'Esse número junta as horas e os minutos como se fossem um número só. Uma hora tem 60 minutos.'

/** Joga um momento do catálogo do curso: a previsão, o brinquedo e a situação nova. */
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

/**
 * O módulo 3 do Realizador (aulas 13 a 18) com o caso próprio (`rv3-casos.ts`, revisão de
 * 22/12/2026), jogado só com toques pelo catálogo do curso (`AULAS_REALIZADOR`): a previsão, o
 * brinquedo com um erro típico e a fala dele, o acerto e a situação nova inteira.
 */

test('R13 M1: prevê “Precisa mais”; 3 caixas, 2 em cada; 4 volta; 6; a 7ª; 9 volta; 7; a situação', () =>
  joga(13, 1, 'Precisa mais', async (game) => {
    for (let k = 0; k < 2; k++)
      for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3']) await game.tap(caixa)
    expect(game.fala()).toBe('Todas com 2: é o pior caso. Registre quantas peças há nas caixas.')
    await game.digita(4)
    expect(game.fala()).toBe('Faltou uma caixa: conte as peças das 3 caixas.')
    await game.digita(6)
    expect(game.fala()).toBe('Ainda nenhuma caixa com 3. Ponha mais uma.')
    await game.tap('Caixa 2')
    expect(game.fala()).toBe('Mais uma fez 3 numa caixa! Registre: quantas peças ao todo?')
    await game.digita(9)
    expect(game.fala()).toBe('Esse é 3 em todas. Basta uma caixa com 3.')
    await game.digita(7)
  }))

test('R13 M2: prevê “Sim, o dobro”; 6 caixas, 2 em cada; a 13ª; 12 e 7 voltam; 13; a situação', () =>
  joga(13, 2, 'Sim, o dobro', async (game) => {
    for (let k = 0; k < 2; k++) for (let c = 1; c <= 6; c++) await game.tap(`Caixa ${c}`)
    expect(game.fala()).toBe('Todas com 2: é o pior caso. E a próxima peça?')
    await game.tap('Caixa 5')
    expect(game.fala()).toBe('Com mais uma, uma caixa ficou com 3! Quantas peças garantem 3?')
    await game.digita(12)
    expect(game.fala()).toBe('Com essas ainda dá para ter 2 em cada caixa. Conte a peça a mais.')
    await game.digita(7)
    expect(game.fala()).toBe('Esse era com 3 caixas. Agora são 6: o pior caso cresceu.')
    await game.digita(13)
  }))

test('R14 M1: prevê “Menos de 2 h”; 40 até as 9h, a hora inteira, 10; 190 e 150 voltam; 110; a situação', () =>
  joga(14, 1, 'Menos de 2 h', async (game) => {
    for (let k = 0; k < 4; k++) await game.tap('Andar mais 10 minutos')
    await game.tap('Andar mais 1 hora')
    await game.tap('Andar mais 10 minutos')
    expect(game.fala()).toBe('Chegou às 10h10! Complete o registro: some os três trechos.')
    await game.digita(190)
    expect(game.fala()).toBe(HORA_COMO_CEM)
    await game.digita(150)
    expect(game.fala()).toBe(BASE_CEM)
    await game.digita(110)
  }))

test('R14 M2: prevê “Diminui 10 min”; sem os números dos trechos; 180 e 140 voltam; 100; a situação', () =>
  joga(14, 2, 'Diminui 10 min', async (game) => {
    for (let k = 0; k < 3; k++) await game.tap('Andar mais 10 minutos')
    await game.tap('Andar mais 1 hora')
    await game.tap('Andar mais 10 minutos')
    expect(game.fala()).toBe('Chegou às 10h10! Quantos minutos durou, ao todo?')
    await game.digita(180)
    expect(game.fala()).toBe(
      'Isso subtrai os horários como números comuns. Uma hora tem 60 minutos: some os trechos.',
    )
    await game.digita(140)
    expect(game.fala()).toBe(BASE_CEM)
    await game.digita(100)
  }))

test('R15 M1: prevê “Mais que um quarto”; 24 peças com as tesouras; 12; 8 volta; 4; 16 volta; 8; a situação', () =>
  joga(15, 1, 'Mais que um quarto', async (game) => {
    await game.tap('Cortar depois da peça 12')
    await game.tap('Parte de 12 peças', 1)
    await game.digita(24)
    expect(game.fala()).toBe('Essa é a barra toda. Conte só as peças de uma metade.')
    await game.digita(12)
    expect(game.fala()).toBe(
      'Isso! Restam 12: elas são o novo inteiro. Agora corte esse resto em 3.',
    )
    await game.tap('Cortar depois da peça 4')
    await game.tap('Cortar depois da peça 8')
    await game.tap('Parte de 4 peças')
    await game.digita(8)
    expect(game.fala()).toBe(
      'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
    )
    await game.digita(4)
    await game.digita(16)
    expect(game.fala()).toBe(
      'O terço é do que restou da metade, e a metade usada também saiu da barra.',
    )
    await game.digita(8)
  }))

test('R15 M2: prevê “Sim, 6 a mais”; 30 peças, ÷ 2 e ÷ 3; 15 e 8 voltam; 10; a situação', () =>
  joga(15, 2, 'Sim, 6 a mais', async (game) => {
    await game.tap('Cortar em 2 partes iguais')
    await game.tap('Parte de 15 peças', 1)
    await game.tap('Cortar em 3 partes iguais')
    await game.tap('Parte de 5 peças')
    await game.digita(15)
    expect(game.fala()).toBe('Essa é a metade. Falta usar um terço do resto.')
    await game.digita(8)
    expect(game.fala()).toBe('8 era com 24 peças. Agora a barra tem 30.')
    await game.digita(10)
  }))

test('R16 M1: prevê “Em outra posição”; 12 passos; 12 volta; 3; 4 volta; 0; a seta para cima; a situação', () =>
  joga(16, 1, 'Em outra posição', async (game) => {
    for (let k = 0; k < 4; k++) await game.tap('+1 quarto')
    await game.tap('+1 volta')
    await game.tap('+1 volta')
    expect(game.fala()).toBe('12 passos! Complete o registro: quantas voltas inteiras?')
    await game.digita(12)
    expect(game.fala()).toBe('12 são os passos. Cada 4 passos fazem uma volta.')
    await game.digita(3)
    await game.digita(4)
    expect(game.fala()).toBe('4 quartos fecham mais uma volta. Sobra algum passo?')
    await game.digita(0)
    await game.tap('Para baixo')
    expect(game.fala()).toBe('Para baixo seriam 2 quartos a mais. Sobraram 0.')
    await game.tap('Para cima')
  }))

test('R16 M2: prevê “No mesmo lugar”; 14 passos; 3 volta; 2; a situação', () =>
  joga(16, 2, 'No mesmo lugar', async (game) => {
    for (let k = 0; k < 3; k++) await game.tap('+1 volta')
    await game.tap('+1 quarto')
    await game.tap('+1 quarto')
    expect(game.fala()).toBe('14 passos! Quantos quartos desde o início? Use o teclado.')
    await game.digita(3)
    expect(game.fala()).toBe('3 são as voltas inteiras. A pergunta é o que sobra.')
    await game.digita(2)
  }))

test('R17 M1: prevê “Pode ficar igual”; 24 volta; 20; tira o canto; 15 e 14 voltam; 20; a situação', () =>
  joga(17, 1, 'Pode ficar igual', async (game) => {
    await game.digita(24)
    expect(game.fala()).toBe(
      '24 conta os quadradinhos de dentro: é a área. O contorno mede a borda.',
    )
    await game.digita(20)
    expect(game.fala()).toBe(
      'Isso, esse é o contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
    )
    await game.tap('O pedaço de 3 por 2')
    expect(game.state().play).toMatchObject({ tirou: true })
    await game.digita(15)
    expect(game.fala()).toBe(
      'Você tirou da borda os lados do canto, mas o recorte criou lados novos. Siga a borda nova.',
    )
    await game.digita(14)
    expect(game.fala()).toBe(
      'Esse número tira quadradinhos, que são área. Siga a borda nova, lado a lado.',
    )
    await game.digita(20)
  }))

test('R17 M2: prevê “É 26”; 6 por 7; tira o pedaço; 26 e 38 voltam; 39; a situação', () =>
  joga(17, 2, 'É 26', async (game) => {
    expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 26')
    await game.tap('O pedaço de 3 por 1')
    expect(game.state().play).toMatchObject({ tirou: true })
    expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 26')
    await game.digita(26)
    expect(game.fala()).toBe('Esse é o contorno. A área conta os quadradinhos.')
    await game.digita(38)
    expect(game.fala()).toBe('3 + 1 mede os lados do pedaço. O que sai são os quadradinhos dele.')
    await game.digita(39)
  }))

test('R18 M1: prevê “Passa de 15”; a tabela 3 × 6; 17 volta; 18; 12 volta; 17; a situação', () =>
  joga(18, 1, 'Passa de 15', async (game) => {
    expect(game.has('Par proibido: lua no triângulo')).toBe(true)
    for (const s of ['estrela', 'lua', 'coração'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    await game.digita(17)
    expect(game.fala()).toBe(
      'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
    )
    await game.digita(18)
    expect(game.fala()).toBe('Isso, a tabela toda. Agora tire só o par proibido.')
    await game.digita(12)
    expect(game.fala()).toBe('Só sai a casa do cadeado, não a linha inteira da lua.')
    await game.digita(17)
  }))

test('R18 M2: prevê “Mais que 17”; a tabela 5 × 3 com a gota no losango; 12 e 10 voltam; 14; a situação', () =>
  joga(18, 2, 'Mais que 17', async (game) => {
    expect(game.has('Par proibido: gota no losango')).toBe(true)
    for (const s of ['estrela', 'lua', 'coração', 'gota', 'raio'])
      await game.tap(`Símbolo ${s}: testar cada moldura`)
    await game.digita(12)
    expect(game.fala()).toBe('Só sai a casa do cadeado, não a linha inteira da gota.')
    await game.digita(10)
    expect(game.fala()).toBe('Só sai a casa do cadeado, não a coluna inteira do losango.')
    await game.digita(14)
  }))
