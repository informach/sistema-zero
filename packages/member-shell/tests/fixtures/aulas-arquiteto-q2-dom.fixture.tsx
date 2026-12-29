import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { Q2_AULAS } from '@sistemazero/core/activity-games/explorador/q2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = Q2_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  revisao: Readonly<{
    titulo: string
    linhas: readonly string[]
    pergunta: string
    itens: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  revisao: Readonly<{ errada: number; certo: number }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e da revisão). Como o palco: o que decide (`onDecide`, ou uma mudança que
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
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão); uma linha certa treme
 * e o Zappy diz a fala dela; a linha errada fica riscada e aparecem os 3 cartões; a correção
 * errada fica marcada e o Zappy diz o porquê; a certa passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  linhaCerta: number,
  falaLinha: string,
  correcaoErrada: number,
  falaCorrecao: string,
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe('Agora revise a solução de um colega: toque na linha com o erro.')
  const painel = () => game.el(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const linha = (i: number) =>
    game.buttons(painel()).find((botao) => botao.textContent === `${i + 1}${revisao.linhas[i]}`)
  const cartao = (i: number) =>
    game.buttons(painel()).find((botao) => botao.textContent === `${'ABC'[i]}${revisao.itens[i]}`)
  expect(cartao(0)).toBeUndefined()
  expect(linhaCerta).not.toBe(solucao.revisao.errada)
  await game.press(linha(linhaCerta), `linha ${linhaCerta}`)
  expect(game.fala()).toBe(falaLinha)
  expect(linha(linhaCerta)?.classList).toContain('fg-wrong')
  expect(game.passou()).toBe(false)
  await game.press(linha(solucao.revisao.errada), 'linha errada')
  expect(game.fala()).toBe(revisao.pergunta)
  const riscada = linha(solucao.revisao.errada)
  expect(riscada?.disabled).toBe(true)
  expect(riscada?.innerHTML).toContain('line-through')
  for (const i of [0, 1, 2]) expect(cartao(i)).toBeDefined()
  expect(correcaoErrada).not.toBe(solucao.revisao.certo)
  await game.press(cartao(correcaoErrada), `cartão ${correcaoErrada}`)
  expect(game.fala()).toBe(falaCorrecao)
  expect(game.passou()).toBe(false)
  expect(cartao(correcaoErrada)?.classList).toContain('fg-wrong')
  expect(cartao(correcaoErrada)?.getAttribute('aria-pressed')).toBe('true')
  await game.press(cartao(solucao.revisao.certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(solucao.revisao.certo)?.disabled).toBe(true)
}

/** Põe o separador `s` (1 ou 2) na posição `p` (1, 2, …) tocando um e depois a outra. */
async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}

test('A19 M1: prevê “9”; toque-toque; mesma posição; troca e repetida recusadas; as 6 filas; 12 e 9 voltam; 6', async () => {
  const item = momento(19, 1)
  const game = await mount(item)
  await preve(game, item, '9')
  await game.tap('Posição 1, vazia')
  expect(game.said.at(-1)).toBe('Toque primeiro num separador. Depois, numa posição da fila.')
  await game.tap('Separador 1, na bandeja')
  expect(game.said.at(-1)).toBe('Agora toque numa posição da fila.')
  await game.tap('Posição 1, vazia')
  expect(game.said.at(-1)).toBe('Isso. Agora o outro separador.')
  expect(game.state().play).toMatchObject({ seps: [0, null] })
  await poe(game, 2, 1)
  expect(game.said.at(-1)).toBe(
    'Cada posição recebe uma coisa só. Para uma caixa ficar vazia, ponha os separadores lado a lado.',
  )
  await poe(game, 2, 2)
  expect(game.said.at(-1)).toBe('Nova: 0, 0, 2. Monte outra fila.')
  expect(game.state().play).toMatchObject({ seps: [null, null], lista: [[0, 1]] })
  expect(game.container.textContent).toContain('Lista: 1 fila')
  // Trocar os separadores (iguais) dá a mesma fila: recusada.
  await poe(game, 2, 1)
  await poe(game, 1, 2)
  expect(game.said.at(-1)).toBe(
    'Os separadores são iguais: trocar um pelo outro dá a mesma fila, 0, 0, 2.',
  )
  await poe(game, 1, 1)
  await poe(game, 2, 2)
  expect(game.said.at(-1)).toBe('A fila 0, 0, 2 já está na lista. Mude um separador de lugar.')
  expect(game.state().play).toMatchObject({ lista: [[0, 1]] })
  for (const [a, b] of [
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
  ] as const) {
    await poe(game, 1, a)
    await poe(game, 2, b)
  }
  expect(game.said.at(-1)).toBe('Nova: 1, 1, 0. Monte outra fila.')
  await poe(game, 1, 3)
  await poe(game, 2, 4)
  expect(game.fala()).toBe(
    'Todas na lista! Agora conte sem listar: 4 posições, escolha 2. 4 × 3 ÷ 2 = ?',
  )
  expect(game.container.textContent).toContain('Lista: 6 filas')
  await game.digita(12)
  expect(game.fala()).toBe(
    '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
  )
  expect(game.el('Total')?.classList).toContain('fg-wrong')
  await game.digita(9)
  expect(game.fala()).toBe('3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.')
  await game.digita(6)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: é o que o problema diz.',
    0,
    'Dá 6 por acaso: 3 × 2 ainda trata os objetos como diferentes, e caixa vazia vale.',
  )
  await game.close()
})

test('A19 M2: prevê “Mais que dobram”; a fila 1, 2, 1 abre o teclado; mexe; 30 e 3 voltam (4, 0, 0); 15', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que dobram')
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  expect(game.fala()).toBe('Esta fila é a distribuição 1, 2, 1. Quantas filas diferentes existem?')
  expect(game.state().play).toMatchObject({ seps: [1, 4], montou: true })
  // Com o teclado aberto, ainda dá para mexer na fila.
  await game.tap('Separador 2')
  expect(game.said.at(-1)).toBe('Toque noutra posição, ou neste separador de novo para tirar.')
  await game.tap('Posição 3')
  expect(game.said.at(-1)).toBe('Esta fila é 1, 0, 3.')
  await game.digita(30)
  expect(game.fala()).toBe(
    '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
  )
  expect(game.el('Filas')?.classList).toContain('fg-wrong')
  await game.digita(3)
  expect(game.fala()).toBe('Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.')
  expect(game.container.textContent).toContain('As caixas ficaram com 4, 0, 0.')
  expect(game.el('Posição 6')?.getAttribute('aria-label')).toBe('Posição 6, separador')
  await game.digita(15)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: 3 caixas pedem 2 separadores, e 4 + 2 = 6.',
    1,
    'Vale em qualquer caixa: a fila 0, 0, 4 também é uma distribuição.',
  )
  await game.close()
})

test('A23 M1: prevê “Tem 72”; bordas em L; 12 por 12; 72 e 11 voltam; −12 volta; 12', async () => {
  const item = momento(23, 1)
  const game = await mount(item)
  await preve(game, item, 'Tem 72')
  await game.tap('+ borda')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('A borda nova pôs 5. São 9; faltam 135.')
  // Tocar no canto também põe uma borda.
  await game.tap('Canto do quadrado')
  expect(game.said.at(-1)).toBe('A borda nova pôs 7. São 16; faltam 128.')
  await game.tap('− borda')
  expect(game.said.at(-1)).toBe('São 9; faltam 135.')
  for (let k = 0; k < 8; k++) await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('A borda nova pôs 21. São 121; faltam 23.')
  expect(game.container.textContent).toContain('faltam 23')
  // Com 12 por 12, o quadrado tem 144: decide e abre o teclado (passar de 144 é só arrastando).
  await game.tap('+ borda')
  expect(game.fala()).toBe(
    'Pronto: 144 num quadrado. Quantos quadradinhos tem o lado? Conte e digite.',
  )
  expect(game.container.textContent).toContain('exato: 144!')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('O quadrado já tem 144. Agora siga o plano.')
  expect(game.state().play).toMatchObject({ lado: 12 })
  await game.digita(72)
  expect(game.fala()).toBe('144 ÷ 2 = 72 é a metade, não o lado. 72 × 72 = 5.184.')
  for (const c of ['1', '4', '4']) await game.tecla(c)
  expect(game.said.at(-1)).toBe('Cabem só 2 algarismos aqui.')
  await game.tecla('Apagar')
  await game.tecla('Apagar')
  await game.digita(11)
  expect(game.fala()).toBe('Com lado 11 seriam 11 × 11 = 121, não 144. Conte a fila de cima.')
  expect(game.el('Lado')?.classList).toContain('fg-wrong')
  await game.digita(12)
  expect(game.fala()).toBe(
    'Isso: 12 × 12 = 144. E −12 × −12 também dá 144. Qual é a raiz principal?',
  )
  await game.tap('Raiz −12')
  expect(game.fala()).toBe(
    '−12 × −12 também dá 144, mas a raiz principal não é negativa. E um lado não mede −12.',
  )
  expect(game.el('Raiz −12')?.classList).toContain('fg-wrong')
  await game.tap('Raiz 12')
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: a raiz de 144 é o lado desse quadrado.',
    2,
    'A raiz principal não é negativa. E um lado não mede −12.',
  )
  await game.close()
})

test('A23 M2: prevê “Cresce pouco”; sem o “faltam”; 14 por 14; 98 e 13 voltam; 14', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Cresce pouco')
  await game.tap('+ borda')
  expect(game.said.at(-1)).toBe('4 quadradinhos. Ainda não é 196.')
  expect(game.container.textContent).not.toContain('faltam')
  for (let k = 0; k < 12; k++) await game.tap('+ borda')
  expect(game.fala()).toBe('196 num quadrado. Quanto mede o lado?')
  expect(game.el('Raiz')).toBeNull()
  await game.digita(98)
  expect(game.fala()).toBe('196 ÷ 2 = 98 é a metade, não o lado. 98 × 98 = 9.604.')
  await game.digita(13)
  expect(game.fala()).toBe('Com lado 13 seriam 13 × 13 = 169, não 196. Conte a fila de cima.')
  await game.digita(14)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: 100 < 196 < 400, então o lado fica entre 10 e 20.',
    0,
    '15 × 15 = 225, também não é 196. Perto não basta: precisa dar 196.',
  )
  await game.close()
})

test('A28 M1: prevê “1 reduzido”; repartir recusado; toque-toque tira; 9, 45, 17 voltam; 11; 17 volta; 6', async () => {
  const item = momento(28, 1)
  const game = await mount(item)
  await preve(game, item, '1 reduzido')
  await game.tap('Repartir 28 em 3')
  expect(game.said.at(-1)).toBe(
    'Repartir 28 em 3 partes iguais supõe 3 preços iguais. Veja: o reduzido é mais curto.',
  )
  expect(game.state().play).toMatchObject({ tirou: false })
  await game.tap('1ª barra')
  expect(game.said.at(-1)).toBe(
    'Toque primeiro na 2ª barra. Depois na 1ª, para tirar uma da outra.',
  )
  await game.tap('2ª barra')
  expect(game.said.at(-1)).toBe('Agora toque na 1ª barra.')
  await game.tap('1ª barra')
  expect(game.fala()).toBe('A parte igual saiu: sobrou 1 inteiro. Complete: 28 − 17 = ?')
  await game.digita(9)
  expect(game.fala()).toBe(
    'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  expect(game.el('O inteiro')?.classList).toContain('fg-wrong')
  await game.digita(45)
  expect(game.fala()).toBe('Tire, não some: sobra 28 − 17.')
  await game.digita(17)
  expect(game.fala()).toBe('17 é a 2ª barra toda: inteiro mais reduzido.')
  await game.digita(11)
  expect(game.fala()).toBe(
    'Isso: o inteiro custa 11. Na 2ª: 11 + reduzido = 17. Reduzido = 17 − 11 = ?',
  )
  expect(game.container.textContent).toContain('reduzido = 17 − 11 =')
  await game.digita(17)
  expect(game.fala()).toBe('17 é o inteiro mais o reduzido juntos. Tire o inteiro.')
  expect(game.el('O reduzido')?.classList).toContain('fg-wrong')
  await game.digita(6)
  expect(game.container.textContent).toContain('2 × 11 + 6 = 28 ✓')
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são as duas relações do problema.',
    0,
    'Ainda supõe 3 preços quase iguais. O reduzido custa menos que o inteiro.',
  )
  await game.close()
})

test('A28 M2: prevê “Ainda dá”; o botão tira; 11 volta; 13; 13 volta; 8', async () => {
  const item = momento(28, 2)
  const game = await mount(item)
  await preve(game, item, 'Ainda dá')
  expect(game.el('Repartir 34 em 3')).not.toBeNull()
  await game.tap('Tirar a 2ª da 1ª')
  expect(game.fala()).toBe('Sobrou 1 inteiro. Quanto custa o inteiro?')
  await game.tap('2ª barra')
  expect(game.said.at(-1)).toBe('A 2ª já saiu da 1ª. Agora o registro.')
  await game.digita(11)
  expect(game.fala()).toBe(
    'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(13)
  expect(game.fala()).toBe('Isso: 13. E o reduzido? Olhe a 2ª barra.')
  await game.digita(13)
  expect(game.fala()).toBe('13 é o inteiro. O reduzido é o resto da 2ª barra.')
  await game.digita(8)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta conta está certa: 15 + 15 + 4 = 34.',
    1,
    'Deu 34 na 1ª, mas na 2ª dá 15 + 4 = 19. As duas precisam valer.',
  )
  await game.close()
})
