import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { QR2_AULAS } from '@sistemazero/core/activity-games/explorador/qr2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = QR2_AULAS[aula]?.[m - 1]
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
 * botões da previsão, das linhas e dos cartões da revisão). Como o palco: o que decide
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
  /** Uma tecla do teclado de toque (nome exato: a tecla “1” não é “10”). */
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
  const has = (label: string) => el(label) !== null
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    tecla,
    digita,
    fracao,
    espera,
    el,
    has,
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
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa
 * tocada treme e o Zappy diz por que ela está certa; a linha com o erro fica riscada e aparecem
 * os 3 cartões de correção; o cartão errado fica marcado e o Zappy diz o porquê dele; o certo
 * passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  linhaCerta: readonly [indice: number, fala: string],
  correcaoErrada: readonly [indice: number, fala: string],
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { errada, certo } = solucao.revisao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_REVISAO_PEDIDO)
  const painel = () => game.el(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  expect(painel()?.textContent).toContain('Toque na linha que tem o erro.')
  const linha = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${indice + 1}${revisao.linhas[indice]}`)
  const cartao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${revisao.itens[indice]}`)
  expect(cartao(0)).toBeUndefined()
  // Uma linha certa: treme, e o Zappy diz por que ela está certa.
  const [certa, falaCerta] = linhaCerta
  expect(certa).not.toBe(errada)
  await game.press(linha(certa), `linha ${certa}`)
  expect(game.fala()).toBe(falaCerta)
  expect(game.passou()).toBe(false)
  expect(linha(certa)?.classList).toContain('fg-wrong')
  expect(cartao(0)).toBeUndefined()
  // A linha com o erro: fica riscada, as linhas travam e aparecem os 3 cartões.
  await game.press(linha(errada), `linha ${errada}`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(painel()?.textContent).toContain(revisao.pergunta)
  expect(linha(errada)?.lastElementChild?.getAttribute('style')).toContain('line-through')
  expect(linha(certa)?.disabled).toBe(true)
  for (const indice of [0, 1, 2]) expect(cartao(indice)).toBeDefined()
  // Uma correção errada: fica marcada, e o Zappy diz o porquê dela.
  const [errado, falaErrada] = correcaoErrada
  expect(errado).not.toBe(certo)
  await game.press(cartao(errado), `cartão ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(cartao(errado)?.classList).toContain('fg-wrong')
  expect(cartao(errado)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa com a festa.
  await game.press(cartao(certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(certo)?.disabled).toBe(true)
}

const DADOS = 'Esta está certa: são os dados do problema.'

test('A14 M1: prevê “Igual”; anda até B; 28 volta; 400 e 20; a revisão', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, 'Igual')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 4')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 4')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 12 e 16. Some os quadrados: 144 + 256.')
  await game.digita(28)
  expect(game.fala()).toBe('12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.')
  await game.digita(400)
  await game.digita(20)
  await revisa(
    game,
    item,
    'diferente',
    [1, 'Esta está certa: 12 para a direita e 16 para cima.'],
    [0, 'Medir no desenho engana. A conta 144 + 256 = 400 garante.'],
  )
  await game.close()
})

test('A14 M2: prevê “Dobra”; cada quadrado vale 8; 56 volta; 40; a revisão', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Dobra')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 8')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 8')
  await game.digita(56)
  expect(game.fala()).toBe('Pela malha são 56. AB é a reta.')
  await game.digita(40)
  await revisa(
    game,
    item,
    'certa',
    [0, 'Esta está certa: 24 para a direita e 32 para cima.'],
    [2, 'Pela malha são 56. AB é a reta, mais curta.'],
  )
  await game.close()
})

test('A17 M1: prevê “5, um por lado”; 2 diagonais; 3; 900 volta; 540; a revisão', async () => {
  const item = momento(17, 1)
  const game = await mount(item)
  await preve(game, item, '5, um por lado')
  await game.tap('Canto 3')
  await game.tap('Canto 4')
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(3)
  await game.digita(3)
  await game.digita(900)
  expect(game.fala()).toBe('5 × 180 conta um triângulo por lado; de um canto saem 3.')
  await game.digita(540)
  await revisa(
    game,
    item,
    'diferente',
    [0, 'Esta está certa: é o pentágono do problema.'],
    [1, 'Medir parece, mas não prova. Os triângulos provam.'],
  )
  await game.close()
})

test('A17 M2: prevê “Mais 180°”; o hexágono; 1080 volta; 720; a revisão', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais 180°')
  for (const c of [5, 3, 4]) await game.tap(`Canto ${c}`)
  await game.digita(1080)
  expect(game.fala()).toBe('6 × 180 conta um por lado. De um canto saem 4 triângulos.')
  await game.digita(720)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'certa', [0, falasLinhas[0] ?? ''], [1, falas[1] ?? ''])
  await game.close()
})

test('A18 M1: prevê “2 vezes”; duas camadas; 60; três despejos; 30 volta; 20; a revisão', async () => {
  const item = momento(18, 1)
  const game = await mount(item)
  await preve(game, item, '2 vezes')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.digita(60)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(30)
  expect(game.fala()).toBe('30 é a área da base.')
  await game.digita(20)
  await revisa(
    game,
    item,
    'diferente',
    [0, DADOS],
    [1, 'Parecer não prova. No brinquedo, foram 3 pirâmides para encher o prisma.'],
  )
  await game.close()
})

test('A18 M2: prevê “Passa”; base 48; 16 volta; 32; a revisão', async () => {
  const item = momento(18, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(16)
  expect(game.fala()).toBe('Um terço de 96, e não de 48.')
  await game.digita(32)
  await revisa(
    game,
    item,
    'certa',
    [1, 'Esta está certa: 3 pirâmides enchem o prisma.'],
    [1, 'Metade não: foram 3 pirâmides para encher o prisma, e não 2.'],
  )
  await game.close()
})

test('A20 M1: prevê “Mais”; 2/5 volta; 2/7; tira uma A; 1/6; 1/21; a revisão', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.fracao(2, 5)
  expect(game.fala()).toBe('O total são 7 peças, A e B juntas.')
  await game.fracao(2, 7)
  await game.tap('Peça A')
  expect(game.state().play).toMatchObject({ tirada: 1 })
  await game.fracao(1, 6)
  await game.fracao(1, 21)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'diferente', [1, falasLinhas[1] ?? ''], [2, falas[2] ?? ''])
  await game.close()
})

test('A20 M2: prevê “Menos que 1/4”; tira uma A; 3/7; 1/4 volta; 12/56; a revisão', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que 1/4')
  await game.tap('Tirar uma A da urna')
  await game.fracao(3, 7)
  await game.fracao(1, 4)
  expect(game.fala()).toBe('Na 2ª retirada não é mais metade: são 3 A em 7.')
  await game.fracao(12, 56)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'certa', [0, falasLinhas[0] ?? ''], [1, falas[1] ?? ''])
  await game.close()
})

test('A21 M1: prevê “Não diz”; a regra, o cartão; liso volta; o desenho listrado; a revisão', async () => {
  const item = momento(21, 1)
  const game = await mount(item)
  await preve(game, item, 'Não diz')
  await game.tap('A regra: todo triângulo é listrado')
  await game.tap('O cartão')
  await game.tap('liso')
  expect(game.fala()).toBe('Liso não pode: a regra vale para todo triângulo.')
  await game.tap('listrado')
  await game.tap('Desenho listrado')
  await game.tap('Lacuna do registro')
  await revisa(
    game,
    item,
    'certa',
    [0, 'Esta está certa: é a regra, como está escrita.'],
    [0, 'A regra vale para todo triângulo, virado ou não.'],
  )
  await game.close()
})

test('A21 M2: prevê “Não precisa”; os cartões; sem Sim/Não: o contraexemplo abre a revisão', async () => {
  const item = momento(21, 2)
  const game = await mount(item)
  await preve(game, item, 'Não precisa')
  expect(game.container.textContent).toContain('Revisar')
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
  await revisa(
    game,
    item,
    'certa',
    [0, 'Esta está certa: é a regra, como está escrita.'],
    [0, 'Testes não bastam. Um contraexemplo basta: veja a sua tabela.'],
  )
  await game.close()
})

test('A22 M1: prevê “Não dá”; 4 jogadas; 2 volta; sobra 1 e 1; a revisão', async () => {
  const item = momento(22, 1)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (const jogada of ['Põe 2 peças', 'Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  await game.digita(2)
  expect(game.fala()).toBe('2 são os pares. A sobra é a peça sem par.')
  await game.digita(1)
  await game.digita(1)
  await revisa(
    game,
    item,
    'certa',
    [1, 'Esta está certa: 12 − 5 = 7.'],
    [2, 'Quase não serve. Com +2, depois do 11 vem o 13: o 12 fica de fora.'],
  )
  await game.close()
})

test('A22 M2: prevê “Dá”; 3 passes; 27 volta; 12 e 13; a revisão', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  await game.digita(27)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 3 mais 9.')
  await game.digita(12)
  await game.digita(13)
  const { falasLinhas } = (
    item.solution as unknown as { revisao: { falasLinhas: readonly string[] } }
  ).revisao
  await revisa(
    game,
    item,
    'diferente',
    [0, falasLinhas[0] ?? ''],
    [2, 'A conclusão até bate, mas tentar não prova. A soma que nunca muda prova.'],
  )
  await game.close()
})

test('A24 M1: prevê “Menos que 6”; tira 6 de cada lado; 22 volta; 10, 5 e 16; a revisão', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 6')
  for (let k = 0; k < 6; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 16')
  }
  await game.digita(22)
  expect(game.fala()).toBe('22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.')
  await game.digita(10)
  await game.digita(5)
  await game.digita(16)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'certa', [0, falasLinhas[0] ?? ''], [0, falas[0] ?? ''])
  await game.close()
})

test('A24 M2: prevê “Mais”; 6 volta; estrela 8, lua 5 e 18; a revisão', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(6)
  expect(game.fala()).toBe('6 mais 6 dá 12, não 16.')
  await game.digita(8)
  await game.digita(5)
  await game.digita(18)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'diferente', [0, falasLinhas[0] ?? ''], [0, falas[0] ?? ''])
  await game.close()
})

test('A25 M1: prevê “Sim, um deles”; em ordem; 9 volta; 8, 8; a revisão', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 'Sim, um deles')
  await game.tap('Barra 13')
  await game.tap('Lugar: maior')
  await game.tap('Barra 6')
  await game.tap('Lugar: menor')
  await game.digita(8)
  await game.digita(9)
  expect(game.fala()).toBe('9 é a média, a conta dividida. A mediana é a do meio, em ordem.')
  await game.digita(8)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'certa', [0, falasLinhas[0] ?? ''], [1, falas[1] ?? ''])
  await game.close()
})

test('A25 M2: prevê “A mediana”; o 13 vira 31; 15 volta; 8 e 15; a revisão', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'A mediana')
  await game.tap('O 13 virou 31')
  await game.digita(15)
  expect(game.fala()).toBe('15 é a média, a conta dividida. A mediana é a barra do meio.')
  await game.digita(8)
  await game.digita(15)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'diferente', [0, falasLinhas[0] ?? ''], [0, falas[0] ?? ''])
  await game.close()
})

test('A26 M1: prevê “Bem diferentes”; tira o pedaço; 10, 5; devolve; 11 volta; 6; a revisão', async () => {
  const item = momento(26, 1)
  const game = await mount(item)
  await preve(game, item, 'Bem diferentes')
  await game.tap('Tirar a diferença')
  await game.digita(10)
  await game.digita(5)
  await game.tap('Pedaço da diferença, 1, fora da barra')
  await game.digita(11)
  expect(game.fala()).toBe('11 é a soma dos dois.')
  await game.digita(6)
  await revisa(
    game,
    item,
    'diferente',
    [1, 'Esta está certa: sem o pedaço, sobram duas barras iguais.'],
    [0, 'Arredondar não vale: o pedaço da diferença tem que voltar ao maior.'],
  )
  await game.close()
})

test('A26 M2: prevê “Passa”; tira o pedaço 4; 7 volta; 9; a revisão', async () => {
  const item = momento(26, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Pedaço da diferença, 4, na barra do maior')
  await game.digita(7)
  expect(game.fala()).toBe('7 é a metade da soma; o maior tem 4 a mais que o menor.')
  await game.digita(9)
  await revisa(
    game,
    item,
    'certa',
    [2, 'A soma confere, mas e a diferença? O erro começou antes: procure.'],
    [1, 'Com 11 e 7 a soma dá 18. Tire o pedaço 4 antes de repartir.'],
  )
  await game.close()
})

test('A27 M1: prevê “Dá menos”; o cartão no meio; 10, 8; 24 volta; 21; a revisão', async () => {
  const item = momento(27, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá menos')
  await game.tap('Cartão: 3 usam A e B')
  await game.tap('Região A e B')
  await game.digita(10)
  await game.digita(8)
  await game.digita(24)
  expect(game.fala()).toBe('Os 3 do meio foram contados duas vezes.')
  await game.digita(21)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'certa', [0, falasLinhas[0] ?? ''], [0, falas[0] ?? ''])
  await game.close()
})

test('A27 M2: prevê “Passa”; 5 no meio; 17 volta; 22; a revisão', async () => {
  const item = momento(27, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Região A e B')
  await game.digita(17)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(22)
  const { falasLinhas, falas } = (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao
  await revisa(game, item, 'diferente', [0, falasLinhas[0] ?? ''], [1, falas[1] ?? ''])
  await game.close()
})
