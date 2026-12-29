import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_VISIONARIO } from '@sistemazero/core/activity-games/aulas-visionario'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/**
 * O módulo 7 do Visionário (aulas 30 a 35, o caso próprio de `wv7-casos.ts`) jogado só com toques,
 * num DOM isolado: a previsão, o brinquedo com um erro típico de cada momento, a fronteira (os
 * casos que não testam, o que testa, uma condição errada e a certa) e a festa.
 */
function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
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

/** A fronteira depois do brinquedo certo: os dois casos que não testam e uma condição errada. */
async function testa(game: Jogo, item: AulaFaiscaMomento, previu: 'certa' | 'diferente') {
  const { caso, certa } = (item.solution as unknown as PassoSolucao).fronteira
  const errados = [0, 1, 2].filter((k) => k !== caso)
  const condicaoErrada = [0, 1, 2].find((k) => k !== certa) ?? 0
  await fronteira(game, item, previu, errados, condicaoErrada)
}

test('V30 M1: prevê “É menos”; o cartão no meio; 33, 25; 86 volta; 72; a fronteira', async () => {
  const item = momento(30, 1)
  const game = await mount(item)
  await preve(game, item, 'É menos')
  await game.tap('Cartão: 14 usam A e B')
  await game.tap('Região A e B')
  expect(game.fala()).toBe('Isso: os 14 ficam no meio. Quantos usam só A? 47 − 14.')
  await game.digita(47)
  expect(game.fala()).toBe('47 conta também os 14 do meio. Só A é sem eles.')
  await game.digita(33)
  await game.digita(25)
  await game.digita(86)
  expect(game.fala()).toBe('Os 14 do meio foram contados duas vezes.')
  await game.digita(72)
  await testa(game, item, 'certa')
  await game.close()
})

test('V30 M2: prevê “Passa”; 38 no meio; 157 volta; 119; a fronteira', async () => {
  const item = momento(30, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Região A e B')
  await game.digita(157)
  expect(game.fala()).toBe('Os 38 do meio foram contados duas vezes.')
  await game.digita(119)
  await testa(game, item, 'diferente')
  await game.close()
})

test('V31 M1: prevê “Mais que 21”; toque-toque tira; 21 volta; 24 e 15; a fronteira', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 21')
  await game.tap('2ª barra')
  await game.tap('1ª barra')
  expect(game.fala()).toBe('A parte igual saiu: sobrou 1 inteiro. Complete: 63 − 39 = ?')
  await game.digita(21)
  expect(game.fala()).toBe(
    'Dividir 63 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(24)
  await game.digita(15)
  await testa(game, item, 'certa')
  await game.close()
})

test('V31 M2: prevê “23 ou mais”; o botão tira; 27; 27 volta; 19; a fronteira', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, '23 ou mais')
  await game.tap('Tirar a 2ª da 1ª')
  await game.digita(27)
  await game.digita(27)
  expect(game.fala()).toBe('27 é o inteiro. O reduzido é o resto da 2ª barra.')
  await game.digita(19)
  await testa(game, item, 'diferente')
  await game.close()
})

test('V32 M1: prevê “Maior”; desfaz o + 14; 53 volta; 25, 75 e 39; a fronteira', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'Maior')
  await game.tap('Desfazer + 14')
  expect(game.fala()).toBe('Desfazer o + 14 é tirar 14. Quanto é 39 − 14?')
  await game.digita(53)
  expect(game.fala()).toBe('Desfazer o + 14 é tirar 14, não somar.')
  await game.digita(25)
  await game.tap('Desfazer ÷ 3')
  expect(game.fala()).toBe('Desfazer o ÷ 3 é multiplicar por 3. Quanto é 25 × 3?')
  await game.digita(75)
  await game.digita(39)
  await testa(game, item, 'certa')
  await game.close()
})

test('V32 M2: prevê “Não passa”; desfaz os dois; 23 volta; 29; a fronteira', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Desfazer × 4')
  await game.tap('Desfazer − 6')
  await game.digita(23)
  expect(game.fala()).toBe('23 é o meio do caminho: falta desfazer o − 6.')
  await game.digita(29)
  await testa(game, item, 'diferente')
  await game.close()
})

test('V33 M1: prevê “Menos de 81”; seis posições; três filas; 81 e 30 voltam; 15; a fronteira', async () => {
  const item = momento(33, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 81')
  expect(
    game.buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Posição')),
  ).toHaveLength(6)
  expect(game.container.textContent).toContain('4 peças iguais, 3 caixas')
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  expect(game.said.at(-1)).toBe('Nova: 1, 2, 1. Cada fila é uma distribuição. Monte outra.')
  expect(caixas(game)).toBe('1, 2, 1')
  await poe(game, 1, 5)
  await arrastaDaBandeja(game, 2, 6)
  expect(game.said.at(-1)).toBe('Nova: 4, 0, 0. Cada fila é uma distribuição. Monte outra.')
  await poe(game, 1, 1)
  await poe(game, 2, 6)
  expect(game.fala()).toBe(
    'Listar todas daria trabalho. Conte sem listar: 6 posições, escolha 2. 6 × 5 ÷ 2 = ?',
  )
  expect(game.container.textContent).toContain('6 × 5 ÷ 2 =')
  await game.digita(81)
  expect(game.fala()).toBe(
    '81 = 3 × 3 × 3 × 3 seria com peças diferentes, cada uma escolhendo a caixa. Aqui as peças são iguais.',
  )
  await game.digita(3)
  expect(game.fala()).toBe('3 seria sem caixa vazia. Aqui vale: a fila 4, 0, 0 também conta.')
  expect(caixas(game)).toBe('4, 0, 0')
  await game.digita(15)
  await testa(game, item, 'certa')
  await game.close()
})

test('V33 M2: prevê “Caem 1”; cinco posições; a fila 1, 1, 1; 27 e 1 voltam; 10; a fronteira', async () => {
  const item = momento(33, 2)
  const game = await mount(item)
  await preve(game, item, 'Caem 1')
  expect(
    game.buttons().filter((b) => b.getAttribute('aria-label')?.startsWith('Posição')),
  ).toHaveLength(5)
  await poe(game, 1, 2)
  await poe(game, 2, 4)
  expect(game.fala()).toBe('Esta fila é a distribuição 1, 1, 1. Quantas filas diferentes existem?')
  await game.digita(27)
  expect(game.fala()).toBe('27 = 3 × 3 × 3 seria com peças diferentes. Aqui as peças são iguais.')
  await game.digita(1)
  expect(game.fala()).toBe('Caixa vazia vale: a fila 3, 0, 0 também conta. 1 é sem caixa vazia.')
  expect(caixas(game)).toBe('3, 0, 0')
  await game.digita(10)
  await testa(game, item, 'diferente')
  await game.close()
})

test('V34 M1: prevê “Não passa”; arrasta até 11; 11 volta; 10; o intervalo sem antecipar; 9 e 10 volta; 10 e 11; a fronteira', async () => {
  const item = momento(34, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('Alvo: 120 quadradinhos')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('A borda nova pôs 3. São 4; faltam 116 para 120.')
  await game.arrasta(
    'Canto do quadrado, lado 2. Arraste para crescer, ou toque para pôr uma borda.',
    9 * 28,
    9 * 28,
  )
  expect(game.fala()).toBe(
    '121 passou de 120. Sem a borda amarela sobra um quadrado de 100, que cabe. Qual é √100?',
  )
  expect(game.container.textContent).toContain('100 cabe · 121 passa')
  expect(bordas(game)).toBe(2)
  await game.digita(11)
  expect(game.fala()).toBe(
    '11 × 11 = 121 é o quadrado que passou. Sem a borda amarela, conte a fila de cima.',
  )
  expect(game.container.querySelector('[data-fila="cima"]')).not.toBeNull()
  await game.digita(10)
  expect(game.fala()).toBe(
    'Isso. Agora compare 120 com o quadrado que cabe e com o que passou: entre quais inteiros fica √120?',
  )
  await game.tap('Entre 9 e 10')
  expect(game.fala()).toBe(
    'Confira: o quadrado que cabe ainda é menor que 120. A raiz pode ficar abaixo do lado dele?',
  )
  expect(game.el('Entre 9 e 10')?.classList).toContain('fg-wrong')
  await game.tap('Entre 10 e 11')
  await testa(game, item, 'certa')
  await game.close()
})

test('V34 M2: prevê “Não é”; arrasta até 15; 20 volta; 13 volta; 14; a fronteira', async () => {
  const item = momento(34, 2)
  const game = await mount(item)
  await preve(game, item, 'Não é')
  expect(game.container.textContent).toContain('Alvo: 200 quadradinhos')
  await game.arrasta(
    'Canto do quadrado, lado 1. Arraste para crescer, ou toque para pôr uma borda.',
    14 * 28,
    14 * 28,
  )
  expect(game.fala()).toBe('225 passou de 200. √200 fica entre quais inteiros? Digite o menor.')
  await game.digita(20)
  expect(game.fala()).toBe(
    '20 × 20 = 400, o dobro de 200. A raiz de 200 não é o dobro da raiz de 100.',
  )
  await game.digita(13)
  expect(game.fala()).toBe(
    '13 × 13 = 169 cabe em 200, mas um quadrado maior ainda cabe. Há um inteiro maior.',
  )
  await game.digita(14)
  expect(game.el('Entre')).toBeNull()
  await testa(game, item, 'certa')
  await game.close()
})

test('V35 M1: prevê “Bastam”; 8 caixas; 48 volta; sobra 2; a caixa 9; 8 volta; 9; a fronteira', async () => {
  const item = momento(35, 1)
  const game = await mount(item)
  await preve(game, item, 'Bastam')
  for (let k = 1; k <= 8; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe(
    'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
  )
  await game.digita(48)
  expect(game.fala()).toBe('48 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(2)
  await game.tap('Caixa 9')
  await game.digita(8)
  expect(game.fala()).toBe('As 2 peças que sobraram também precisam de caixa.')
  await game.digita(9)
  await testa(game, item, 'diferente')
  await game.close()
})

test('V35 M2: prevê “Fica”; 7 caixas; 7 volta; a caixa 8; 8; a fronteira', async () => {
  const item = momento(35, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe('Não dá mais uma caixa cheia. Quantas caixas para guardar todas as 29?')
  await game.digita(7)
  expect(game.fala()).toBe('Sobrou peça fora. Ela também precisa de caixa.')
  await game.tap('Caixa 8')
  await game.digita(8)
  await testa(game, item, 'certa')
  await game.close()
})
