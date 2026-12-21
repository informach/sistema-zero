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
import {
  reaBalancaFala,
  reaGirosFala,
  reaMedianaFala,
} from '@sistemazero/core/activity-games/explorador/y3'
import { Y3_AULAS } from '@sistemazero/core/activity-games/explorador/y3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = Y3_AULAS[aula]?.[m - 1]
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
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia e a comparação da previsão).
 * Um caminho que não usa a mesma matemática treme e o Zappy diz a fala dele; o certo ganha o selo
 * “mesma ideia” e aparecem a pergunta e as três razões; a razão errada fica marcada e o Zappy diz o
 * porquê dela; a certa passa com a festa.
 */
async function situacao(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  caminhosErrados: readonly number[],
  razaoErrada: number,
) {
  const { situacao: s } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { metodo: certo, certa } = solucao.situacao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(s.pedido ?? K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(s.contexto)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const caminho = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/mesma ideia$/, '') === s.metodos[indice])
  const razao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${s.razoes[indice]}`)
  expect(razao(0)).toBeUndefined()
  // Os caminhos que não usam a mesma matemática: tremem e o Zappy diz a fala de cada um.
  for (const indice of caminhosErrados) {
    expect(indice).not.toBe(certo)
    await game.press(caminho(indice), `caminho ${indice}`)
    expect(game.fala()).toBe(solucao.situacao.falasMetodos[indice])
    expect(caminho(indice)?.classList).toContain('fg-wrong')
    expect(razao(0)).toBeUndefined()
  }
  // O caminho certo: o selo, a pergunta e as três razões.
  await game.press(caminho(certo), 'caminho certo')
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[certo])
  expect(game.fala()?.startsWith('É a mesma matemática da aula')).toBe(true)
  expect(caminho(certo)?.textContent).toContain('mesma ideia')
  expect(painel()?.textContent).toContain(s.pergunta)
  for (const indice of [0, 1, 2]) expect(razao(indice)).toBeDefined()
  // A razão errada: o cartão fica marcado e o Zappy diz o porquê.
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

const texto = (game: Jogo) => game.container.textContent ?? ''
const rotulo = (game: Jogo, nome: string) =>
  game.container.querySelector(`[data-rotulo="${nome}"]`)?.textContent
const escalaAcesa = (game: Jogo) =>
  (game.container.querySelector<HTMLElement>('[data-escala="8"]')?.style.animation ?? '').includes(
    'n1-pula',
  )
const DIREITA = 'Peso de 1 kg, prato da direita. Toque para tirar.'
const ESQUERDA = 'Peso de 1 kg, prato da esquerda. Toque para tirar.'
const status = (game: Jogo) => game.container.querySelector('[data-status="balanca"]')?.textContent
const giro = (game: Jogo) => game.container.querySelector('[data-giro]')?.getAttribute('data-giro')

test('R08 M1: prevê “É a B”; ler A (8, 5 voltam); a fila (A e C recusadas); 5, 15, 2, 9, 6 voltam; 4', async () => {
  const item = momento(8, 1)
  const game = await mount(item)
  await preve(game, item, 'É a B')
  expect(rotulo(game, 'A')).toBe('?')
  expect(rotulo(game, 'B')).toBe('2')
  expect(rotulo(game, 'C')).toBe('4')
  expect(texto(game)).toContain('barra A =')
  // Ordenar antes de ler: recusado com o plano.
  await game.tap('Barra B')
  expect(game.said.at(-1)).toBe(reaMedianaFala.lerPrimeiro(item.config as never))
  expect(game.el('Barra A')?.classList).toContain('fg-wrong')
  expect(game.state().play).toMatchObject({ ordem: [] })
  await game.digita(8)
  expect(game.fala()).toBe(
    'A barra passa da linha do 8 e não chega à do 10: para no meio. Cada linha vale 2.',
  )
  expect(game.el('Leitura da barra A')?.classList).toContain('fg-wrong')
  expect(escalaAcesa(game)).toBe(true)
  await game.digita(5)
  expect(game.fala()).toBe('5 é contar linhas. Cada linha vale 2: leia os números da escala.')
  await game.digita(7)
  expect(game.fala()).toBe('Leia na escala, à esquerda: onde fica o topo da barra A?')
  await game.tecla('3')
  await game.tecla('Apagar')
  await game.digita(9)
  expect(game.fala()).toBe(
    'A = 9 cm. Agora ponha em ordem: toque nas barras da menor para a maior.',
  )
  expect(rotulo(game, 'A')).toBe('9')
  expect(escalaAcesa(game)).toBe(false)
  expect(game.el('Teclado de números')).toBeNull()
  // A fila: a A e a C primeiro tremem, com o porquê.
  await game.tap('Barra A')
  expect(game.said.at(-1)).toBe('A barra A é a mais alta: ela fica no fim da fila.')
  expect(game.el('Barra A')?.classList).toContain('fg-wrong')
  await game.tap('Barra C')
  expect(game.said.at(-1)).toBe(
    'Ainda há uma barra mais baixa que a C. A fila vai da menor para a maior.',
  )
  await game.tap('Barra B')
  expect(game.said.at(-1)).toBe('Isso: a B é a menor. E a próxima?')
  expect(game.el('Começo da fila')?.getAttribute('aria-label')).toBe('Começo da fila: barra B')
  expect(game.el('Começo da fila')?.textContent).toContain('2 cm')
  await game.tap('Barra B')
  expect(game.said.at(-1)).toBe('A barra B já está na fila.')
  await game.tap('Barra A')
  expect(game.said.at(-1)).toBe('A barra A é a mais alta: ela fica no fim da fila.')
  await game.tap('Barra C')
  expect(game.said.at(-1)).toBe('Isso. Falta a mais alta.')
  expect(game.fala()).toBe(
    'A = 9 cm. Agora ponha em ordem: toque nas barras da menor para a maior.',
  )
  await game.tap('Barra A')
  expect(game.fala()).toBe('Em ordem: 2, 4 e 9. Qual é a mediana? Complete o registro.')
  expect(game.state().play).toMatchObject({ ordem: [1, 2, 0] })
  expect(game.el('Centro da fila')?.getAttribute('aria-label')).toBe('Centro da fila: barra C')
  expect(texto(game)).toContain('mediana =')
  await game.tap('Barra B')
  expect(game.said.at(-1)).toBe('A fila está em ordem. Agora a mediana: complete o registro.')
  const centro: [number, string][] = [
    [5, '5 é a média: 15 ÷ 3. A mediana é a medida do centro da fila.'],
    [15, '15 é a soma das medidas. A mediana é uma delas: a do centro.'],
    [2, '2 é a menor, a 1ª da fila. A mediana fica no centro.'],
    [9, '9 é a maior, a última da fila. A mediana fica no centro.'],
  ]
  for (const [v, fala] of centro) {
    await game.digita(v)
    expect(game.fala()).toBe(fala)
    expect(escalaAcesa(game)).toBe(false)
  }
  await game.digita(6)
  expect(game.fala()).toBe('Olhe a barra do centro da fila e leia o valor dela na escala.')
  expect(escalaAcesa(game)).toBe(true)
  expect(game.el('A mediana')?.classList).toContain('fg-wrong')
  await game.digita(4)
  await situacao(game, item, 'diferente', [0, 2], 0)
  await game.close()
})

test('R08 M2: prevê “Aumenta 2”; sem rótulos; B e A recusadas; 7, 21, 3, 11 voltam; 6', async () => {
  const item = momento(8, 2)
  const game = await mount(item)
  await preve(game, item, 'Aumenta 2')
  expect(rotulo(game, 'A')).toBe('')
  expect(rotulo(game, 'B')).toBe('')
  expect(texto(game)).not.toContain('Registro')
  expect(game.el('Teclado de números')).toBeNull()
  await game.tap('Barra B')
  expect(game.said.at(-1)).toBe('A barra B é a mais alta: ela fica no fim da fila.')
  await game.tap('Barra A')
  expect(game.said.at(-1)).toBe(
    'Ainda há uma barra mais baixa que a A. A fila vai da menor para a maior.',
  )
  await game.tap('Barra C')
  await game.tap('Barra A')
  await game.tap('Barra B')
  expect(game.fala()).toBe('Em ordem. Qual é a mediana? Leia o valor na escala.')
  expect(game.el('Centro da fila')?.textContent).not.toContain('cm')
  await game.digita(7)
  expect(game.fala()).toBe('7 é a média: 21 ÷ 3. A mediana é a medida do centro da fila.')
  await game.digita(21)
  expect(game.fala()).toBe('21 é a soma das medidas. A mediana é uma delas: a do centro.')
  await game.digita(3)
  expect(game.fala()).toBe('3 é contar linhas. Cada linha vale 2: leia o número da escala.')
  expect(escalaAcesa(game)).toBe(true)
  await game.digita(11)
  expect(game.fala()).toBe('11 é a maior, a última da fila. A mediana fica no centro.')
  await game.digita(6)
  await situacao(game, item, 'certa', [0, 1], 2)
  await game.close()
})

test('R09 M1: prevê “Continua igual”; a caixa fica; tirar de um lado inclina; arrastar; 14, 9, 10, 3 voltam; 10 e 5', async () => {
  const item = momento(9, 1)
  const game = await mount(item)
  await preve(game, item, 'Continua igual')
  expect(status(game)).toBe('igual')
  expect(game.el('Teclado de números')).toBeNull()
  await game.tap('Caixa, prato da esquerda')
  expect(game.said.at(-1)).toBe('A caixa fica: é o peso dela que queremos descobrir.')
  expect(game.el('Caixa, prato da esquerda')?.classList).toContain('fg-wrong')
  await game.tap(ESQUERDA)
  expect(game.said.at(-1)).toBe(
    'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
  )
  expect(status(game)).toBe('inclinada')
  expect(game.el('Fora do prato da esquerda')?.getAttribute('aria-label')).toContain('1 kg')
  await game.tap(ESQUERDA)
  expect(game.said.at(-1)).toBe(reaBalancaFala.leve)
  expect(game.state().play).toMatchObject({ fora: [2] })
  // Soltar o peso dentro do prato não tira; arrastar para fora tira.
  await game.arrasta(DIREITA, 20, 10)
  expect(game.state().play).toMatchObject({ fora: [2] })
  await game.arrasta(DIREITA, 40, 300)
  expect(game.said.at(-1)).toBe('Igual de novo! Continue: tire o mesmo dos dois lados.')
  expect(status(game)).toBe('igual')
  await game.tap(DIREITA)
  expect(game.said.at(-1)).toBe('Inclinou. Agora tire do outro lado.')
  await game.tap(ESQUERDA)
  expect(game.fala()).toBe(
    'Igual! Só as caixas contra 10 kg. Complete o registro: 12 − 2 é quanto?',
  )
  expect(game.el('Teclado de números')).not.toBeNull()
  expect(game.el(DIREITA)).toBeNull()
  await game.tap('Peso de 1 kg, prato da direita')
  expect(game.said.at(-1)).toBe('Agora complete o registro.')
  await game.digita(14)
  expect(game.fala()).toBe('Tiramos 2 kg: o total diminui, não aumenta.')
  expect(game.el('O que sobra')?.classList).toContain('fg-wrong')
  await game.digita(9)
  expect(game.fala()).toBe('Conte os pesos que ficaram no prato da direita.')
  await game.digita(10)
  expect(game.fala()).toBe('Isso: as duas caixas pesam 10 kg. Agora reparta: 10 ÷ 2.')
  expect(game.el('O peso das caixas')?.textContent).toContain('10')
  await game.digita(10)
  expect(game.fala()).toBe('10 kg é o peso das duas caixas juntas.')
  await game.digita(3)
  expect(game.fala()).toBe('Reparta os 10 kg em 2 montes iguais.')
  await game.digita(5)
  const montes = [...game.container.querySelectorAll('[data-monte]')].map((m) => m.textContent)
  expect(montes).toEqual(['5', '5'])
  await situacao(game, item, 'diferente', [0, 2], 1)
  await game.close()
})

test('R09 M2: prevê “Menos que 5 kg”; o teclado já aberto; 6 volta; tirar dos dois lados; 8, 3 voltam; 4', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que 5 kg')
  expect(texto(game)).toContain('2 caixas + 4 = 12')
  expect(game.el('Teclado de números')).not.toBeNull()
  await game.digita(6)
  expect(game.fala()).toBe(
    '6 só tira 2 kg da conta. São 4 kg junto às caixas: tire os 4 dos dois lados.',
  )
  await game.tap(DIREITA)
  expect(game.said.at(-1)).toBe(
    'A balança inclinou: tirar de um lado só desfaz a igualdade. Tire o mesmo do outro lado.',
  )
  expect(game.state().play).toMatchObject({ registro: [] })
  await game.tap(ESQUERDA)
  for (let k = 0; k < 3; k++) {
    await game.tap(ESQUERDA)
    await game.tap(DIREITA)
  }
  expect(game.fala()).toBe('Igual! 2 caixas contra 8 kg. Quanto pesa cada caixa?')
  await game.digita(8)
  expect(game.fala()).toBe('8 kg é o peso das duas caixas juntas.')
  await game.digita(3)
  expect(game.fala()).toBe('Confira: tire o mesmo dos dois lados e reparta.')
  await game.digita(4)
  await situacao(game, item, 'certa', [1, 0], 2)
  await game.close()
})

test('R09 M2: 4 de cabeça, antes de tirar: a balança confere e abre a situação', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que 5 kg')
  await game.digita(4)
  expect(status(game)).toBe('igual')
  const montes = [...game.container.querySelectorAll('[data-monte]')].map((m) => m.textContent)
  expect(montes).toEqual(['4', '4'])
  expect(game.el('Fora do prato da esquerda')?.getAttribute('aria-label')).toContain('4 kg')
  await situacao(game, item, 'diferente', [], 1)
  await game.close()
})

test('R16 M1: prevê “Em outra posição”; +1 quarto, +1 volta (recusada além de 12); 12, 4, 5 e 12, 4 voltam; as setas', async () => {
  const item = momento(16, 1)
  const game = await mount(item)
  await preve(game, item, 'Em outra posição')
  expect(game.el('+1 volta')).toBeNull()
  expect(game.container.querySelectorAll('[data-grupo]').length).toBe(3)
  expect(texto(game)).toContain('12 passos =')
  await game.tap('+1 quarto')
  expect(game.said.at(-1)).toBe('1 passo.')
  expect(giro(game)).toBe('90')
  await game.tap('+1 quarto')
  await game.tap('+1 quarto')
  await game.tap('+1 quarto')
  expect(game.said.at(-1)).toBe('Quatro quartos: voltou ao começo. Agora pode usar +1 volta.')
  expect(game.el('+1 volta')).not.toBeNull()
  await game.tap('+1 quarto')
  await game.tap('+1 volta')
  expect(game.said.at(-1)).toBe('9 passos.')
  await game.tap('+1 volta')
  expect(game.said.at(-1)).toBe(reaGirosFala.passaria(item.config as never))
  expect(game.el('+1 volta')?.classList).toContain('fg-wrong')
  await game.tap('Roda')
  expect(game.said.at(-1)).toBe('10 passos.')
  await game.tap('+1 quarto')
  expect(game.fala()).toBeUndefined()
  await game.tap('+1 quarto')
  expect(game.fala()).toBe('12 passos! Complete o registro: quantas voltas inteiras?')
  expect(giro(game)).toBe('1080')
  await game.tap('+1 quarto')
  expect(game.said.at(-1)).toBe('Primeiro complete o número com o teclado.')
  await game.digita(12)
  expect(game.fala()).toBe('12 são os passos. Cada 4 passos fazem uma volta.')
  expect(game.el('As voltas')?.classList).toContain('fg-wrong')
  await game.digita(4)
  expect(game.fala()).toBe('4 são os quartos de uma volta. Conte as voltas.')
  await game.digita(5)
  expect(game.fala()).toBe('Conte os grupos de 4 passos: cada grupo é uma volta.')
  await game.digita(3)
  expect(game.fala()).toBe('Isso, 3 voltas. E quantos quartos sobram depois delas?')
  await game.digita(12)
  expect(game.fala()).toBe('Cada 4 quartos é uma volta e a roda volta ao início.')
  await game.digita(4)
  expect(game.fala()).toBe('4 quartos fecham mais uma volta. Sobra algum passo?')
  expect(game.el('Para cima')).toBeNull()
  await game.digita(0)
  expect(game.fala()).toBe('Sobram 0 quartos. Para onde a seta aponta?')
  expect(game.el('Teclado de números')).toBeNull()
  expect(texto(game)).toContain('Para onde a seta aponta?')
  await game.tap('+1 quarto')
  expect(game.said.at(-1)).toBe('Já deu 12 passos. Agora responda.')
  await game.tap('Para a direita')
  expect(game.fala()).toBe('Para a direita seria 1 quarto a mais. Sobraram 0.')
  expect(game.el('Para a direita')?.classList).toContain('fg-wrong')
  await game.tap('Para baixo')
  expect(game.fala()).toBe('Para baixo seriam 2 quartos a mais. Sobraram 0.')
  await game.tap('Para cima')
  await situacao(game, item, 'diferente', [0, 2], 1)
  await game.close()
})

test('R16 M2: prevê “Para baixo”; +1 volta desde o começo, sem fichas-guia nem registro de voltas; 14, 3, 4, 6 voltam; 2', async () => {
  const item = momento(16, 2)
  const game = await mount(item)
  await preve(game, item, 'Para baixo')
  expect(game.el('+1 volta')).not.toBeNull()
  expect(game.container.querySelectorAll('[data-grupo]').length).toBe(0)
  expect(texto(game)).not.toContain('voltas +')
  expect(texto(game)).toContain('quartos desde o início =')
  await game.tap('+1 volta')
  expect(game.said.at(-1)).toBe('4 passos: a seta voltou para cima.')
  await game.tap('+1 volta')
  await game.tap('+1 volta')
  expect(game.said.at(-1)).toBe('12 passos: a seta voltou para cima.')
  await game.tap('+1 volta')
  expect(game.said.at(-1)).toBe('Mais uma volta passaria de 14 passos. Use +1 quarto.')
  await game.tap('+1 quarto')
  await game.tap('+1 quarto')
  expect(game.fala()).toBe('14 passos! Quantos quartos desde o início? Use o teclado.')
  expect(game.container.querySelectorAll('[data-grupo]').length).toBe(4)
  const quartos: [number, string][] = [
    [14, 'Cada 4 quartos é uma volta e a roda volta ao início.'],
    [3, '3 são as voltas inteiras. A pergunta é o que sobra.'],
    [4, '4 quartos já fecham uma volta. Conte o que sobra.'],
    [6, 'Tire as voltas de 4. Conte os passos que ficam fora delas.'],
  ]
  for (const [v, fala] of quartos) {
    await game.digita(v)
    expect(game.fala()).toBe(fala)
  }
  await game.digita(2)
  await situacao(game, item, 'certa', [0, 1], 0)
  await game.close()
})
