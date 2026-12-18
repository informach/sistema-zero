import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { NR2_AULAS } from '@sistemazero/core/activity-games/explorador/nr2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = NR2_AULAS[aula]?.[m - 1]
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

test('I14 M1: prevê “Mais de 7”; a linha enche; 9 volta; 10 e 9; o porquê', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 7')
  await game.tap('Símbolo estrela: testar cada moldura')
  expect(game.said.at(-1)).toBe('Estrela com cada moldura. Agora outro símbolo.')
  await game.tap('Par proibido: lua no triângulo')
  expect(game.said.at(-1)).toBe('Esse par é proibido. Ele não entra.')
  await game.tap('Símbolo lua: testar cada moldura')
  await game.digita(9)
  expect(game.fala()).toBe(
    '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  )
  await game.digita(10)
  expect(game.fala()).toBe('Isso, 10 pares ao todo. Agora tire o proibido: 10 − 1.')
  await game.digita(9)
  await explica(game, item, 'certa', 1, 'Somar conta as peças, não os pares.')
  await game.close()
})

test('I14 M2: prevê “Não passa”; a tabela 4 × 4; 8 volta; 15; o porquê', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (const s of ['estrela', 'lua', 'coração', 'gota'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(8)
  expect(game.fala()).toBe('4 mais 4 conta as peças, não os pares.')
  await game.digita(15)
  await explica(game, item, 'diferente', 0, 'Só um par é proibido: tira 1.')
  await game.close()
})

test('I15 M1: prevê “Bastam”; a 4ª cedo volta; 3 + 3 = 6; mais uma; 6 volta; 7', async () => {
  const item = momento(15, 1)
  const game = await mount(item)
  await preve(game, item, 'Bastam')
  // Tocar na peça e depois na caixa: a alternativa ao arrastar.
  await game.tap('Peça')
  expect(game.said.at(-1)).toBe('Agora toque numa caixa.')
  for (let k = 0; k < 4; k++) await game.tap('Caixa 1')
  expect(game.fala()).toBe('Com 4 numa caixa ficou fácil. Espalhe.')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 2')
  expect(game.fala()).toBe('3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?')
  await game.digita(6)
  expect(game.fala()).toBe('6 peças e ainda nenhuma caixa com 4. Ponha mais uma.')
  await game.tap('Caixa 1')
  expect(game.fala()).toBe('Mais uma fez 4 numa caixa! Complete: 6 + 1 é quanto?')
  await game.digita(6)
  expect(game.fala()).toBe('Com 6 dá para não ter 4. Conte a peça a mais.')
  await game.digita(7)
  await explica(
    game,
    item,
    'diferente',
    2,
    'Conta que bate por acaso. O pior caso é 3 + 3, mais 1.',
  )
  await game.close()
})

test('I15 M2: prevê “Menos de 14”; 12 no pior caso; a 13ª; 12 volta; 13', async () => {
  const item = momento(15, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos de 14')
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4']) await game.tap(caixa)
  expect(game.fala()).toBe('Todas com 3: é o pior caso. E a próxima peça?')
  await game.tap('Caixa 3')
  await game.digita(12)
  expect(game.fala()).toBe('Com 12 todas ficam com 3.')
  await game.digita(13)
  await explica(game, item, 'certa', 1, 'Par não importa. Importa o pior caso: 3 em cada uma.')
  await game.close()
})

test('I19 M1: prevê “Menos que 6”; tira 6 de cada lado; 22 volta; 10, 5 e 16', async () => {
  const item = momento(19, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 6')
  for (let k = 0; k < 6; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 16')
  }
  expect(game.fala()).toBe(
    'Tirou 6 dos dois lados. Complete o registro: 16 menos 6 é igual a quanto?',
  )
  await game.digita(22)
  expect(game.fala()).toBe('22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.')
  await game.digita(10)
  await game.digita(5)
  await game.digita(16)
  await explica(game, item, 'certa', 0, '16 ÷ 2 reparte também o 6. Tire o 6: 10 ÷ 2.')
  await game.close()
})

test('I19 M2: prevê “Mais”; 6 volta; estrela 8, lua 5 e a pista 3 dá 18', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(6)
  expect(game.fala()).toBe('6 mais 6 dá 12, não 16.')
  await game.digita(8)
  await game.digita(5)
  await game.digita(18)
  await explica(game, item, 'diferente', 1, 'Uma pista só não basta: confira todas.')
  await game.close()
})

test('I22 M1: prevê “Dá menos”; o cartão no meio; 10, 8; 24 volta; 21', async () => {
  const item = momento(22, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá menos')
  await game.tap('Cartão: 3 usam A e B')
  await game.tap('Região A e B')
  expect(game.fala()).toBe('Isso: os 3 ficam no meio. Quantos usam só A? 13 − 3.')
  await game.digita(10)
  await game.digita(8)
  await game.digita(24)
  expect(game.fala()).toBe('Os 3 do meio foram contados duas vezes.')
  await game.digita(21)
  await explica(game, item, 'certa', 0, 'Os 3 usam os dois: estão no meio dos aros.')
  await game.close()
})

test('I22 M2: prevê “Passa”; 5 no meio; 17 volta; 22', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Região A e B')
  await game.digita(17)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(22)
  await explica(game, item, 'diferente', 2, 'Faltou quem usa só A: 15 − 5 = 10.')
  await game.close()
})

test('I23 M1: prevê “Mais”; as trocas; 2250; 494 volta; 4006', async () => {
  const item = momento(23, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(0)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(5)
  await game.digita(2)
  await game.digita(2)
  expect(game.fala()).toBe('2250! Agora confira: some 2250 com o que foi tirado, 1756.')
  await game.digita(494)
  expect(game.fala()).toBe('Para conferir, some: 2250 mais 1756.')
  await game.digita(4006)
  await explica(game, item, 'certa', 1, 'De 0 não se tiram 5. A troca traz 10 da ordem de cima.')
  await game.close()
})

test('I23 M2: prevê “Vai”; 2243 volta; as trocas em cadeia; 1757 e 3005', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai')
  await game.digita(2243)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(1757)
  expect(game.fala()).toBe('1757! Agora confira: some 1757 com 1248.')
  await game.digita(3005)
  await explica(game, item, 'certa', 2, 'Depois da troca, nos milhares ficou 2 − 1 = 1.')
  await game.close()
})

test('I24 M1: prevê “Passa”; corta 20 | 6 e 10 | 5; 60 e 100; 230 volta; 390', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 20 e 6')
  await game.tap('Cortar em 10 e 5')
  await game.tap('Retângulo 6 por 10')
  await game.digita(60)
  await game.tap('Retângulo 20 por 5')
  await game.digita(100)
  expect(game.fala()).toBe('As quatro áreas estão prontas. Agora some todas.')
  await game.digita(230)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(390)
  await explica(game, item, 'certa', 1, 'Somar os lados não dá a área.')
  await game.close()
})

test('I24 M2: prevê “Não passa”; 30 | 4 e 10 | 2; as quatro áreas; 308 volta; 408', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cortar em 10 e 2')
  await game.tap('Cortar em 30 e 4')
  for (const [rotulo, area] of [
    ['Retângulo 30 por 10', 300],
    ['Retângulo 4 por 10', 40],
    ['Retângulo 30 por 2', 60],
    ['Retângulo 4 por 2', 8],
  ] as const) {
    await game.tap(rotulo)
    await game.digita(area)
  }
  await game.digita(308)
  expect(game.fala()).toBe('Faltaram dois retângulos: 30 × 2 e 4 × 10.')
  await game.digita(408)
  await explica(game, item, 'diferente', 2, 'O 2 multiplica o 34 todo: 34 × 2 = 68.')
  await game.close()
})

test('I25 M1: prevê “Mais de 100”; grupos grandes, depois menores; 16 volta; 160 e 5', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 100')
  await game.tap('100 grupos de 7')
  for (let i = 0; i < 6; i++) await game.tap('10 grupos de 7')
  expect(game.fala()).toBe('Sobram 5. Agora o registro: quantos grupos de 7 ao todo?')
  await game.digita(16)
  expect(game.fala()).toBe('Cada toque do meio são 10 grupos. Veja o contador de grupos.')
  await game.digita(160)
  await game.digita(5)
  await explica(game, item, 'certa', 1, '1135 também termina em 5 e sobra 1.')
  await game.close()
})

test('I25 M2: prevê “Pode”; 950 ÷ 6; 158 volta; 2', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('100 grupos de 6')
  for (let i = 0; i < 5; i++) await game.tap('10 grupos de 6')
  for (let i = 0; i < 8; i++) await game.tap('1 grupo de 6')
  await game.digita(158)
  expect(game.fala()).toBe('158 são os grupos. A pergunta é o resto.')
  await game.digita(2)
  await explica(
    game,
    item,
    'diferente',
    2,
    'Somar os algarismos não dá o resto por 6. Os grupos dão.',
  )
  await game.close()
})

test('I26 M1: prevê “7”; 6 diagonais; 6 volta; 7 triângulos; 1260', async () => {
  const item = momento(26, 1)
  const game = await mount(item)
  await preve(game, item, '7')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  for (const c of [3, 4, 5, 6, 7, 8]) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('6 diagonais! O polígono virou triângulos. Quantos triângulos?')
  await game.digita(6)
  expect(game.fala()).toBe('6 são as diagonais. Conte os triângulos pintados.')
  await game.digita(7)
  await game.digita(1260)
  await explica(
    game,
    item,
    'certa',
    2,
    'Isso usa a resposta para achar a resposta. Conte as diagonais.',
  )
  await game.close()
})

test('I26 M2: prevê “Maior”; heptágono; 1260 volta; 900', async () => {
  const item = momento(26, 2)
  const game = await mount(item)
  await preve(game, item, 'Maior')
  for (const c of [3, 4, 5, 6]) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('Pronto! Conte os triângulos. Qual é a soma dos ângulos?')
  await game.digita(1260)
  expect(game.fala()).toBe('1260 é para 9 lados.')
  await game.digita(900)
  await explica(game, item, 'diferente', 1, 'Cada lado a menos tira um triângulo: 180°, não 1.')
  await game.close()
})

test('I29 M1: prevê “Precisa mais”; 6 caixas cheias; 30 volta; sobra 1; 6 volta; 7', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, 'Precisa mais')
  for (let k = 1; k <= 6; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe(
    '6 caixas cheias: 6 × 5 = 30. Quantas peças sobraram? Escreva no registro.',
  )
  await game.digita(30)
  expect(game.fala()).toBe('30 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(1)
  await game.tap('Peça solta')
  expect(game.fala()).toBe('Todas guardadas! Quantas caixas você usou? Escreva no registro.')
  await game.digita(6)
  expect(game.fala()).toBe('A peça que sobrou também precisa de caixa.')
  await game.digita(7)
  await explica(game, item, 'certa', 0, '6 caixas deixam 1 peça fora.')
  await game.close()
})

test('I29 M2: prevê “Fica certinho”; 7 caixas de 6; 7 volta; a caixa 8; 8', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica certinho')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  await game.digita(7)
  expect(game.fala()).toBe('Sobraram 5 peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 8')
  expect(game.fala()).toBe('Todas guardadas! Quantas caixas você usou?')
  await game.digita(8)
  await explica(game, item, 'diferente', 2, 'Esse 2 não vem do problema: veja as peças fora.')
  await game.close()
})

test('I30 M1: prevê “Menos de 1 kg”; 600 volta; 6000 g; os pesos; 5644 volta; 350', async () => {
  const item = momento(30, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 1 kg')
  await game.digita(600)
  expect(game.fala()).toBe('1 kg são 1000 g. 600 g não chega nem a 1 kg.')
  await game.digita(6000)
  for (let i = 0; i < 3; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 50 gramas:')
  expect(game.fala()).toBe('Chegou em 6000 g! Agora o registro: 6000 − 5650 é quanto?')
  await game.digita(5644)
  expect(game.fala()).toBe('6 está em quilos e 5650 em gramas.')
  await game.digita(350)
  await explica(game, item, 'certa', 2, '1 kg são 1000 g.')
  await game.close()
})

test('I30 M2: prevê “Menos”; 3000 g; os pesos; 2997 volta; 525', async () => {
  const item = momento(30, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.digita(3000)
  for (let i = 0; i < 5; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 25 gramas:')
  expect(game.fala()).toBe('Chegou em 3000 g! Quantos gramas ainda cabiam?')
  await game.digita(2997)
  expect(game.fala()).toBe('3 está em quilos e 2475 em gramas.')
  await game.digita(525)
  await explica(game, item, 'diferente', 0, 'Unidades diferentes: passe 3 kg para gramas.')
  await game.close()
})

test('I31 M1: prevê “Menos”; até as 10h; 45 volta; 15; o resto; 90 volta; 75', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.tap('+15 min')
  expect(game.said.at(-1)).toBe('Chegou às 10h! Registre: de 9h45 até 10h são quantos minutos?')
  await game.digita(45)
  expect(game.fala()).toBe('45 é o minuto do começo. Conte de 9h45 até 10h.')
  await game.digita(15)
  for (let i = 0; i < 5; i++) await game.tap('+15 min')
  await game.digita(90)
  expect(game.fala()).toBe('90 é o evento todo.')
  await game.digita(75)
  await explica(game, item, 'diferente', 1, 'Uma hora tem 60 minutos: não existe 10h75.')
  await game.close()
})

test('I31 M2: prevê “Mais”; os pedaços por toque; 10 volta; 90', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  // Toque no próximo pedaço (o que já passou muda de nome), a alternativa ao arrasto.
  for (let i = 0; i < 10; i++) await game.tap('Pedaço de 10 minutos')
  expect(game.fala()).toBe('100 minutos: o filme acabou. Quanto passa das 15h? Use o teclado.')
  await game.digita(10)
  expect(game.fala()).toBe('10 é antes das 15h.')
  await game.digita(90)
  await explica(game, item, 'certa', 2, '100 é o filme todo; a pergunta é o que passa das 15h.')
  await game.close()
})

test('I32 M1: prevê “Não tem”; 2 × 6 e 3 × 4 na lista; 12 volta; 16 e 14; o menor', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'Não tem')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(game.fala()).toBe('Guardou 2 × 6. Tem outro retângulo? Mude as linhas.')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(game.fala()).toBe('Todos na lista! Agora meça o contorno de 2 × 6.')
  await game.digita(12)
  expect(game.fala()).toBe('12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.')
  await game.digita(16)
  await game.digita(14)
  await game.tap('3 por 4')
  await explica(game, item, 'certa', 2, 'Dois testes não bastam: confira todos os retângulos.')
  await game.close()
})

test('I32 M2: prevê “Sim”; a lista toda de 24; 25 volta; 4 × 6', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Guardar')
  for (let i = 0; i < 3; i++) {
    await game.tap('Uma linha a mais')
    await game.tap('Guardar')
  }
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Agora meça o contorno com o teclado.')
  await game.digita(25)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 24 + 1 + 24.')
  for (const n of [50, 28, 22, 20]) await game.digita(n)
  await game.tap('4 por 6')
  await explica(game, item, 'certa', 1, 'O mais comprido tem o maior contorno: 50.')
  await game.close()
})
