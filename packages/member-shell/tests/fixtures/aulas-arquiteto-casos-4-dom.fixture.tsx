import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_ARQUITETO } from '@sistemazero/core/activity-games/aulas-arquiteto'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_ARQUITETO[aula]?.[m - 1]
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

/*
 * O módulo 4 da Matemática do Arquiteto (aulas 17 a 22), como o curso usa (`AULAS_ARQUITETO`, com o
 * caso próprio de `qa4-casos.ts`): cada momento jogado só com toques, da previsão à revisão.
 */
const DADOS = 'Esta está certa: são os dados do problema.'
const REGRA = 'Esta está certa: é a regra, como está escrita.'
const falasDa = (item: AulaFaiscaMomento) =>
  (
    item.solution as unknown as {
      revisao: { falasLinhas: readonly string[]; falas: readonly string[] }
    }
  ).revisao

/** Põe o separador `s` (1 ou 2) na posição `p` (1, 2, …) tocando um e depois a outra. */
async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}

test('A17 M1: prevê “10, um por lado”; 7 diagonais; 10 volta; 8; 1800 volta; 1440; a revisão', async () => {
  const item = momento(17, 1)
  const game = await mount(item)
  await preve(game, item, '10, um por lado')
  for (let c = 3; c <= 9; c++) await game.tap(`Canto ${c}`)
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(8)
  await game.digita(10)
  expect(game.fala()).toBe('10 são os lados. Conte os triângulos pintados.')
  await game.digita(8)
  await game.digita(1800)
  expect(game.fala()).toBe(
    '10 × 180 conta um triângulo por lado. Use os triângulos que você contou.',
  )
  await game.digita(1440)
  await revisa(
    game,
    item,
    'diferente',
    [0, 'Esta está certa: é o decágono do problema.'],
    [1, 'Medir parece, mas não prova. Os triângulos provam.'],
  )
  await game.close()
})

test('A17 M2: prevê “Mais 180°”; o undecágono; 1440 volta; 1620; a revisão', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais 180°')
  for (const c of [10, 3, 4, 5, 6, 7, 8, 9]) await game.tap(`Canto ${c}`)
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(9)
  await game.digita(1440)
  expect(game.fala()).toBe(
    '1440 é a soma do decágono, ou 8 diagonais × 180. Conte os triângulos pintados.',
  )
  await game.digita(1620)
  await revisa(
    game,
    item,
    'certa',
    [1, 'Esta está certa: cada lado e o centro formam um triângulo.'],
    [2, 'Um lado a mais soma 180°: 1440 + 180 = 1620, e não 1980.'],
  )
  await game.close()
})

test('A18 M1: prevê “3 vezes”; duas camadas; 84; três despejos; 14 volta; 28; a revisão', async () => {
  const item = momento(18, 1)
  const game = await mount(item)
  await preve(game, item, '3 vezes')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.digita(44)
  expect(game.fala()).toBe(
    '42 + 2 soma a base com a altura. A altura conta camadas: cada camada tem 42.',
  )
  await game.digita(84)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(14)
  expect(game.fala()).toBe('14 é um terço da base: a altura ficou de fora.')
  await game.digita(28)
  await revisa(
    game,
    item,
    'certa',
    [0, DADOS],
    [1, 'Parecer não prova. No brinquedo, foram 3 pirâmides para encher o prisma.'],
  )
  await game.close()
})

test('A18 M2: prevê “Ganha 39”; base 81; 162 volta; 54; a revisão', async () => {
  const item = momento(18, 2)
  const game = await mount(item)
  await preve(game, item, 'Ganha 39')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(162)
  expect(game.fala()).toBe('162 é o prisma inteiro. A pirâmide enche só uma parte dele.')
  await game.digita(54)
  await revisa(
    game,
    item,
    'diferente',
    [1, 'Esta está certa: 3 pirâmides enchem o prisma.'],
    [0, 'Somar 2 não é usar a altura. O prisma tem 2 camadas de 81: 81 × 2.'],
  )
  await game.close()
})

test('A19 M1: prevê “9”; as 6 filas; 12 volta sem a conta pronta; 6; a revisão', async () => {
  const item = momento(19, 1)
  const game = await mount(item)
  await preve(game, item, '9')
  for (const [a, b] of [
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
    [3, 4],
  ] as const) {
    await poe(game, 1, a)
    await poe(game, 2, b)
  }
  expect(game.container.textContent).toContain('Lista: 6 filas')
  await game.digita(12)
  expect(game.fala()).toBe(
    '12 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.',
  )
  await game.digita(6)
  await revisa(
    game,
    item,
    'diferente',
    [0, 'Esta está certa: é o que o problema diz.'],
    [1, 'Os objetos são iguais: 1 na caixa 1 e 1 na caixa 2 é uma fila só, não duas.'],
  )
  await game.close()
})

test('A19 M2: prevê “Mais que dobram”; uma fila; 20 volta sem a conta pronta; 15; a revisão', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que dobram')
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  expect(game.fala()).toBe('Esta fila é a distribuição 1, 2, 1. Quantas filas diferentes existem?')
  await game.digita(20)
  expect(game.fala()).toBe(
    'Cada fila é uma escolha de 2 posições, entre as 6, para os separadores. Trocar os dois não faz fila nova.',
  )
  await game.digita(15)
  await revisa(
    game,
    item,
    'certa',
    [1, 'Esta está certa: 3 caixas pedem 2 separadores, e 4 + 2 = 6.'],
    [1, 'Vale em qualquer caixa: a fila 0, 0, 4 também é uma distribuição.'],
  )
  await game.close()
})

test('A20 M1: prevê “Menos prováveis”; 3/4 volta; 3/7; tira uma A; 3/7 volta; 2/6; 1/7; a revisão', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos prováveis')
  await game.fracao(3, 4)
  expect(game.fala()).toBe('O total são todas as peças, A e B juntas.')
  await game.fracao(3, 7)
  await game.tap('Peça A')
  expect(game.state().play).toMatchObject({ tirada: 1 })
  await game.fracao(3, 7)
  expect(game.fala()).toBe('A A que saiu não voltou: conte de novo as peças da urna.')
  await game.fracao(2, 6)
  await game.fracao(1, 7)
  const { falasLinhas, falas } = falasDa(item)
  await revisa(game, item, 'certa', [1, falasLinhas[1] ?? ''], [2, falas[2] ?? ''])
  await game.close()
})

test('A20 M2: prevê “É 1/4”; tira uma A; 4/9; 1/4 volta; 2/9; a revisão', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'É 1/4')
  await game.tap('Tirar uma A da urna')
  await game.fracao(4, 9)
  await game.fracao(1, 4)
  expect(game.fala()).toBe('Na 2ª retirada não é mais metade: a urna mudou.')
  await game.fracao(2, 9)
  const { falasLinhas, falas } = falasDa(item)
  await revisa(game, item, 'diferente', [0, falasLinhas[0] ?? ''], [1, falas[1] ?? ''])
  await game.close()
})

test('A21 M1: prevê “Não diz”; todo círculo é liso; listrado volta; o desenho liso; a revisão', async () => {
  const item = momento(21, 1)
  const game = await mount(item)
  await preve(game, item, 'Não diz')
  await game.tap('A regra: todo círculo é liso')
  await game.tap('O cartão')
  await game.tap('listrado')
  expect(game.fala()).toBe('Listrado não pode: a regra vale para todo círculo.')
  await game.tap('liso')
  await game.tap('Desenho liso')
  await game.tap('Lacuna do registro')
  await revisa(
    game,
    item,
    'certa',
    [1, 'Esta está certa: o contorno é de círculo.'],
    [2, 'O cartão estava virado: quem garante é a regra.'],
  )
  await game.close()
})

test('A21 M2: prevê “Precisa”; todo quadrado é listrado; o triângulo listrado abre a revisão', async () => {
  const item = momento(21, 2)
  const game = await mount(item)
  await preve(game, item, 'Precisa')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('quadrado', 'liso')
  expect(game.fala()).toBe('Quebra a regra: todo quadrado é listrado.')
  await fazer('quadrado', 'listrado')
  await fazer('triângulo', 'listrado')
  expect(game.has('Sim')).toBe(false)
  await revisa(
    game,
    item,
    'diferente',
    [0, REGRA],
    [1, 'Também não: os quadrados são listrados. Isso troca um erro por outro.'],
  )
  await game.close()
})

test('A22 M1: prevê “Dá”; começa em 11; 5 volta; sobra 1 e 1; a revisão', async () => {
  const item = momento(22, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (const jogada of ['Tira 2 peças', 'Tira 2 peças', 'Põe 2 peças', 'Tira 2 peças'])
    await game.tap(jogada)
  expect(game.fala()).toBe(
    'Olhe o histórico: todos são ímpares! E 6 é par. Registro: 11 em pares, sobra quanto?',
  )
  await game.digita(5)
  expect(game.fala()).toBe('5 são os pares. A sobra é a peça sem par.')
  await game.digita(1)
  await game.digita(1)
  await revisa(
    game,
    item,
    'diferente',
    [1, 'Esta está certa: 11 − 6 = 5.'],
    [2, 'Quase não serve. Com −2, depois do 7 vem o 5: o 6 fica de fora.'],
  )
  await game.close()
})

test('A22 M2: prevê “Não dá”; 3 passes; o a passou por 6; 44 volta; 15 e 16; a revisão', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  expect(game.fala()).toBe(
    'O a passou por 6, mas o b estava em 9, não em 10. Some a 1ª dupla: 4 + 11.',
  )
  await game.digita(44)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 4 mais 11.')
  await game.digita(15)
  await game.digita(16)
  await revisa(
    game,
    item,
    'certa',
    [0, 'Esta está certa: é a regra da jogada.'],
    [0, 'Não pode: cada jogada faz a + 1 e b − 1 ao mesmo tempo.'],
  )
  await game.close()
})
