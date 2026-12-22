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

test('I14 M1: prevê “Mais de 9”; as linhas enchem; 19 volta; 20 e 19; o porquê', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 9')
  await game.tap('Símbolo estrela: testar cada moldura')
  expect(game.said.at(-1)).toBe('Estrela com cada moldura. Agora outro símbolo.')
  for (const s of ['lua', 'coração', 'gota']) await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.tap('Par proibido: raio no quadrado')
  expect(game.said.at(-1)).toBe('Esse par é proibido. Ele não entra.')
  await game.tap('Símbolo raio: testar cada moldura')
  await game.digita(19)
  expect(game.fala()).toBe(
    '19 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  )
  await game.digita(20)
  expect(game.fala()).toBe('Isso, 20 pares ao todo. Agora tire o proibido: 20 − 1.')
  await game.digita(19)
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

test('I15 M1: prevê “Bastam”; a 3ª cedo volta; 2 em cada = 10; mais uma; 10 volta; 11', async () => {
  const item = momento(15, 1)
  const game = await mount(item)
  await preve(game, item, 'Bastam')
  // Tocar na peça e depois na caixa: a alternativa ao arrastar.
  await game.tap('Peça')
  expect(game.said.at(-1)).toBe('Agora toque numa caixa.')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 1')
  expect(game.fala()).toBe('Com 3 numa caixa ficou fácil. Espalhe.')
  for (const caixa of ['Caixa 2', 'Caixa 3', 'Caixa 4', 'Caixa 5'])
    for (let k = 0; k < 2; k++) await game.tap(caixa)
  expect(game.fala()).toBe('2 em cada: é o pior caso. Complete o registro: 5 × 2 é quanto?')
  await game.digita(10)
  expect(game.fala()).toBe('10 peças e ainda nenhuma caixa com 3. Ponha mais uma.')
  await game.tap('Caixa 1')
  expect(game.fala()).toBe('Mais uma fez 3 numa caixa! Complete: 10 + 1 é quanto?')
  await game.digita(10)
  expect(game.fala()).toBe('Com 10 dá para não ter 3. Conte a peça a mais.')
  await game.digita(11)
  await explica(
    game,
    item,
    'diferente',
    2,
    'Conta que bate por acaso. O pior caso é 5 × 2, mais 1.',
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

test('I19 M1: prevê “Mais que 9”; tira 9 de cada lado; 26 volta; 8, 4 e 17', async () => {
  const item = momento(19, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 9')
  for (let k = 0; k < 9; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 17')
  }
  expect(game.fala()).toBe(
    'Tirou 9 dos dois lados. Complete o registro: 17 menos 9 é igual a quanto?',
  )
  await game.digita(26)
  expect(game.fala()).toBe('26 é 17 mais 9. Tirar é menos: conte o que ficou do lado do 17.')
  await game.digita(8)
  await game.digita(4)
  await game.digita(17)
  await explica(game, item, 'diferente', 0, '17 ÷ 2 reparte também o 9. Tire o 9: 8 ÷ 2.')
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

test('I22 M1: prevê “Dá menos”; o cartão no meio; 20, 12; 44 volta; 38', async () => {
  const item = momento(22, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá menos')
  await game.tap('Cartão: 6 usam A e B')
  await game.tap('Região A e B')
  expect(game.fala()).toBe('Isso: os 6 ficam no meio. Quantos usam só A? 26 − 6.')
  await game.digita(20)
  await game.digita(12)
  await game.digita(44)
  expect(game.fala()).toBe('Os 6 do meio foram contados duas vezes.')
  await game.digita(38)
  await explica(game, item, 'certa', 0, 'Os 6 usam os dois: estão no meio dos aros.')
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

test('I23 M1: prevê “Mais”; as trocas; 3625; 2243 volta; 5007', async () => {
  const item = momento(23, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(5)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(2)
  await game.digita(6)
  await game.digita(3)
  expect(game.fala()).toBe('3625! Agora confira: some 3625 com o que foi tirado, 1382.')
  await game.digita(2243)
  expect(game.fala()).toBe('Para conferir, some: 3625 mais 1382.')
  await game.digita(5007)
  await explica(
    game,
    item,
    'diferente',
    1,
    'De 0 não se tiram 8. A troca traz 10 da ordem de cima.',
  )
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

test('I24 M1: prevê “Passa”; corta 40 | 3 e 10 | 6; 30 e 240; 418 volta; 688', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 40 e 3')
  await game.tap('Cortar em 10 e 6')
  await game.tap('Retângulo 3 por 10')
  await game.digita(30)
  await game.tap('Retângulo 40 por 6')
  await game.digita(240)
  expect(game.fala()).toBe('As quatro áreas estão prontas. Agora some todas.')
  await game.digita(418)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(688)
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

test('I25 M1: prevê “Mais de 200”; grupos grandes, depois os de 1; 25 volta; 205 e 7', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 200')
  for (let i = 0; i < 2; i++) await game.tap('100 grupos de 8')
  for (let i = 0; i < 5; i++) await game.tap('1 grupo de 8')
  expect(game.fala()).toBe('Sobram 7. Agora o registro: quantos grupos de 8 ao todo?')
  await game.digita(25)
  expect(game.fala()).toBe('Os 2 toques de 100 grupos valem 200. Veja o contador de grupos.')
  await game.digita(205)
  await game.digita(7)
  await explica(game, item, 'certa', 1, '1657 também termina em 7 e sobra 1.')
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

test('I26 M1: prevê “6”; 5 diagonais; 5 volta; 6 triângulos; 1080', async () => {
  const item = momento(26, 1)
  const game = await mount(item)
  await preve(game, item, '6')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  for (const c of [3, 4, 5, 6, 7]) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('5 diagonais! O polígono virou triângulos. Quantos triângulos?')
  await game.digita(5)
  expect(game.fala()).toBe('5 são as diagonais. Conte os triângulos pintados.')
  await game.digita(6)
  await game.digita(1080)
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

test('I29 M1: prevê “Precisa mais”; 5 caixas cheias; 25 volta; sobra 1; 5 volta; 6', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, 'Precisa mais')
  for (let k = 1; k <= 5; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe(
    '5 caixas cheias: 5 × 5 = 25. Quantas peças sobraram? Escreva no registro.',
  )
  await game.digita(25)
  expect(game.fala()).toBe('25 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(1)
  await game.tap('Peça solta')
  expect(game.fala()).toBe('Todas guardadas! Quantas caixas você usou? Escreva no registro.')
  await game.digita(5)
  expect(game.fala()).toBe('A peça que sobrou também precisa de caixa.')
  await game.digita(6)
  await explica(game, item, 'certa', 0, '5 caixas deixam 1 peça fora.')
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

test('I30 M1: prevê “Menos de meio quilo”; 800 volta; 8000 g; os pesos; 7342 volta; 650', async () => {
  const item = momento(30, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de meio quilo')
  await game.digita(800)
  expect(game.fala()).toBe('1 kg são 1000 g. 800 g não chega nem a 1 kg.')
  await game.digita(8000)
  for (let i = 0; i < 6; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 50 gramas:')
  expect(game.fala()).toBe('Chegou em 8000 g! Agora o registro: 8000 − 7350 é quanto?')
  await game.digita(7342)
  expect(game.fala()).toBe('8 está em quilos e 7350 em gramas.')
  await game.digita(650)
  await explica(game, item, 'diferente', 2, '1 kg são 1000 g.')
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

test('I31 M1: prevê “Menos”; até as 9h; 60 volta; 30; o resto; 150 volta; 120', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.tap('+30 min')
  expect(game.said.at(-1)).toBe('Chegou às 9h! Registre: de 8h30 até 9h são quantos minutos?')
  await game.digita(60)
  expect(game.fala()).toBe('60 é uma hora inteira. Conte de 8h30 até 9h.')
  await game.digita(30)
  for (let i = 0; i < 4; i++) await game.tap('+30 min')
  await game.digita(150)
  expect(game.fala()).toBe('150 é o ensaio todo.')
  await game.digita(120)
  await explica(
    game,
    item,
    'diferente',
    1,
    '11h é a hora do fim. A pergunta é quantos minutos passam das 9h.',
  )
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

test('I32 M1: prevê “Não tem”; 2 × 8 e 4 × 4 na lista; 16 volta; 20 e 16; o menor', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'Não tem')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(game.fala()).toBe('Guardou 2 × 8. Tem outro retângulo? Mude as linhas.')
  await game.tap('Uma linha a mais')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(game.fala()).toBe('Todos na lista! Agora meça o contorno de 2 × 8.')
  await game.digita(16)
  expect(game.fala()).toBe('16 são os quadradinhos de dentro. Some os 4 lados: 2 + 8 + 2 + 8.')
  await game.digita(20)
  await game.digita(16)
  await game.tap('4 por 4')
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
