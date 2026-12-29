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
  reaBarrasFala,
  reaFiosFala,
  reaVistasFala,
} from '@sistemazero/core/activity-games/explorador/y1'
import { Y1_AULAS } from '@sistemazero/core/activity-games/explorador/y1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = Y1_AULAS[aula]?.[m - 1]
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
 * botões da previsão e da situação). Como o palco: o que decide (`onDecide`, ou uma mudança que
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
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const todos = (label: string) => [
    ...container.querySelectorAll<HTMLElement>(`[aria-label="${label}"]`),
  ]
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
    todos,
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
 * Depois do brinquedo certo: a situação nova abre (o contexto e a comparação da previsão). Um
 * caminho que não usa a mesma matemática treme e o Zappy diz a fala dele; o certo ganha o selo
 * “mesma ideia” e aparecem a pergunta e as três razões; a razão errada fica marcada e o Zappy diz
 * o porquê dela; a certa passa com a festa.
 */
async function situacao(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  metodosErrados: readonly number[],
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
  const metodo = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/mesma ideia$/, '') === s.metodos[indice])
  const razao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${s.razoes[indice]}`)
  expect(razao(0)).toBeUndefined()
  // Os caminhos que não usam a mesma matemática: tremem e o Zappy diz a fala de cada um.
  for (const indice of metodosErrados) {
    expect(indice).not.toBe(certo)
    await game.press(metodo(indice), `caminho ${indice}`)
    expect(game.fala()).toBe(solucao.situacao.falasMetodos[indice])
    expect(metodo(indice)?.classList).toContain('fg-wrong')
    expect(razao(0)).toBeUndefined()
  }
  // O caminho certo: o selo, a pergunta e as três razões.
  await game.press(metodo(certo), 'caminho certo')
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[certo])
  expect(metodo(certo)?.textContent).toContain('mesma ideia')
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

const teclado = (game: Jogo) => game.el('Teclado de números')
const registro = (game: Jogo) =>
  game.container.querySelector('[aria-label="Registro"]')?.textContent
const anima = (game: Jogo, label: string) => game.el(label)?.style.animation ?? ''
const errado = (game: Jogo, label: string) => game.el(label)?.classList.contains('fg-wrong')
const conta = (game: Jogo, seletor: string) => game.container.querySelectorAll(seletor).length

test('R03 M1: prevê “9”; vistas de cima, em 3D e de frente; conta as colunas; 3, 4, 12, 24, 8 voltam; 9; a situação', async () => {
  const item = momento(3, 1)
  const config = item.config as never
  const game = await mount(item)
  await preve(game, item, '9')
  expect(game.el('As colunas em 3D')).not.toBeNull()
  expect(anima(game, 'Ver de frente')).toContain('y1-brilha')
  expect(registro(game)).toBe('? + ? + ? =')
  expect(teclado(game)).toBeNull()
  // De cima: 3 topos; tocar num topo explica que a altura não aparece.
  await game.tap('Ver de cima')
  expect(game.said.at(-1)).toBe('De cima: 3 quadrados, um por coluna. A altura não aparece.')
  expect(game.todos('Topo da coluna 1')).toHaveLength(1)
  await game.tap('Topo da coluna 2')
  expect(game.said.at(-1)).toBe(reaVistasFala.topo)
  expect(anima(game, 'Topo da coluna 2')).toContain('y1-brilha')
  expect(game.el('Coluna 1.')).toBeNull()
  // Em 3D: só algumas faces.
  await game.tap('Ver em 3D')
  expect(game.said.at(-1)).toBe(
    'Em 3D, cada cubinho mostra só algumas faces. Qual vista mostra a altura?',
  )
  // De frente: o plano avança e as colunas contam.
  await game.tap('Ver de frente')
  expect(game.said.at(-1)).toBe('De frente aparece a altura. Toque em cada coluna para contar.')
  expect(anima(game, 'Ver de frente')).toBe('')
  expect(game.container.textContent).toContain('colunas contadas: 0 de 3')
  await game.tap('Coluna 2. Toque para contar.')
  expect(game.said.at(-1)).toBe('Esta coluna tem 3 cubinhos. E as outras?')
  expect(registro(game)).toBe('? + 3 + ? =')
  expect(game.container.querySelector('[data-selo="1"]')?.textContent).toBe('3')
  await game.tap('Coluna 2. Toque para contar.')
  expect(game.state().play).toMatchObject({ contadas: [1] })
  await game.tap('Coluna 1. Toque para contar.')
  expect(teclado(game)).toBeNull()
  await game.tap('Coluna 3. Toque para contar.')
  expect(game.said.at(-1)).toBe(
    'As 3 colunas contadas. Complete o registro: quantos cubinhos ao todo?',
  )
  expect(registro(game)).toBe('2 + 3 + 4 =')
  expect(teclado(game)).not.toBeNull()
  expect(game.fala()).toBeUndefined()
  // 3: a vista de cima e os topos piscam.
  await game.digita(3)
  expect(game.fala()).toBe(
    '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
  )
  expect(anima(game, 'Topo da coluna 1')).toContain('y1-brilha')
  expect(errado(game, 'Total de cubinhos')).toBe(true)
  // 4: a coluna mais alta fica vermelha.
  await game.digita(4)
  expect(game.fala()).toBe('4 é só a coluna mais alta. As outras também têm cubinhos.')
  expect(errado(game, 'Coluna 3.')).toBe(true)
  expect(errado(game, 'Coluna 1.')).toBe(false)
  // 12: os tracejados que não existem.
  await game.digita(12)
  expect(game.fala()).toBe(
    'Nem toda coluna tem 4: os tracejados não existem. Conte cada coluna como ela é.',
  )
  expect(conta(game, '[data-fantasma]')).toBe(3)
  await game.digita(24)
  expect(game.fala()).toBe(
    'Multiplicar as alturas não conta cubinhos: cada cubinho está numa coluna só.',
  )
  expect(conta(game, '[data-fantasma]')).toBe(0)
  await game.digita(8)
  expect(game.fala()).toBe('Confira o registro: a soma das três alturas.')
  await game.tecla('1')
  await game.tecla('2')
  await game.tecla('3')
  expect(game.said.at(-1)).toBe('Cabem só 2 algarismos aqui.')
  await game.tecla('Apagar')
  await game.tecla('Apagar')
  await game.digita(9)
  expect(game.state().play).toMatchObject({ registro: [9] })
  expect(teclado(game)).toBeNull()
  await situacao(game, item, 'diferente', [0, 2], 0)
  expect(reaVistasFala.comeco(config)).toBe(item.prompt)
  await game.close()
})

test('R03 M2: prevê “6”; o teclado já pede o total; 6, 18, 3 voltam; de frente conta; 14; 15; a situação', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, '6')
  expect(registro(game)).toBe('total =')
  expect(teclado(game)).not.toBeNull()
  expect(anima(game, 'Ver de frente')).toBe('')
  await game.digita(6)
  expect(game.fala()).toBe('6 é só a coluna mais alta. As outras também têm cubinhos.')
  expect(errado(game, 'Coluna 3.')).toBe(true)
  await game.digita(18)
  expect(game.fala()).toBe(
    'Nem toda coluna tem 6: os tracejados não existem. Conte cada coluna como ela é.',
  )
  expect(conta(game, '[data-fantasma]')).toBe(3)
  await game.digita(3)
  expect(game.fala()).toBe(
    '3 é o que se vê de cima: só os topos. Embaixo de cada topo há uma coluna.',
  )
  expect(game.el('Topo da coluna 3')).not.toBeNull()
  // De frente: a lacuna limpa e o teclado continua aberto; contar uma coluna também.
  await game.tap('Ver de frente')
  expect(game.said.at(-1)).toBe('De frente aparece a altura de cada coluna.')
  expect(game.state().play).toMatchObject({ viuFrente: true, registro: [null] })
  expect(teclado(game)).not.toBeNull()
  await game.tap('Coluna 1. Toque para contar.')
  expect(game.said.at(-1)).toBe('Esta coluna tem 4 cubinhos.')
  expect(teclado(game)).not.toBeNull()
  await game.digita(14)
  expect(game.fala()).toBe('Olhe de frente e some a altura de cada coluna.')
  await game.digita(15)
  expect(game.state().play).toMatchObject({ registro: [15] })
  await situacao(game, item, 'certa', [1, 2], 2)
  await game.close()
})

test('R04 M1: prevê “Mais que 6”; monta com toque-toque (bloco de 4 e 3ª peça recusados); tira as 2; 14, 9; 10; 8, 6; 5; a situação', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 6')
  expect(teclado(game)).toBeNull()
  expect(conta(game, '[data-quadradinho]')).toBe(12)
  const faixa = 'O desenho: toque aqui para pôr o bloco escolhido'
  const peca = 'Peça de valor desconhecido'
  const noDesenho = `${peca}, no desenho`
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe(reaBarrasFala.semBloco)
  // Toque-toque: o bloco, depois a faixa.
  await game.tap(peca)
  expect(game.said.at(-1)).toBe(reaBarrasFala.escolheu)
  expect(game.todos(peca)[0]?.getAttribute('aria-pressed')).toBe('true')
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe('Uma peça no desenho. Falta o resto da relação.')
  expect(game.todos(noDesenho)).toHaveLength(1)
  // O bloco de 4 é recusado, com o porquê.
  await game.tap('Bloco de 4 unidades')
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe(
    'A pergunta diz 2 unidades a mais, não 4. O desenho guarda os números da pergunta.',
  )
  expect(errado(game, 'Bloco de 4 unidades')).toBe(true)
  await game.tap(peca)
  await game.tap(faixa)
  expect(game.todos(noDesenho)).toHaveLength(2)
  // A 3ª peça é recusada.
  await game.tap(peca)
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe(
    'A pergunta fala de duas peças iguais. Uma terceira muda a relação.',
  )
  expect(game.todos(noDesenho)).toHaveLength(2)
  // Tocar num bloco do desenho o devolve.
  await game.tap(noDesenho, 1)
  expect(game.said.at(-1)).toBe('O bloco voltou para baixo.')
  expect(game.todos(noDesenho)).toHaveLength(1)
  await game.tap(peca)
  await game.tap(faixa)
  await game.tap('Bloco de 2 unidades')
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe(
    'O desenho fecha com o total 12. Agora desfaça de trás para frente: toque no bloco que sai primeiro.',
  )
  expect(game.todos(noDesenho).map((b) => b.style.width)).toEqual(['250px', '250px'])
  expect(game.el('Bloco de 2 unidades, no desenho')?.style.width).toBe('100px')
  expect(game.fala()).toBeUndefined()
  // De trás para frente: a peça não sai antes das unidades.
  await game.tap(noDesenho)
  expect(game.said.at(-1)).toBe(reaBarrasFala.pecaAntes)
  expect(game.todos(noDesenho).some((b) => b.classList.contains('fg-wrong'))).toBe(true)
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe('Toque no bloco que sai primeiro.')
  await game.tap('Bloco de 2 unidades, no desenho')
  expect(game.said.at(-1)).toBe(
    'Saíram 2 do desenho e do total. Registro: quanto sobra para as 2 peças?',
  )
  expect(game.el('Bloco de 2 unidades, no desenho')).toBeNull()
  expect(conta(game, '[data-quadradinho="riscado"]')).toBe(2)
  expect(teclado(game)).not.toBeNull()
  // 14 e 9 voltam; o total pisca.
  await game.digita(14)
  expect(game.fala()).toBe('Tiramos 2: o total diminui, não aumenta.')
  const inteiro = () =>
    game.container.querySelector<HTMLElement>('[data-quadradinho="inteiro"]')?.style.animation
  expect(inteiro()).toContain('y1-pulsa')
  await game.digita(9)
  expect(game.fala()).toBe('Conte os quadradinhos do total que ficaram sem risco.')
  await game.digita(10)
  expect(game.fala()).toBe('Isso: as 2 peças juntas valem 10. Agora reparta em 2 partes iguais.')
  expect(inteiro()).toBe('')
  await game.digita(8)
  expect(game.fala()).toBe('Repartir em 2 não é tirar 2: são 2 partes iguais.')
  expect(errado(game, 'Cada peça')).toBe(true)
  await game.digita(6)
  expect(game.fala()).toBe('Reparta 10 em 2 partes iguais: uma para cada peça.')
  await game.digita(5)
  expect(game.state().play).toMatchObject({ registro: [10, 5] })
  expect(game.todos(noDesenho).map((b) => b.textContent)).toEqual(['5', '5'])
  expect(game.container.textContent).toContain('Cada peça vale 5. Confira: 5 + 5 + 2 = 12.')
  await situacao(game, item, 'diferente', [1, 2], 0)
  await game.close()
})

test('R04 M2: prevê “Menos que antes”; o bloco de 2 é recusado; monta com o de 4; tira; 6, 8, 16, 3; 4; a situação', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que antes')
  const faixa = 'O desenho: toque aqui para pôr o bloco escolhido'
  const peca = 'Peça de valor desconhecido'
  const noDesenho = `${peca}, no desenho`
  await game.tap('Bloco de 2 unidades')
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe(
    'A pergunta diz 4 unidades a mais, não 2. O desenho guarda os números da pergunta.',
  )
  await game.tap('Bloco de 4 unidades')
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe('As 4 unidades estão no desenho. E as peças?')
  await game.tap(peca)
  await game.tap(faixa)
  await game.tap(peca)
  await game.tap(faixa)
  expect(game.said.at(-1)).toBe(reaBarrasFala.completo(item.config as never))
  expect(game.todos(noDesenho).map((b) => b.style.width)).toEqual(['200px', '200px'])
  await game.tap(noDesenho, 1)
  expect(game.said.at(-1)).toBe(reaBarrasFala.pecaAntes)
  await game.tap('Bloco de 4 unidades, no desenho')
  expect(game.said.at(-1)).toBe('Saíram as 4. Agora reparta o que sobrou: quanto vale cada peça?')
  expect(conta(game, '[data-quadradinho="riscado"]')).toBe(4)
  expect(teclado(game)).not.toBeNull()
  // Tocar num bloco com o teclado aberto lembra o teclado.
  await game.tap(noDesenho)
  expect(game.said.at(-1)).toBe('Agora digite quanto vale cada peça.')
  const erros: readonly (readonly [number, string])[] = [
    [6, '12 ÷ 2 reparte as unidades junto. Elas já saíram: reparta só o que sobrou.'],
    [8, '8 é das 2 peças juntas. Reparta em 2.'],
    [16, 'De trás para frente, as 4 unidades saem do total: 12 − 4, não 12 + 4.'],
    [3, 'Tire as 4 do total e reparta o resto em 2.'],
  ]
  for (const [valor, fala] of erros) {
    await game.digita(valor)
    expect(game.fala()).toBe(fala)
    expect(errado(game, 'Cada peça')).toBe(true)
  }
  await game.digita(4)
  expect(game.state().play).toMatchObject({ registro: [4] })
  expect(game.todos(noDesenho).map((b) => b.textContent)).toEqual(['4', '4'])
  await situacao(game, item, 'certa', [0, 1], 1)
  await game.close()
})

test('R05 M1: prevê “O de 2 m”; o fio B espera; troca os metros; 20, 2; 200; alinha com toque-toque; 233, 435, 235, 45; 35; a situação', async () => {
  const item = momento(5, 1)
  const game = await mount(item)
  await preve(game, item, 'O de 2 m')
  const fioB = 'Fio B, 235 cm'
  const comeco = 'O começo dos fios: toque aqui para alinhar o fio escolhido'
  const metro = 'Bloco de 1 metro: toque para trocar por cm'
  expect(teclado(game)).toBeNull()
  expect(game.el(fioB)?.style.left).toBe('158px')
  // Mexer no fio B antes de trocar os metros treme, com o porquê.
  await game.tap(fioB)
  expect(game.said.at(-1)).toBe(reaFiosFala.fioAntes)
  expect(errado(game, fioB)).toBe(true)
  await game.tap(comeco)
  expect(game.said.at(-1)).toBe(reaFiosFala.comecoAntes)
  // Tocar no bloco: 1 m vira 100 cm; o mesmo de novo treme.
  await game.tap(metro)
  expect(game.said.at(-1)).toBe('1 m = 100 cm. Agora o outro metro.')
  expect(game.el('Bloco de 100 cm')?.textContent).toBe('100 cm')
  await game.tap('Bloco de 100 cm')
  expect(game.said.at(-1)).toBe('Esse metro já virou 100 cm. Troque o outro.')
  expect(errado(game, 'Bloco de 100 cm')).toBe(true)
  await game.tap(metro)
  expect(game.said.at(-1)).toBe(
    'Os 2 metros viraram blocos de 100 cm. Registro: 2 m são quantos cm?',
  )
  expect(teclado(game)).not.toBeNull()
  await game.digita(20)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10. Some os dois blocos.')
  expect(errado(game, 'Metros em cm')).toBe(true)
  await game.digita(2)
  expect(game.fala()).toBe('2 é a medida em metros. Em cm, cada metro vira 100.')
  await game.digita(200)
  expect(game.fala()).toBe(
    'Isso: 2 m = 200 cm. Agora alinhe os começos: leve o fio B até a linha do começo.',
  )
  expect(teclado(game)).toBeNull()
  // Toque-toque: o fio, depois o começo.
  await game.tap(comeco)
  expect(game.said.at(-1)).toBe(reaFiosFala.semFio)
  await game.tap(fioB)
  expect(game.said.at(-1)).toBe(reaFiosFala.escolheuFio)
  expect(game.el(comeco)?.style.background).toBe('#fff3c4')
  await game.tap(comeco)
  expect(game.said.at(-1)).toBe(
    'Começos alinhados. A sobra do fio B é a diferença. Registro: quantos cm ela mede?',
  )
  expect(game.el(fioB)?.style.left).toBe('88px')
  expect(game.el(`${fioB}, alinhado no começo`)).not.toBeNull()
  expect(game.container.querySelector('[data-sobra]')?.getAttribute('data-sobra')).toBe('77')
  expect(game.el('A diferença')?.textContent).toContain('?')
  expect(teclado(game)).not.toBeNull()
  const erros: readonly (readonly [number, string])[] = [
    [233, '235 está em cm e 2 em metros: misturou unidades. 2 m = 200 cm.'],
    [435, 'Isso soma os dois fios. A diferença é só a sobra além do fio A.'],
    [235, '235 é a medida de um fio. A pergunta é a diferença entre eles.'],
    [45, 'Conte a sobra: de 200 cm até 235 cm.'],
  ]
  for (const [valor, fala] of erros) {
    await game.digita(valor)
    expect(game.fala()).toBe(fala)
    expect(errado(game, 'A diferença em cm')).toBe(true)
  }
  await game.digita(35)
  expect(game.state().play).toMatchObject({ registro: [200, 35], alinhado: true })
  expect(game.el('A diferença')?.textContent).toContain('35 cm')
  await situacao(game, item, 'diferente', [0, 2], 0)
  await game.close()
})

test('R05 M2: prevê “Fica igual”; troca os 4 metros (sem registro); alinha; 431, 835, 400, 30; 35; a situação', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica igual')
  const fioB = 'Fio B, 435 cm'
  const comeco = 'O começo dos fios: toque aqui para alinhar o fio escolhido'
  const metro = 'Bloco de 1 metro: toque para trocar por cm'
  expect(game.todos(metro)).toHaveLength(4)
  for (let i = 0; i < 3; i++) await game.tap(metro)
  expect(game.said.at(-1)).toBe('1 m = 100 cm. Agora o outro metro.')
  await game.tap(metro)
  expect(game.said.at(-1)).toBe(
    'Tudo em cm. Agora alinhe os começos: leve o fio B até a linha do começo.',
  )
  expect(teclado(game)).toBeNull()
  await game.tap('Bloco de 100 cm')
  expect(game.said.at(-1)).toBe('Esse bloco já é 100 cm.')
  await game.tap(fioB)
  await game.tap(comeco)
  expect(game.said.at(-1)).toBe('Começos alinhados. Quantos cm o fio B tem a mais?')
  expect(game.container.querySelector('[data-sobra]')?.getAttribute('data-sobra')).toBe('42')
  expect(teclado(game)).not.toBeNull()
  const erros: readonly (readonly [number, string])[] = [
    [431, '435 está em cm e 4 em metros: misturou unidades. 4 m = 400 cm.'],
    [835, 'Isso soma os dois fios. A diferença é só a sobra além do fio A.'],
    [400, '400 é a medida de um fio. A pergunta é a diferença entre eles.'],
    [30, 'Passe 4 m para cm e veja quanto o fio B passa do fio A.'],
  ]
  for (const [valor, fala] of erros) {
    await game.digita(valor)
    expect(game.fala()).toBe(fala)
  }
  await game.digita(35)
  expect(game.state().play).toMatchObject({ registro: [35] })
  await situacao(game, item, 'certa', [1, 0], 1)
  await game.close()
})
