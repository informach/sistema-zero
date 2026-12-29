import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { W3_AULAS } from '@sistemazero/core/activity-games/explorador/w3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = W3_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e da fronteira). Como o palco: o que decide (`onDecide`, ou uma mudança que
 * `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a conferência
 * do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
  const confereSePendente = async () => {
    if (!pendente) return
    pendente = false
    await act(async () => {
      confere()
      render()
    })
  }
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
    await confereSePendente()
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
  /** Arrasta o botão com este nome por (dx, dy), com o dedo (eventos de ponteiro). */
  const arrasta = async (label: string, dx: number, dy: number) => {
    const alvo = buttons().find((element) => element.getAttribute('aria-label') === label)
    if (!alvo) throw new Error(`Botão ausente: ${label}`)
    const evento = (tipo: string, x: number, y: number) =>
      new PointerEvent(tipo, {
        pointerId: 3,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y,
        bubbles: true,
      })
    await act(async () => alvo.dispatchEvent(evento('pointerdown', 100, 100)))
    await act(async () => alvo.dispatchEvent(evento('pointermove', 100 + dx / 2, 100 + dy / 2)))
    await act(async () => alvo.dispatchEvent(evento('pointermove', 100 + dx, 100 + dy)))
    await act(async () => alvo.dispatchEvent(evento('pointerup', 100 + dx, 100 + dy)))
    // O arrasto suprime o clique que o navegador dispara junto com o fim dele, até o próximo
    // ciclo: espera esse ciclo, como um dedo de verdade antes do toque seguinte.
    await act(async () => new Promise((fim) => setTimeout(fim, 5)))
    await confereSePendente()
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
    arrasta,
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação e a comparação da previsão). Um caso
 * que não testa treme e o Zappy diz a fala dele; o caso que testa ganha o selo “testa!” e
 * aparecem a pergunta e as três condições; a condição errada fica marcada e o Zappy diz o porquê
 * dela; a certa passa com a festa.
 */
async function fronteira(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  casosErrados: readonly number[],
  condicaoErrada: number,
) {
  const { fronteira: f } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso: certo, certa } = solucao.fronteira
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(f.pedido ?? K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(f.afirmacao)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const caso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/testa!$/, '') === f.casos[indice])
  const condicao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${f.condicoes[indice]}`)
  expect(condicao(0)).toBeUndefined()
  // Os casos que não testam: tremem e o Zappy diz a fala de cada um.
  for (const indice of casosErrados) {
    expect(indice).not.toBe(certo)
    await game.press(caso(indice), `caso ${indice}`)
    expect(game.fala()).toBe(solucao.fronteira.falasCasos[indice])
    expect(caso(indice)?.classList).toContain('fg-wrong')
    expect(condicao(0)).toBeUndefined()
  }
  // O caso que testa: o selo, a pergunta e as três condições.
  await game.press(caso(certo), 'caso certo')
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[certo])
  expect(caso(certo)?.textContent).toContain('testa!')
  expect(painel()?.textContent).toContain(f.pergunta)
  for (const indice of [0, 1, 2]) expect(condicao(indice)).toBeDefined()
  // A condição errada: o cartão fica marcado e o Zappy diz o porquê.
  expect(condicaoErrada).not.toBe(certa)
  await game.press(condicao(condicaoErrada), `condição ${condicaoErrada}`)
  expect(game.fala()).toBe(solucao.fronteira.falas[condicaoErrada])
  expect(game.passou()).toBe(false)
  expect(condicao(condicaoErrada)?.classList).toContain('fg-wrong')
  expect(condicao(condicaoErrada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa, com a festa.
  await game.press(condicao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(certa)?.disabled).toBe(true)
}

/** Põe o separador `s` (1 ou 2) na posição `p` (1, 2, …) tocando um e depois a outra. */
async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}
/**
 * Arrasta o separador `s` (1 ou 2) da bandeja até a posição `p` (1, 2, …), no quadro: a bandeja
 * fica em (40, 358) e (120, 358); a posição k (0, 1, …) em (40 + 92k + 14, 224).
 */
async function arrastaDaBandeja(game: Jogo, s: 1 | 2, p: number) {
  const de = s === 1 ? 40 : 120
  await game.arrasta(`Separador ${s}, na bandeja`, 40 + 92 * (p - 1) + 14 - de, 224 - 358)
}
const caixas = (game: Jogo) =>
  /As caixas ficaram com ([^.]*)\./.exec(game.container.textContent ?? '')?.[1]
const bordas = (game: Jogo) => game.container.querySelectorAll('[data-borda="amarela"]').length

test('V33 M1: prevê “Menos de 20”; toque-toque e arrasto; mesma posição, troca e repetida recusadas; 3 filas; 56, 10, 15, 64 voltam; 28', async () => {
  const item = momento(33, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 20')
  expect(
    game.buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Posição')),
  ).toHaveLength(8)
  expect(game.container.textContent).toContain('6 peças iguais, 3 caixas')
  expect(game.container.textContent).toContain('Lista: monte 3 filas diferentes')
  await game.tap('Posição 1, vazia')
  expect(game.said.at(-1)).toBe('Toque primeiro num separador. Depois, numa posição da fila.')
  await game.tap('Separador 1, na bandeja')
  expect(game.said.at(-1)).toBe('Agora toque numa posição da fila.')
  await game.tap('Posição 2, vazia')
  expect(game.said.at(-1)).toBe('Isso. Agora o outro separador.')
  expect(game.state().play).toMatchObject({ seps: [1, null] })
  await poe(game, 2, 2)
  expect(game.said.at(-1)).toBe(
    'Cada posição recebe uma coisa só. Para uma caixa ficar vazia, ponha os separadores lado a lado.',
  )
  await poe(game, 2, 5)
  expect(game.said.at(-1)).toBe('Nova: 1, 2, 3. Cada fila é uma distribuição. Monte outra.')
  expect(caixas(game)).toBe('1, 2, 3')
  expect(game.el('Posição 1')?.getAttribute('aria-label')).toBe('Posição 1, peça')
  expect(game.state().play).toMatchObject({ seps: [null, null], lista: [[1, 4]] })
  expect(game.container.textContent).toContain('Lista: 1 de 3 filas')
  expect(game.fala()).toBeUndefined()
  // Trocar os separadores (iguais) dá a mesma fila: recusada (o 2º vai arrastado).
  await poe(game, 2, 2)
  await arrastaDaBandeja(game, 1, 5)
  expect(game.said.at(-1)).toBe(
    'Os separadores são iguais: trocar um pelo outro dá a mesma fila, 1, 2, 3.',
  )
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  expect(game.said.at(-1)).toBe('A fila 1, 2, 3 já está na lista. Mude um separador de lugar.')
  expect(game.state().play).toMatchObject({ lista: [[1, 4]] })
  // A fila 6, 0, 0 (duas caixas vazias), com um separador arrastado.
  await poe(game, 1, 7)
  await arrastaDaBandeja(game, 2, 8)
  expect(game.said.at(-1)).toBe('Nova: 6, 0, 0. Cada fila é uma distribuição. Monte outra.')
  expect(game.fala()).toBeUndefined()
  // A 3ª fila decide e abre o registro.
  await poe(game, 1, 1)
  await poe(game, 2, 8)
  expect(game.fala()).toBe(
    'Listar todas daria trabalho. Conte sem listar: 8 posições, escolha 2. 8 × 7 ÷ 2 = ?',
  )
  expect(game.container.textContent).toContain('Lista: 3 de 3 filas')
  expect(game.container.textContent).toContain('8 × 7 ÷ 2 =')
  expect(game.state().play).toMatchObject({
    lista: [
      [1, 4],
      [6, 7],
      [0, 7],
    ],
  })
  // Com o teclado aberto, a fila fica parada.
  const antes = game.said.length
  await game.tap('Separador 1')
  expect(game.said.length).toBe(antes)
  await game.digita(56)
  expect(game.fala()).toBe(
    '8 × 7 = 56 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
  )
  expect(game.el('Total')?.classList).toContain('fg-wrong')
  await game.digita(10)
  expect(game.fala()).toBe('10 seria sem caixa vazia. Aqui vale: a fila 6, 0, 0 também conta.')
  expect(caixas(game)).toBe('6, 0, 0')
  expect(game.el('Posição 7')?.getAttribute('aria-label')).toBe('Posição 7, separador')
  await game.digita(15)
  expect(game.fala()).toBe('15 era com 4 peças, em 6 posições. Agora são 8 posições.')
  await game.digita(64)
  expect(game.fala()).toBe('8 × 8 deixa os 2 separadores na mesma posição. Não pode.')
  for (const c of '271') await game.tecla(c)
  expect(game.said.at(-1)).toBe('Cabem só 2 algarismos aqui.')
  await game.tecla('Apagar')
  await game.tecla('Apagar')
  await game.digita(28)
  await fronteira(game, item, 'diferente', [0, 1], 0)
  await game.close()
})

test('V33 M2: prevê “Caem 7”; sem lista; a fila 2, 2, 1 abre o teclado; mexe; 42, 6, 28, 49, 3 voltam; 21', async () => {
  const item = momento(33, 2)
  const game = await mount(item)
  await preve(game, item, 'Caem 7')
  expect(
    game.buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Posição')),
  ).toHaveLength(7)
  expect(game.el('Lista de filas')).toBeNull()
  expect(game.container.textContent).toContain('5 peças iguais, 3 caixas')
  await poe(game, 1, 3)
  await arrastaDaBandeja(game, 2, 6)
  expect(game.fala()).toBe('Esta fila é a distribuição 2, 2, 1. Quantas filas diferentes existem?')
  expect(game.state().play).toMatchObject({ seps: [2, 5], montou: true })
  expect(caixas(game)).toBe('2, 2, 1')
  // Com o teclado aberto, ainda dá para mexer na fila.
  await game.tap('Separador 2')
  expect(game.said.at(-1)).toBe('Toque noutra posição, ou neste separador de novo para tirar.')
  await game.tap('Posição 4')
  expect(game.said.at(-1)).toBe('Esta fila é 2, 0, 3.')
  await game.digita(42)
  expect(game.fala()).toBe(
    '7 × 6 = 42 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
  )
  expect(game.el('Filas')?.classList).toContain('fg-wrong')
  await game.digita(6)
  expect(game.fala()).toBe('Caixa vazia vale: a fila 5, 0, 0 também conta. 6 é sem caixa vazia.')
  expect(caixas(game)).toBe('5, 0, 0')
  expect(game.el('Posição 6')?.getAttribute('aria-label')).toBe('Posição 6, separador')
  await game.digita(28)
  expect(game.fala()).toBe('28 era com 6 peças, em 8 posições. Agora são 7 posições.')
  await game.digita(49)
  expect(game.fala()).toBe('7 × 7 deixa os 2 separadores na mesma posição. Não pode.')
  await game.digita(3)
  expect(game.fala()).toBe('São 7 posições. Escolha 2 para os separadores: 7 × 6, e divida por 2.')
  await game.digita(21)
  await fronteira(game, item, 'certa', [0, 2], 1)
  await game.close()
})

test('V34 M1: prevê “Sim, é inteiro”; bordas; arrasta até 10; 7 por 7 trava; 18, 7, 36, 5 voltam; 6; 5 e 6 e 7 e 8 voltam; 6 e 7', async () => {
  const item = momento(34, 1)
  const game = await mount(item)
  await preve(game, item, 'Sim, é inteiro')
  expect(game.container.textContent).toContain('Alvo: 37 quadradinhos')
  await game.tap('+ borda')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('A borda nova pôs 5. São 9; faltam 28 para 37.')
  expect(game.container.textContent).toContain('faltam 28 para 37')
  expect(bordas(game)).toBe(2)
  // Tocar no canto também põe uma borda.
  await game.tap('Canto do quadrado')
  expect(game.said.at(-1)).toBe('A borda nova pôs 7. São 16; faltam 21 para 37.')
  // Arrastar o canto até 10 passa bem de 37.
  await game.arrasta(
    'Canto do quadrado, lado 4. Arraste para crescer, ou toque para pôr uma borda.',
    6 * 28,
    6 * 28,
  )
  expect(game.said.at(-1)).toBe('Passou: 100 é bem mais que 37. Tire uma borda.')
  expect(game.container.textContent).toContain('passou de 37')
  expect(game.state().play).toMatchObject({ lado: 10 })
  expect(game.fala()).toBeUndefined()
  await game.tap('− borda')
  await game.tap('− borda')
  expect(game.said.at(-1)).toBe('Passou: 64 é bem mais que 37. Tire uma borda.')
  // O 7 por 7 é o primeiro que passa: trava, com a última borda amarela.
  await game.tap('− borda')
  expect(game.fala()).toBe(
    '49 passou de 37. Sem a borda amarela sobra um quadrado de 36, que cabe. Qual é √36?',
  )
  expect(game.container.textContent).toContain('36 cabe · 49 passa')
  expect(game.container.textContent).toContain('√36 =')
  expect(bordas(game)).toBe(2)
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('O quadrado já passou de 37. Agora siga o plano.')
  expect(game.state().play).toMatchObject({ lado: 7 })
  await game.digita(18)
  expect(game.fala()).toBe('36 ÷ 2 = 18 é a metade, não a raiz. 18 × 18 = 324.')
  expect(game.el('Raiz de 36')?.classList).toContain('fg-wrong')
  await game.digita(7)
  expect(game.fala()).toBe(
    '7 × 7 = 49 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
  )
  expect(game.container.querySelector('[data-fila="cima"]')).not.toBeNull()
  await game.digita(36)
  expect(game.fala()).toBe('36 é a área, todos os quadradinhos. A raiz é o lado: uma fila só.')
  await game.digita(5)
  expect(game.fala()).toBe('Com lado 5 seriam 5 × 5 = 25, não 36. Conte a fila de cima.')
  for (const c of '144') await game.tecla(c)
  expect(game.said.at(-1)).toBe('Cabem só 2 algarismos aqui.')
  await game.tecla('Apagar')
  await game.tecla('Apagar')
  expect(game.el('Entre 6 e 7')).toBeNull()
  await game.digita(6)
  expect(game.fala()).toBe(
    'Isso: 6 × 6 = 36 cabe e 7 × 7 = 49 passa. Entre quais inteiros fica √37?',
  )
  expect(game.container.textContent).toContain('√37 fica entre:')
  await game.tap('Entre 5 e 6')
  expect(game.fala()).toBe('6 × 6 = 36 ainda é menos que 37: a raiz passa de 6.')
  expect(game.el('Entre 5 e 6')?.classList).toContain('fg-wrong')
  await game.tap('Entre 7 e 8')
  expect(game.fala()).toBe('7 × 7 = 49 já passa de 37: a raiz fica antes de 7.')
  expect(game.el('Entre 7 e 8')?.classList).toContain('fg-wrong')
  await game.tap('Entre 6 e 7')
  await fronteira(game, item, 'diferente', [0, 2], 0)
  await game.close()
})

test('V34 M2: prevê “Não chega”; sem o “faltam”; arrasta até 15; 10 por 10 trava; 10, 45, 81, 8, 12 voltam; 9', async () => {
  const item = momento(34, 2)
  const game = await mount(item)
  await preve(game, item, 'Não chega')
  expect(game.container.textContent).toContain('Alvo: 90 quadradinhos')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('4 quadradinhos. Ainda não passou de 90.')
  expect(game.container.textContent).not.toContain('faltam')
  await game.arrasta(
    'Canto do quadrado, lado 2. Arraste para crescer, ou toque para pôr uma borda.',
    13 * 28,
    13 * 28,
  )
  expect(game.said.at(-1)).toBe('Passou: 225 é bem mais que 90. Tire uma borda.')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('Não cabe mais nada aqui. Tire uma borda.')
  for (let k = 0; k < 4; k++) await game.tap('− borda')
  expect(game.said.at(-1)).toBe('Passou: 121 é bem mais que 90. Tire uma borda.')
  expect(game.fala()).toBeUndefined()
  await game.tap('− borda')
  expect(game.fala()).toBe('100 passou de 90. √90 fica entre quais inteiros? Digite o menor.')
  expect(game.container.textContent).toContain('100 passa de 90')
  expect(game.container.textContent).toContain('menor =')
  expect(bordas(game)).toBe(2)
  await game.digita(10)
  expect(game.fala()).toBe('10 × 10 = 100 já passa de 90: a raiz fica antes de 10. Esse é o maior.')
  expect(game.el('Menor')?.classList).toContain('fg-wrong')
  await game.digita(45)
  expect(game.fala()).toBe('90 ÷ 2 = 45 é a metade, não a raiz. 45 × 45 = 2.025.')
  await game.digita(81)
  expect(game.fala()).toBe('81 é a área do 9 por 9, não o lado. Conte a fila de cima sem a borda.')
  await game.digita(8)
  expect(game.fala()).toBe('8 × 8 = 64 cabe, mas 9 × 9 = 81 também cabe. Há um inteiro maior.')
  await game.digita(12)
  expect(game.fala()).toBe('12 × 12 = 144 passa bem de 90. Olhe o quadrado que passou primeiro.')
  await game.digita(9)
  expect(game.el('Entre')).toBeNull()
  await fronteira(game, item, 'certa', [1, 2], 0)
  await game.close()
})
