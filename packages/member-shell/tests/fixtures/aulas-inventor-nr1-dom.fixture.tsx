import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { areaFalaTirou } from '@sistemazero/core/activity-games/explorador/k2'
import { NR1_AULAS } from '@sistemazero/core/activity-games/explorador/nr1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = NR1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque: Readonly<{ pergunta: string; itens: readonly string[] }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  previsao: number
  porque: Readonly<{ certo: number; falas: readonly string[] }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e do “Por quê?”). Como o palco: o que decide (`onDecide`, ou uma mudança que
 * `faiscaGameDecides` reconhece) guarda a jogada e o servidor confere; as marcas voltam para a
 * tela e passar trava o jogo.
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
  /** Uma tecla do teclado de toque (dentro do “Teclado de números”). */
  const tecla = async (nome: string) => {
    const teclado = container.querySelector('[aria-label="Teclado de números"]') ?? undefined
    if (!teclado) throw new Error(`Teclado ausente (tecla ${nome})`)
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
    tecla,
    digita,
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
 * Depois do brinquedo certo: o “Por quê?” abre (com a comparação da previsão); o cartão errado
 * fica marcado e o Zappy diz o porquê dele; o certo passa com a festa.
 */
async function explica(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  errado: number,
  falaErrada: string,
) {
  const { porque } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(porque.pergunta)
  const painel = game.el(porque.pergunta)
  expect(painel).not.toBeNull()
  expect(painel?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const cartao = (indice: number) =>
    game
      .buttons(game.el(porque.pergunta) ?? undefined)
      .find((botao) => botao.textContent === `${'ABC'[indice]}${porque.itens[indice]}`)
  expect(errado).not.toBe(solucao.porque.certo)
  await game.press(cartao(errado), `cartão ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(cartao(errado)?.classList).toContain('fg-wrong')
  expect(cartao(errado)?.getAttribute('aria-pressed')).toBe('true')
  await game.press(cartao(solucao.porque.certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(solucao.porque.certo)?.disabled).toBe(true)
}

test('I01 M1: prevê “Não passa”; o 4 na centena volta; 840; 12 volta; o porquê', async () => {
  const item = momento(1, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cartão 4')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  expect(game.el('Casa das centenas')?.classList).toContain('fg-wrong')
  await game.tap('Cartão 8')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 4')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(12)
  expect(game.fala()).toBe('8 + 4 + 0 soma os algarismos. Cada um vale pela casa: 800, 40 e 0.')
  await game.digita(840)
  await explica(
    game,
    item,
    'diferente',
    0,
    'Somar dá 12 em qualquer ordem. O que muda é a casa de cada cartão.',
  )
  await game.close()
})

test('I01 M2: prevê “Fica maior”; 807 volta; 870; o porquê', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica maior')
  await game.tap('Cartão 8')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 7')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '807 não é o maior. A dezena vale mais que a unidade: o 7 rende mais nas dezenas.',
  )
  await game.tap('Cartão 7')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await explica(game, item, 'certa', 0, 'Os dois têm três algarismos: 8, 7 e 0.')
  await game.close()
})

test('I02 M1: prevê “Mais que 9”; metade; o terço do resto; 6 volta; sobram 6; o porquê', async () => {
  const item = momento(2, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 9')
  await game.tap('Cortar depois da peça 9')
  await game.tap('Parte de 9 peças', 1)
  expect(game.state().play).toMatchObject({ corte: 9, metade: 'direita' })
  await game.digita(9)
  await game.tap('Cortar depois da peça 3')
  await game.tap('Cortar depois da peça 6')
  await game.tap('Parte de 3 peças')
  await game.digita(6)
  expect(game.fala()).toBe('6 é o terço de 18. O inteiro agora é o resto: 9.')
  await game.digita(3)
  await game.digita(9)
  expect(game.fala()).toBe('Falta tirar o terço que você usou.')
  await game.digita(6)
  await explica(game, item, 'diferente', 0, 'Um terço de 18 seria 6. Aqui o terço é do resto.')
  await game.close()
})

test('I02 M2: prevê “Sim, um terço”; ÷ 2 e ÷ 3; 4 volta; 2; o porquê', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim, um terço')
  expect(game.has('Cortar depois da peça')).toBe(false)
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 3 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 1 peça')
  await game.digita(4)
  expect(game.fala()).toBe('O terço é do resto, 3 peças, não das 6.')
  await game.digita(2)
  await explica(game, item, 'certa', 1, 'O terço usado é do resto, 3 peças: é 1, não 2.')
  await game.close()
})

test('I03 M1: prevê “Volta a 800”; 80 volta; 160, 960; nova barra; 200 volta; 240, 720', async () => {
  const item = momento(3, 1)
  const game = await mount(item)
  await preve(game, item, 'Volta a 800')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.digita(80)
  expect(game.fala()).toBe('80 é 10%, uma coluna só. 20% são duas colunas.')
  await game.digita(160)
  await game.digita(960)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(200)
  expect(game.fala()).toBe('Os 25% são do novo valor, 960.')
  await game.digita(240)
  await game.digita(720)
  await explica(game, item, 'diferente', 0, 'Se anulassem, voltaria a 800. Deu 720.')
  await game.close()
})

test('I03 M2: prevê “Volta a 600”; aumenta 30%, nova barra, um quarto; 780 e 630 voltam; 585', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Volta a 600')
  for (let k = 0; k < 3; k++) await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(780)
  expect(game.fala()).toBe('Esse é depois do aumento. Falta tirar 25%.')
  await game.digita(630)
  expect(game.fala()).toBe('Não se subtraem: os 25% são de 780, não de 600.')
  await game.digita(585)
  await explica(
    game,
    item,
    'diferente',
    0,
    'Porcentagens de bases diferentes não se subtraem: 25% de 780 é 195.',
  )
  await game.close()
})

test('I04 M1: prevê “Menos de 100 m”; a régua; a carta 4 volta; 24000 cm; 2400 volta; 240', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 100 m')
  await game.tap('Régua em centímetros')
  await game.tap('4')
  expect(game.fala()).toBe('O segmento termina antes do 4. Olhe na régua.')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  expect(game.has('De verdade: 24000 cm')).toBe(true)
  await game.digita(24000)
  await game.digita(2400)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(240)
  await explica(
    game,
    item,
    'diferente',
    2,
    'Tirar um zero divide por 10. Para metros, divida por 100.',
  )
  await game.close()
})

test('I04 M2: prevê “Fica 8 vezes menor”; 1 : 1000; a carta 2 volta; 3000 e 300 voltam; 30', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica 8 vezes menor')
  await game.tap('Régua em centímetros')
  await game.tap('2')
  expect(game.fala()).toBe('O segmento passa do 2. Olhe na régua onde ele termina.')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(3000)
  expect(game.fala()).toBe('Isso está em centímetros. A pergunta pede metros.')
  await game.digita(300)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(30)
  await explica(game, item, 'certa', 0, 'O segmento continua com 3 cm. Mudou a escala.')
  await game.close()
})

test('I09 M1: prevê “Meio”; o bloco; 17 blocos; 3 volta; 1; o círculo volta; a estrela', async () => {
  const item = momento(9, 1)
  const game = await mount(item)
  await preve(game, item, 'Meio')
  await game.tap('Posição 1: estrela')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: quadrado')
  for (let k = 0; k < 17; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  expect(game.state().play).toMatchObject({ blocos: 17, parou: true })
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 54.')
  await game.digita(1)
  expect(game.fala()).toBe('Sobra 1: o 52. Qual símbolo fica no 52?')
  await game.tap('círculo')
  expect(game.fala()).toBe('Sobra 1: é o 1º do bloco.')
  await game.tap('estrela')
  await explica(game, item, 'diferente', 0, 'Par ou ímpar não decide: o bloco tem 3 símbolos.')
  await game.close()
})

test('I09 M2: prevê “Não”; 19 blocos; estrela e círculo voltam; o quadrado', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Não')
  for (let k = 0; k < 19; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('estrela')
  expect(game.fala()).toBe('Sobra zero: a posição 57 fecha o 19º bloco.')
  await game.tap('círculo')
  expect(game.fala()).toBe('Círculo fica no meio do bloco.')
  await game.tap('quadrado')
  await explica(game, item, 'diferente', 1, 'Resto zero quer dizer bloco completo: cai no último.')
  await game.close()
})

test('I11 M1: prevê “5, um por lado”; o lado não; 2 diagonais; 2 volta; 3; 900 volta; 540', async () => {
  const item = momento(11, 1)
  const game = await mount(item)
  await preve(game, item, '5, um por lado')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  await game.tap('Canto 3')
  expect(game.said.at(-1)).toBe('1 diagonal. Tem mais?')
  await game.tap('Canto 4')
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(3)
  await game.digita(2)
  expect(game.fala()).toBe('2 são as diagonais. Conte os triângulos pintados.')
  await game.digita(3)
  await game.digita(900)
  expect(game.fala()).toBe('5 × 180 conta um triângulo por lado; de um canto saem 3.')
  await game.digita(540)
  await explica(game, item, 'diferente', 0, '5 × 180 = 900. De um canto só saem 3 triângulos.')
  await game.close()
})

test('I11 M2: prevê “Mais 180°”; o hexágono, 3 diagonais; 1080 volta; 720', async () => {
  const item = momento(11, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais 180°')
  for (const c of [5, 3, 4]) await game.tap(`Canto ${c}`)
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(4)
  await game.digita(1080)
  expect(game.fala()).toBe('6 × 180 conta um por lado. De um canto saem 4 triângulos.')
  await game.digita(720)
  await explica(game, item, 'certa', 0, 'Lado não tem ângulo. Os ângulos estão nos cantos.')
  await game.close()
})

test('I12 M1: prevê “Diminui também”; 56; tira o pedaço; o contorno fica 30; 30 volta; 47', async () => {
  const item = momento(12, 1)
  const game = await mount(item)
  await preve(game, item, 'Diminui também')
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 30')
  await game.tap('O pedaço de 3 por 3')
  expect(game.said.at(-1)).toBe('Primeiro a área toda: complete 7 × 8 no registro.')
  await game.digita(15)
  expect(game.fala()).toBe('7 mais 8 não conta os quadradinhos. São 7 linhas de 8.')
  await game.digita(56)
  await game.tap('O pedaço de 3 por 3')
  expect(game.state().play).toMatchObject({ tirou: true })
  expect(game.said.at(-1)).toBe(areaFalaTirou(item.config as never))
  expect(game.said.at(-1)).toContain('Olhe o contorno: ainda 30.')
  // Tirar o pedaço do canto: a área cai, o contorno fica.
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 30')
  await game.digita(30)
  expect(game.fala()).toBe('30 é o contorno. A área conta os quadradinhos.')
  expect(game.marks().has('contorno')).toBe(true)
  await game.digita(47)
  await explica(game, item, 'diferente', 0, 'Área conta quadradinhos; contorno mede a borda.')
  await game.close()
})

test('I12 M2: prevê “Acima”; tira o pedaço; o contorno 32; 32 volta; 52', async () => {
  const item = momento(12, 2)
  const game = await mount(item)
  await preve(game, item, 'Acima')
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 32')
  await game.tap('Fora do retângulo')
  expect(game.said.at(-1)).toBe(areaFalaTirou(item.config as never))
  expect(game.el('Contorno')?.getAttribute('aria-label')).toBe('Contorno: 32')
  await game.digita(32)
  expect(game.fala()).toBe('32 é o contorno. A área conta os quadradinhos.')
  await game.digita(52)
  await explica(game, item, 'certa', 1, '32 é o contorno. A área conta os quadradinhos.')
  await game.close()
})

test('I17 M1: prevê “Não diz”; a regra, o cartão; listrado volta; o desenho liso', async () => {
  const item = momento(17, 1)
  const game = await mount(item)
  await preve(game, item, 'Não diz')
  await game.tap('A regra: todo quadrado é liso')
  await game.tap('O cartão')
  await game.tap('listrado')
  expect(game.fala()).toBe('Listrado não pode: a regra vale para todo quadrado.')
  await game.tap('liso')
  await game.tap('Desenho liso')
  await game.tap('Lacuna do registro')
  expect(game.state().play).toMatchObject({ conclusao: 'liso', desenho: 'liso' })
  await explica(game, item, 'certa', 1, 'Maioria não garante. A regra sobre todo quadrado garante.')
  await game.close()
})

test('I17 M2: prevê “Não precisa”; os cartões; sem Sim/Não: a resposta vem pela razão', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'Não precisa')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('círculo', 'liso')
  expect(game.fala()).toBe('Quebra a regra: todo círculo é listrado.')
  await fazer('círculo', 'listrado')
  await fazer('quadrado', 'liso')
  expect(game.has('Sim')).toBe(false)
  await fazer('triângulo', 'listrado')
  // O contraexemplo está na tabela: sem “Sim”/“Não”, o “Por quê?” decide.
  expect(game.has('Sim')).toBe(false)
  expect(game.has('Não')).toBe(false)
  await explica(game, item, 'certa', 0, 'A regra é ao contrário: todo círculo é listrado.')
  await game.close()
})

test('I20 M1: prevê “Sim, um deles”; o 13 no meio volta; em ordem; 9 volta; 8, 8', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Sim, um deles')
  expect(game.container.textContent).not.toMatch(/em ordem:\s*6,.*?, 13/)
  await game.tap('Barra 13')
  await game.tap('Lugar: meio')
  expect(game.fala()).toBe('Essa é maior que a do lado. Ela vai mais para a direita.')
  expect(game.el('Barra 13')?.classList).toContain('fg-wrong')
  await game.tap('Barra 13')
  await game.tap('Lugar: maior')
  await game.tap('Barra 6')
  expect(game.container.textContent).not.toMatch(/em ordem:\s*6,.*?, 13/)
  await game.tap('Lugar: menor')
  expect(game.container.textContent).toMatch(/em ordem:\s*6,.*?, 13/)
  await game.digita(9)
  expect(game.fala()).toBe('Olhe as barras em ordem: qual fica entre o 6 e o 13?')
  await game.digita(8)
  await game.digita(9)
  expect(game.fala()).toBe('9 é a média, a conta dividida. A mediana é a do meio, em ordem.')
  await game.digita(8)
  expect(game.state().play).toMatchObject({ registro: [8, 8] })
  await explica(game, item, 'certa', 1, '9 é a média. A mediana é o valor do meio.')
  await game.close()
})

test('I20 M2: prevê “A mediana”; o 13 vira 31; 15 volta; 8; 45 volta; 15', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'A mediana')
  expect(game.has('Barra 13')).toBe(true)
  await game.tap('O 13 virou 31')
  expect(game.state().play).toMatchObject({ mudou: true })
  expect(game.has('Barra 13')).toBe(false)
  expect(game.has('Barra 31')).toBe(true)
  expect(game.container.textContent).toContain('era 13')
  await game.tap('O 13 virou 31')
  expect(game.said.at(-1)).toBe('O 13 já virou 31. Agora complete o registro.')
  await game.digita(15)
  expect(game.fala()).toBe('15 é a média, a conta dividida. A mediana é a barra do meio.')
  await game.digita(8)
  await game.digita(45)
  expect(game.fala()).toBe('45 é a soma. Reparta em 3.')
  await game.digita(15)
  expect(game.state().play).toMatchObject({ mudou: true, registro: [8, 15] })
  await explica(game, item, 'diferente', 0, '31 é muito maior: a média foi de 9 para 15.')
  await game.close()
})
