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
import { reaDuracaoFala, reaPassaFala } from '@sistemazero/core/activity-games/explorador/y2'
import { Y2_AULAS } from '@sistemazero/core/activity-games/explorador/y2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = Y2_AULAS[aula]?.[m - 1]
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia e a comparação da
 * previsão). Cada caminho que não usa a mesma matemática treme e o Zappy diz a fala dele; o certo
 * ganha o selo “mesma ideia” e aparecem a pergunta e as três razões; a razão errada fica marcada e
 * o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situacao(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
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
  // O teclado do brinquedo não fica por cima da situação.
  expect(game.el('Teclado de números')).toBeNull()
  const caminho = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/mesma ideia$/, '') === s.metodos[indice])
  const razao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${s.razoes[indice]}`)
  expect(razao(0)).toBeUndefined()
  for (const indice of [0, 1, 2].filter((i) => i !== certo)) {
    await game.press(caminho(indice), `caminho ${indice}`)
    expect(game.fala()).toBe(solucao.situacao.falasMetodos[indice])
    expect(caminho(indice)?.classList).toContain('fg-wrong')
    expect(razao(0)).toBeUndefined()
  }
  await game.press(caminho(certo), 'caminho certo')
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[certo])
  expect(caminho(certo)?.textContent).toContain('mesma ideia')
  expect(painel()?.textContent).toContain(s.pergunta)
  for (const indice of [0, 1, 2]) expect(razao(indice)).toBeDefined()
  expect(razaoErrada).not.toBe(certa)
  await game.press(razao(razaoErrada), `razão ${razaoErrada}`)
  expect(game.fala()).toBe(solucao.situacao.falas[razaoErrada])
  expect(game.passou()).toBe(false)
  expect(razao(razaoErrada)?.classList).toContain('fg-wrong')
  expect(razao(razaoErrada)?.getAttribute('aria-pressed')).toBe('true')
  await game.press(razao(certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(certa)?.disabled).toBe(true)
}

const teclado = (game: Jogo) => game.el('Teclado de números')
const anel = (game: Jogo, label: string) => game.el(label)?.style.boxShadow ?? ''
const anima = (game: Jogo, label: string) => game.el(label)?.style.animation ?? ''
const espera = (ms: number) => act(async () => new Promise((ok) => setTimeout(ok, ms)))

test('R06 M1: prevê “Todos passam”; marca (1,1); até 2, depois 2, 2 × 2 = 4, total 6, evitam 2; a situação', async () => {
  const item = momento(6, 1)
  const game = await mount(item)
  await preve(game, item, 'Todos passam')
  expect(game.container.querySelectorAll('[aria-label^="Ponto ("]')).toHaveLength(9)
  expect(teclado(game)).toBeNull()
  // Outro ponto treme e diz a coordenada dele.
  await game.tap('Ponto (0,0)')
  expect(game.said.at(-1)).toBe(
    'Esse é o ponto (0,0). O (1,1) fica 1 para a direita e 1 para cima da partida.',
  )
  expect(anima(game, 'Ponto (0,0)')).toContain('fg-shake')
  await game.tap('Ponto (1,2)')
  expect(game.said.at(-1)).toMatch(/^Esse é o ponto \(1,2\)\./)
  // O (1,1): o registro “até (1,1)”, só a parte de baixo e da esquerda acesa.
  await game.tap('Ponto (1,1)')
  expect(game.said.at(-1)).toBe(reaPassaFala.marcou([1, 1]))
  expect(game.state().play).toMatchObject({ marcou: true })
  expect(teclado(game)).not.toBeNull()
  expect(game.el('até (1,1):')).not.toBeNull()
  expect(game.el('Ponto (1,0)')?.getAttribute('aria-label')).toBe('Ponto (1,0): 1 caminho')
  expect(game.el('Ponto (2,2)')?.style.opacity).toBe('0.3')
  expect(game.container.textContent).toContain('cada ponto =')
  // 1 é só uma entrada (as entradas piscam); 3 tem o porquê; 2.
  await game.digita(1)
  expect(game.fala()).toBe(
    '1 é só uma entrada. Ao (1,1) se chega por baixo e pela esquerda: some as duas.',
  )
  expect(anima(game, 'Ponto (0,1)')).toContain('k2-pulsa')
  await game.digita(3)
  expect(game.fala()).toBe('Some as duas entradas de (1,1): a de baixo e a da esquerda.')
  await game.digita(2)
  expect(game.fala()).toBe(
    '2 até (1,1). Agora (1,1) é o novo início: quantos caminhos dele até a estrela?',
  )
  // Depois: o (1,1) vale 1, a partida fica apagada.
  expect(game.el('Ponto (1,1)')?.getAttribute('aria-label')).toBe('Ponto (1,1): 1 caminho')
  expect(game.el('Ponto (0,0)')?.style.opacity).toBe('0.3')
  expect(anel(game, 'Ponto (2,1)')).toContain('#ffc02e')
  await game.digita(4)
  expect(game.fala()).toBe(
    '4 conta desde a partida. Aqui é só de (1,1) até a estrela: o (1,1) vale 1.',
  )
  await game.digita(2)
  expect(game.fala()).toBe('2 trechos até (1,1) e 2 depois. Quantos caminhos passam por (1,1)?')
  // A conta: 2 + 2 a tela recusa; 2 × 2 abre “passam”.
  expect(teclado(game)).toBeNull()
  await game.tap('Ponto (0,0)')
  expect(game.said.at(-1)).toBe('Escolha a conta: 2 + 2 ou 2 × 2.')
  await game.tap('2 + 2')
  expect(game.said.at(-1)).toBe(
    '2 + 2 dá 4 só por acaso. Com 3 trechos antes e 2 depois, somar daria 5, mas são 3 × 2 = 6.',
  )
  expect(game.el('2 + 2')?.classList).toContain('fg-wrong')
  await game.tap('2 × 2')
  expect(game.said.at(-1)).toBe(
    'Isso: cada trecho até (1,1) segue por cada trecho depois. Quantos caminhos passam por ele?',
  )
  expect(game.state().play).toMatchObject({ multiplicou: true })
  expect(game.el('2 + 2')).toBeNull()
  expect(game.el('passam: 2 × 2 =')).not.toBeNull()
  await game.digita(2)
  expect(game.fala()).toBe(
    '2 é um trecho só. Cada um dos 2 trechos até (1,1) segue por 2 depois: 2 × 2.',
  )
  await game.digita(4)
  expect(game.fala()).toBe(
    'Passam 4 por (1,1). E ao todo? O mapa já está somado: toque na estrela.',
  )
  // O mapa somado; a estrela abre o total.
  expect(teclado(game)).toBeNull()
  expect(game.el('Ponto (2,1)')?.getAttribute('aria-label')).toBe('Ponto (2,1): 3 caminhos')
  await game.tap('Ponto (0,0)')
  expect(game.said.at(-1)).toBe('O mapa já está somado. Toque na estrela, o (2,2).')
  await game.tap('Ponto (2,2), estrela')
  expect(game.said.at(-1)).toBe(reaPassaFala.estrela)
  expect(teclado(game)).not.toBeNull()
  await game.digita(4)
  expect(game.fala()).toBe(
    '4 são só os que passam por (1,1). O total conta também os caminhos pela borda.',
  )
  await game.digita(9)
  expect(game.fala()).toBe('3 × 3 não conta caminhos: cada caminho chega por uma entrada só. Some.')
  expect(anima(game, 'Ponto (2,1)')).toContain('k2-pulsa')
  await game.digita(6)
  expect(game.fala()).toBe('6 ao todo e 4 passam por (1,1). Quantos evitam esse ponto?')
  expect(game.el('Ponto (2,2), estrela')?.getAttribute('aria-label')).toBe(
    'Ponto (2,2), estrela: 6 caminhos',
  )
  await game.digita(0)
  expect(game.fala()).toBe(
    '0 seria se todos passassem por (1,1). Há caminhos pela borda: →→↑↑ e ↑↑→→.',
  )
  await game.digita(10)
  expect(game.fala()).toBe('6 + 4 conta duas vezes: os 4 já estão dentro dos 6. Tire: 6 − 4.')
  await game.digita(2)
  expect(game.state().play).toMatchObject({ registro: [2, 2, 4, 6, 2] })
  await situacao(game, item, 'diferente', 0)
  await game.close()
})

/** A linha 1 por toque e a de cima pelo teclado (R06 e R10, momento 2). */
async function mapa(game: Jogo) {
  expect(game.container.querySelectorAll('[aria-label^="Ponto ("]').length).toBeGreaterThan(8)
  await game.tap('Ponto (2, 1)')
  expect(game.said.at(-1)).toBe(
    'Falta número numa entrada: a de baixo ou a da esquerda. Comece por ela.',
  )
  await game.tap('Ponto (1, 1)')
  expect(game.said.at(-1)).toBe('1 + 1 = 2.')
  expect(teclado(game)).toBeNull()
  await game.tap('Ponto (2, 1)')
  await game.tap('Ponto (3, 1)')
  await game.tap('Ponto (4, 1)')
  expect(game.said.at(-1)).toBe('1 + 4 = 5. Linha 1 pronta! Agora a linha de cima, pelo teclado.')
  expect(game.state().play).toMatchObject({ tocados: [0, 1, 2, 3] })
  await game.tap('Ponto (4, 1)')
  expect(game.said.at(-1)).toBe('Esse você já somou.')
  await game.tap('Ponto (1, 2)')
  expect(game.said.at(-1)).toBe(
    'Quantos caminhos chegam aqui? Some a entrada de baixo com a da esquerda.',
  )
  expect(teclado(game)).not.toBeNull()
}

test('R06 M2: prevê “Mais de 12”; a linha 1 por toque; 2 volta, 3; 9 volta, 6; 10; 6 e 14 voltam na estrela; 15', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais de 12')
  await mapa(game)
  await game.digita(2)
  expect(game.fala()).toBe('2 é só uma entrada. Some as duas: a de baixo e a da esquerda.')
  expect(anima(game, 'Ponto (1, 1)')).toContain('k2-pulsa')
  await game.digita(3)
  expect(game.fala()).toBe('Isso, 3! Toque noutro ponto vazio.')
  await game.tap('Ponto (2, 2)')
  await game.digita(9)
  expect(game.fala()).toBe('3 × 3 não conta caminhos: cada caminho chega por uma entrada. Some.')
  await game.digita(6)
  await game.tap('Ponto (3, 2)')
  await game.digita(10)
  expect(game.fala()).toBe('Isso, 10! Agora a estrela.')
  await game.tap('Estrela (4, 2)')
  await game.digita(6)
  expect(game.fala()).toBe('6 é o tamanho de um caminho: 4 + 2 passos. Aqui é quantos caminhos.')
  await game.digita(14)
  expect(game.fala()).toBe('Some as duas entradas: a de baixo e a da esquerda.')
  await game.digita(15)
  expect(game.state().play).toMatchObject({ registro: [3, 6, 10, 15] })
  await situacao(game, item, 'certa', 0)
  await game.close()
})

test('R10 M1: prevê “5, um por passo”; um caminho de 5 passos (desfaz e recusa); 4, 6 e 10; a situação', async () => {
  const item = momento(10, 1)
  const game = await mount(item)
  await preve(game, item, '5, um por passo')
  // O caminho: passo longo e passo que volta são recusados; Desfazer.
  await game.tap('Ponto (2, 0)')
  expect(game.said.at(-1)).toBe('Um passo de cada vez: toque num ponto vizinho.')
  await game.tap('Ponto (1, 0)')
  expect(game.state().play).toMatchObject({ caminho: 'R' })
  await game.tap('Partida (0, 0)')
  expect(game.state().play).toMatchObject({ caminho: '' })
  await game.tap('Ponto (1, 0)')
  await game.tap('Ponto (1, 1)')
  await game.tap('Ponto (0, 1)')
  expect(game.said.at(-1)).toBe('Esse passo volta. Só vale para a direita ou para cima.')
  await game.tap('Desfazer o último passo')
  expect(game.state().play).toMatchObject({ caminho: 'R' })
  for (const p of ['Ponto (1, 1)', 'Ponto (2, 1)', 'Ponto (3, 1)', 'Estrela (3, 2)'])
    await game.tap(p)
  expect(game.said.at(-1)).toBe(
    'Chegou! 5 passos: 3 para a direita e 2 para cima. Mas há outros caminhos.',
  )
  expect(game.state().play).toMatchObject({ caminho: 'RURRU' })
  // Depois de um instante, o mapa de somas.
  await espera(2700)
  expect(game.said.at(-1)).toBe(
    'Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.',
  )
  expect(game.container.textContent).toContain('cada ponto =')
  await game.tap('Ponto (3, 1)')
  await game.digita(4)
  expect(game.fala()).toBe('Isso, 4! Toque noutro ponto vazio.')
  await game.tap('Ponto (2, 2)')
  await game.digita(5)
  expect(game.fala()).toBe('Some as duas entradas: a de baixo e a da esquerda.')
  await game.digita(6)
  expect(game.fala()).toBe('Isso! Agora a estrela.')
  await game.tap('Estrela (3, 2)')
  await game.digita(10)
  expect(game.state().play).toMatchObject({ registro: [4, 6, 10] })
  await situacao(game, item, 'diferente', 0)
  await game.close()
})

test('R10 M2: prevê “Bem mais que 11”; a linha 1 por toque; 3, 6, 10; 6 volta na estrela; 15', async () => {
  const item = momento(10, 2)
  const game = await mount(item)
  await preve(game, item, 'Bem mais que 11')
  await mapa(game)
  await game.digita(3)
  for (const [p, v] of [
    ['Ponto (2, 2)', 6],
    ['Ponto (3, 2)', 10],
    ['Estrela (4, 2)', 6],
  ] as const) {
    await game.tap(p)
    await game.digita(v)
  }
  expect(game.fala()).toBe('6 é só para 2 e 2. Continue somando até a estrela.')
  await game.digita(15)
  await situacao(game, item, 'certa', 1)
  await game.close()
})

test('R14 M1: prevê “Mais de 2 h”; +1 hora recusado, 40 até as 9h, a hora inteira, 10; 190, 150, 50, 120 voltam; 110', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 2 h')
  expect(game.el('Agora: 8h20')).not.toBeNull()
  await game.tap('Andar mais 1 hora')
  expect(game.said.at(-1)).toBe('Primeiro chegue à hora cheia. O +1 hora anda de 9h para 10h.')
  expect(game.el('Andar mais 1 hora')?.classList).toContain('fg-wrong')
  for (let k = 0; k < 3; k++) await game.tap('Andar mais 10 minutos')
  expect(game.said.at(-1)).toBe('Agora são 8h50.')
  await game.tap('Andar mais 10 minutos')
  expect(game.said.at(-1)).toBe(reaDuracaoFala.cheia({ hora: 8 }, 60, 40))
  expect(game.el('Trecho de 40 minutos')).not.toBeNull()
  await game.tap('Andar mais 1 hora')
  expect(game.said.at(-1)).toBe('10h! Uma hora inteira: 60 minutos. Faltam só alguns minutos.')
  await game.tap('Andar mais 1 hora')
  expect(game.said.at(-1)).toBe('Passou das 10h10. Volte a andar de 10 em 10.')
  expect(game.el('Termina às 10h10')?.classList).toContain('fg-wrong')
  expect(teclado(game)).toBeNull()
  // A bandeira decide: o registro “40 + 60 + 10 = ☐☐☐”.
  await game.tap('Andar mais 10 minutos')
  expect(game.fala()).toBe('Chegou às 10h10! Complete o registro: some os três trechos.')
  expect(game.container.textContent).toContain('40 + 60 + 10 =')
  expect(teclado(game)).not.toBeNull()
  await game.tap('Andar mais 10 minutos')
  expect(game.said.at(-1)).toBe('Você já chegou à bandeira. Agora complete o registro.')
  await game.digita(190)
  expect(game.fala()).toBe('Isso conta a hora como 100 minutos. Uma hora tem 60.')
  expect(game.el('Trecho de 60 minutos')?.classList).toContain('fg-wrong')
  await game.digita(150)
  expect(game.fala()).toBe('1h50 não são 150 minutos: 1 hora tem 60. Some os trechos.')
  await game.digita(50)
  expect(game.fala()).toBe('40 + 10 deixa de fora a hora inteira, de 9h a 10h.')
  await game.digita(120)
  expect(game.fala()).toBe('Some os três trechos da linha.')
  expect(game.el('Trecho de 40 minutos')?.classList).toContain('fg-wrong')
  await game.tecla('1')
  await game.tecla('1')
  await game.tecla('0')
  await game.tecla('5')
  expect(game.said.at(-1)).toBe('Cabem só 3 algarismos aqui.')
  await game.tecla('Pronto')
  expect(game.state().play).toMatchObject({ chegou: 130, registro: [110] })
  await situacao(game, item, 'diferente', 1)
  await game.close()
})

test('R14 M2: prevê “Diminui 10 min”; sem os números dos trechos; 180, 140, 110 voltam; 100', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Diminui 10 min')
  for (let k = 0; k < 3; k++) await game.tap('Andar mais 10 minutos')
  expect(game.said.at(-1)).toBe('Chegou à hora cheia: 9h. Agora as horas inteiras.')
  expect(game.el('Trecho de 30 minutos')).toBeNull()
  await game.tap('Andar mais 10 minutos')
  expect(game.said.at(-1)).toBe('Na hora cheia, o +1 hora anda mais rápido.')
  for (let k = 0; k < 5; k++) await game.tap('Andar mais 10 minutos')
  expect(game.said.at(-1)).toBe('10h! Uma hora inteira: 60 minutos. Faltam só alguns minutos.')
  await game.tap('Andar mais 10 minutos')
  expect(game.fala()).toBe('Chegou às 10h10! Quantos minutos durou, ao todo?')
  expect(game.container.textContent).toContain('total:')
  await game.digita(180)
  expect(game.fala()).toBe('Isso conta a hora como 100 minutos. Uma hora tem 60.')
  expect(game.el('Trecho de 60 minutos')?.classList).toContain('fg-wrong')
  await game.digita(140)
  expect(game.fala()).toBe('1h40 não são 140 minutos: 1 hora tem 60. Some os trechos.')
  await game.digita(110)
  expect(game.fala()).toBe('110 era o caso anterior. Agora a sessão começa às 8h30.')
  expect(game.el('Começa às 8h30')?.classList).toContain('fg-wrong')
  await game.digita(100)
  expect(game.state().play).toMatchObject({ registro: [100] })
  await situacao(game, item, 'certa', 0)
  await game.close()
})
