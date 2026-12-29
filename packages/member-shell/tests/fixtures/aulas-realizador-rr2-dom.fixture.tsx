import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { areaFalaAntes, areaFalaTirou } from '@sistemazero/core/activity-games/explorador/k2'
import { K_SITUACAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { invParidadeFala, invRestosFala } from '@sistemazero/core/activity-games/explorador/n1'
import { RR2_AULAS } from '@sistemazero/core/activity-games/explorador/rr2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = RR2_AULAS[aula]?.[m - 1]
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
  /** Uma fração: em cima, “Pronto”; embaixo, “Pronto”. */
  const fracao = async (n: number, d: number) => {
    await digita(n)
    await digita(d)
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
    digita,
    fracao,
    espera,
    el,
    said,
    fala: () => falas.at(-1),
    marks: () => marks,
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

/** Deixa o tempo passar dentro do `act` (a volta do ponteiro no relógio de restos). */
const espera = (ms: number) => act(async () => new Promise((fim) => setTimeout(fim, ms)))
/** Espera o ponteiro parar depois da fala `desde` (cada `act` deixa a volta andar um passo). */
async function ateParar(game: Jogo, desde: number) {
  const parou = () => game.said.slice(desde).some((fala) => fala?.startsWith('Parou!'))
  for (let k = 0; k < 80 && !parou(); k++) await espera(150)
}

test('R11 M1: prevê “5”; 12 volta; 35; tira o pedaço; 24 volta; 29; a situação', async () => {
  const item = momento(11, 1)
  const game = await mount(item)
  await preve(game, item, '5')
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 24')
  await game.tap('O pedaço de 3 por 2')
  expect(game.said.at(-1)).toBe('Primeiro a área toda: complete 5 × 7 no registro.')
  await game.digita(12)
  expect(game.fala()).toBe('5 mais 7 não conta os quadradinhos. São 5 linhas de 7.')
  await game.digita(35)
  await game.tap('O pedaço de 3 por 2')
  expect(game.state().play).toMatchObject({ tirou: true })
  expect(game.said.at(-1)).toBe(areaFalaTirou(item.config as never))
  await game.digita(24)
  expect(game.fala()).toBe('24 é o contorno. A área conta os quadradinhos.')
  await game.digita(29)
  await situacao(game, item, '5')
  await game.close()
})

test('R11 M2: prevê “7”; tira o pedaço; 26 volta; 36; a situação', async () => {
  const item = momento(11, 2)
  const game = await mount(item)
  await preve(game, item, '7')
  await game.tap('Fora do retângulo')
  await game.digita(26)
  expect(game.fala()).toBe('26 é o contorno. A área conta os quadradinhos.')
  await game.digita(36)
  await situacao(game, item, '7')
  await game.close()
})

test('R17 M1: prevê “Pode ficar igual”; contorno “?”; 24 e 10 voltam; 20; tira o canto; 14 e 18 voltam; 20; a situação', async () => {
  const item = momento(17, 1)
  const game = await mount(item)
  await preve(game, item, 'Pode ficar igual')
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: ?')
  expect(game.container.textContent).toContain('Registro do contorno, em cm')
  expect(game.container.textContent).toContain('6 + 4 + 6 + 4 =')
  await game.tap('O pedaço de 3 por 2')
  expect(game.said.at(-1)).toBe(areaFalaAntes(item.config as never))
  expect(game.state().play).toMatchObject({ tirou: false })
  await game.digita(24)
  expect(game.fala()).toBe('24 conta os quadradinhos de dentro: é a área. O contorno mede a borda.')
  expect(game.marks().has('contorno')).toBe(true)
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: ?')
  await game.digita(10)
  expect(game.fala()).toBe('6 + 4 é só meia volta. A borda tem 4 lados: some os 4.')
  await game.digita(20)
  expect(game.fala()).toBe(
    'Isso, 20 cm de contorno. Agora tire o canto: arraste o pedaço para fora ou toque nele.',
  )
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 20')
  await game.tap('O pedaço de 3 por 2')
  expect(game.state().play).toMatchObject({ tirou: true })
  expect(game.said.at(-1)).toBe(
    'O canto saiu: a área diminuiu. Siga a borda nova: quanto mede o contorno agora?',
  )
  // Tirar o canto: o contador espera a borda nova.
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: ?')
  expect(game.container.textContent).toContain('sem o canto =')
  await game.digita(14)
  expect(game.fala()).toBe(
    '20 − 6 tira quadradinhos, que são área. Siga a borda nova, lado a lado.',
  )
  expect(game.marks().has('borda-nova')).toBe(true)
  await game.digita(18)
  expect(game.fala()).toBe('18 é a área que sobra: 24 − 6 quadradinhos. A pergunta é a borda.')
  expect(game.marks().has('contorno')).toBe(true)
  await game.digita(20)
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 20')
  await situacao(game, item, 'Pode ficar igual')
  await game.close()
})

test('R17 M2: prevê “É 26”; tira o pedaço; o contorno 26; 26 volta; 36; a situação', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'É 26')
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 26')
  await game.tap('Fora do retângulo')
  expect(game.said.at(-1)).toBe(areaFalaTirou(item.config as never))
  await game.digita(26)
  expect(game.fala()).toBe('26 é o contorno. A área conta os quadradinhos.')
  await game.digita(36)
  await situacao(game, item, 'É 26')
  await game.close()
})

test('R20 M1: prevê “Volta a 200”; 40, 240; nova barra; 50 volta; 60, 180; a situação', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Volta a 200')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.digita(40)
  await game.digita(240)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(50)
  expect(game.fala()).toBe('Os 25% são do novo valor, 240.')
  await game.digita(60)
  await game.digita(180)
  await situacao(game, item, 'Volta a 200')
  await game.close()
})

test('R20 M2: prevê “Sim”; aumenta, nova barra, um quarto; 380 volta; 360; a situação', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(380)
  expect(game.fala()).toBe('Os 25% são do novo valor, 480, não de 400.')
  await game.digita(360)
  await situacao(game, item, 'Sim')
  await game.close()
})

test('R22 M1: prevê “Não sobra”; cinco grupos de 3; a sobra; 4 volta; 5 e 1; a situação', async () => {
  const item = momento(22, 1)
  const config = item.config as Parameters<typeof invRestosFala.grupo>[0]
  const game = await mount(item)
  await preve(game, item, 'Não sobra')
  for (let k = 0; k < 5; k++) await game.tap('Mais um grupo de 3')
  await game.tap('Mais um grupo de 3')
  expect(game.fala()).toBe(invRestosFala.sobra(config))
  await game.digita(4)
  expect(game.fala()).toBe('Com 4 sobrando, ainda cabe um grupo de 3.')
  await game.digita(5)
  await game.digita(1)
  await situacao(game, item, 'Não sobra')
  await game.close()
})

test('R22 M2: prevê “Sempre o mesmo”; 7 → 22; 12 → 37; resto sempre 2; a situação', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Sempre o mesmo')
  let desde = game.said.length
  await game.tap('Cartão 7')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(22))
  await game.digita(7)
  expect(game.fala()).toBe('O resto por 5 vai de 0 a 4.')
  await game.digita(2)
  desde = game.said.length
  await game.tap('Cartão 12')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(37))
  await game.digita(2)
  await game.digita(2)
  await situacao(game, item, 'Sempre o mesmo')
  await game.close()
}, 20_000)

test('R23 M1: prevê “Pode”; junta 3, 5 e 7; 8 volta; 15, ímpar; outro trio; a situação', async () => {
  const item = momento(23, 1)
  const config = item.config as Parameters<typeof invParidadeFala.outroTrio>[0]
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('Cartão 3')
  await game.tap('Cartão 5')
  await game.tap('Cartão 3 + 5 = 8')
  await game.tap('Cartão 7')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma de só dois cartões. Falta o terceiro.')
  await game.digita(15)
  await game.tap('ímpar')
  await game.tap('Teste outro trio')
  expect(game.said.at(-1)).toBe(invParidadeFala.outroTrio(config))
  await game.tap('ímpar')
  await situacao(game, item, 'Pode')
  await game.close()
})

test('R23 M2: prevê “Não dá”; três dominós; contar; 0 volta; sobra 1; a situação', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  await game.tap('Casa 1, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 3, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 11, livre')
  await game.tap('Contar as casas')
  await game.digita(0)
  expect(game.fala()).toBe('25 é ímpar: de 2 em 2, não fecha. Olhe a casa 25.')
  await game.digita(1)
  await situacao(game, item, 'Não dá')
  await game.close()
})

test('R25 M1: prevê “Não passa”; tira o pedaço; 10 volta; 4, 2; devolve; 5; a situação', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Pedaço da diferença, 3, na barra do maior')
  await game.digita(10)
  expect(game.fala()).toBe('Tire o pedaço: 7 menos 3, não mais.')
  await game.digita(4)
  await game.digita(2)
  await game.tap('Devolver o pedaço')
  await game.digita(5)
  await situacao(game, item, 'Não passa')
  await game.close()
})

test('R25 M2: prevê “Iguais”; diferença 0; 8 volta; 4; a situação', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'Iguais')
  await game.tap('Comparar barras')
  expect(game.fala()).toBe('A diferença é 0. As barras são iguais. Quanto vale cada uma?')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma dos dois.')
  await game.digita(4)
  await situacao(game, item, 'Iguais')
  await game.close()
})

test('R27 M1: prevê “Igual”; anda até B = (18, 24); 42 volta; 900 e 30; a situação', async () => {
  const item = momento(27, 1)
  const game = await mount(item)
  await preve(game, item, 'Igual')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 6')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 6')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 18 e 24. Some os quadrados: 324 + 576.')
  expect(game.container.textContent).toContain('18 × 18 + 24 × 24')
  await game.digita(42)
  expect(game.fala()).toBe('18 + 24 soma os lados. Aqui some os quadrados: 324 + 576.')
  await game.digita(900)
  await game.digita(42)
  expect(game.fala()).toBe('Pela malha são 42. AB é a reta, mais curta.')
  await game.digita(30)
  await situacao(game, item, 'Igual')
  await game.close()
})

test('R27 M2: prevê “Maior que 30”; cada quadrado vale 8; 56 volta; 40; a situação', async () => {
  const item = momento(27, 2)
  const game = await mount(item)
  await preve(game, item, 'Maior que 30')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 8')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 8')
  await game.digita(56)
  expect(game.fala()).toBe('Pela malha são 56. AB é a reta.')
  await game.digita(40)
  await situacao(game, item, 'Maior que 30')
  await game.close()
})

test('R28 M1: prevê “5, um por lado”; 2 diagonais; 3; 900 volta; 540; a situação', async () => {
  const item = momento(28, 1)
  const game = await mount(item)
  await preve(game, item, '5, um por lado')
  await game.tap('Canto 3')
  await game.tap('Canto 4')
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(3)
  await game.digita(3)
  await game.digita(900)
  expect(game.fala()).toBe('5 × 180 conta um triângulo por lado; de um canto saem 3.')
  await game.digita(540)
  await situacao(game, item, '5, um por lado')
  await game.close()
})

test('R28 M2: prevê “Mais 180°”; o hexágono; 1080 volta; 720; a situação', async () => {
  const item = momento(28, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais 180°')
  for (const c of [5, 3, 4]) await game.tap(`Canto ${c}`)
  await game.digita(1080)
  expect(game.fala()).toBe('6 × 180 conta um por lado. De um canto saem 4 triângulos.')
  await game.digita(720)
  await situacao(game, item, 'Mais 180°')
  await game.close()
})

test('R29 M1: prevê “2 vezes”; duas camadas; 60; três despejos; 30 volta; 20; a situação', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, '2 vezes')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.digita(60)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(30)
  expect(game.fala()).toBe('30 é a área da base.')
  await game.digita(20)
  await situacao(game, item, '2 vezes')
  await game.close()
})

test('R29 M2: prevê “Passa”; base 48; 16 volta; 32; a situação', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(16)
  expect(game.fala()).toBe('Um terço de 96, e não de 48.')
  await game.digita(32)
  await situacao(game, item, 'Passa')
  await game.close()
})

test('R31 M1: prevê “Mais”; 2/5 volta; 2/7; tira uma A; 1/6; 2/42; a situação', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.fracao(2, 5)
  expect(game.fala()).toBe('O total são 7 peças, A e B juntas.')
  await game.fracao(2, 7)
  await game.tap('Peça A')
  expect(game.state().play).toMatchObject({ tirada: 1 })
  await game.fracao(1, 6)
  await game.fracao(2, 42)
  await situacao(game, item, 'Mais')
  await game.close()
})

test('R31 M2: prevê “Menos que 1/4”; tira uma A; 3/7; 1/4 volta; 12/56; a situação', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que 1/4')
  await game.tap('Tirar uma A da urna')
  await game.fracao(3, 7)
  await game.fracao(1, 4)
  expect(game.fala()).toBe('Na 2ª retirada não é mais metade: são 3 A em 7.')
  await game.fracao(12, 56)
  await situacao(game, item, 'Menos que 1/4')
  await game.close()
})

test('R32 M1: prevê “Dá”; 4 jogadas; 2 volta; sobra 1 e 1; a situação', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (const jogada of ['Põe 2 peças', 'Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  await game.digita(2)
  expect(game.fala()).toBe('2 são os pares. A sobra é a peça sem par.')
  await game.digita(1)
  await game.digita(1)
  await situacao(game, item, 'Dá')
  await game.close()
})

test('R32 M2: prevê “Não dá”; 3 passes; 27 volta; 12 e 13; a situação', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  await game.digita(27)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 3 mais 9.')
  await game.digita(12)
  await game.digita(13)
  await situacao(game, item, 'Não dá')
  await game.close()
})

test('R33 M1: prevê “Vários”; 4 e 3 recusado; 5 e 2; 3 e 4 voltam; 7, 3, 10; a situação', async () => {
  const item = momento(33, 1)
  const game = await mount(item)
  await preve(game, item, 'Vários')
  await game.tap('Par 4 e 3')
  expect(game.said.at(-1)).toBe('4 + 3 = 7, mas 4 − 3 = 1: diferença 1, não 3.')
  await game.tap('Par 6 e 1')
  await game.tap('Par 5 e 2')
  expect(game.fala()).toBe('5 − 2 = 3: o ponto cai na linha. Volte ao enunciado: 5 + 2 = ?')
  await game.digita(3)
  expect(game.fala()).toBe('3 é a diferença. Aqui é a soma: o maior mais o menor.')
  await game.digita(7)
  await game.digita(3)
  await game.digita(4)
  expect(game.fala()).toBe('7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.')
  await game.digita(10)
  await situacao(game, item, 'Vários')
  await game.close()
})

test('R33 M2: prevê “Vai ser”; 5 e 3 recusado; 4 e 4; 8 e 0 voltam; 4; a situação', async () => {
  const item = momento(33, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai ser')
  await game.tap('Par 5 e 3')
  expect(game.said.at(-1)).toBe('5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 0.')
  await game.tap('Par 4 e 4')
  expect(game.fala()).toBe('4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma dos dois. O maior é um número só.')
  await game.digita(0)
  expect(game.fala()).toBe('0 é a diferença. O maior é um dos números do par.')
  await game.digita(4)
  await situacao(game, item, 'Vai ser')
  await game.close()
})

test('R34 M1: prevê “95%”; 300 na barra; 30 volta; 60, 360; nova barra; 75 volta; 90; 285 volta; 270; a situação', async () => {
  const item = momento(34, 1)
  const game = await mount(item)
  await preve(game, item, '95%')
  expect(game.container.textContent).toContain('100% = 300')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.digita(30)
  expect(game.fala()).toBe('30 é 10%, uma coluna só. 20% são duas colunas.')
  await game.digita(60)
  await game.digita(360)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(75)
  expect(game.fala()).toBe('75 é 25% de 300. Os 25% são do novo valor, 360.')
  await game.digita(90)
  await game.digita(285)
  expect(game.fala()).toBe('285 tira 25% de 300. A base agora é 360: tire os 90.')
  await game.digita(270)
  await situacao(game, item, '95%')
  await game.close()
})

test('R34 M2: prevê “Não é mais”; aumenta, nova barra, um quarto; 400 volta; 360; a situação', async () => {
  const item = momento(34, 2)
  const game = await mount(item)
  await preve(game, item, 'Não é mais')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(400)
  expect(game.fala()).toBe('Aumentar 20% e tirar 25% não se anulam.')
  await game.digita(360)
  await situacao(game, item, 'Não é mais')
  await game.close()
})

test('R35 M1: prevê “Nunca alcança”; avança x; empate em 5; 12 e 9 voltam; 7, 5; a situação', async () => {
  const item = momento(35, 1)
  const game = await mount(item)
  await preve(game, item, 'Nunca alcança')
  for (let k = 0; k < 6; k++) await game.tap('Avançar x um passo')
  await game.tap('x = 5: f dá 12, g dá 12')
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.')
  await game.digita(7)
  await game.digita(9)
  expect(game.fala()).toBe('Tire 2, não some: 7 menos 2.')
  await game.digita(5)
  await situacao(game, item, 'Nunca alcança')
  await game.close()
})

test('R35 M2: prevê “Em x = 5”; empate em 4; 12 e 8 voltam; 4; a situação', async () => {
  const item = momento(35, 2)
  const game = await mount(item)
  await preve(game, item, 'Em x = 5')
  for (let k = 0; k < 4; k++) await game.tap('Avançar x um passo')
  await game.tap('x = 4: f dá 12, g dá 12')
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída das duas regras. A pergunta pede a entrada x.')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a saída de g em x = 0. Leia o x da coluna do empate.')
  await game.digita(4)
  await situacao(game, item, 'Em x = 5')
  await game.close()
})
