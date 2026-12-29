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
import { QR3_AULAS } from '@sistemazero/core/activity-games/explorador/qr3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = QR3_AULAS[aula]?.[m - 1]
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
 * botões da previsão, das linhas e das correções). Como o palco: o que decide (`onDecide`, ou uma
 * mudança que `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a
 * conferência do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa treme
 * e o Zappy diz por que ela está certa; a linha errada fica riscada e aparecem os 3 cartões de
 * correção; o cartão errado fica marcado e o Zappy diz o porquê dele; o certo passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  linhaCerta: number,
  falaLinha: string,
  correcaoErrada: number,
  porque: string,
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_REVISAO_PEDIDO)
  const painel = () => game.el(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(revisao.titulo)
  expect(painel()?.textContent).toContain('Toque na linha que tem o erro.')
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const linha = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${indice + 1}${revisao.linhas[indice]}`)
  const cartao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${revisao.itens[indice]}`)
  expect(revisao.linhas.every((_, indice) => linha(indice))).toBe(true)
  expect(cartao(0)).toBeUndefined()

  // Uma linha certa: o Zappy diz por que ela está certa, e a revisão continua.
  expect(linhaCerta).not.toBe(solucao.revisao.errada)
  await game.press(linha(linhaCerta), `linha ${linhaCerta + 1}`)
  expect(game.fala()).toBe(falaLinha)
  expect(game.passou()).toBe(false)
  expect(linha(linhaCerta)?.classList).toContain('fg-wrong')
  expect(linha(linhaCerta)?.getAttribute('aria-pressed')).toBe('true')
  expect(cartao(0)).toBeUndefined()

  // A linha errada: fica riscada, as linhas travam e aparecem os 3 cartões.
  const errada = solucao.revisao.errada
  await game.press(linha(errada), `linha ${errada + 1} (errada)`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(game.passou()).toBe(false)
  expect(painel()?.textContent).toContain(revisao.pergunta)
  const texto = linha(errada)?.querySelector<HTMLElement>('span:last-child')
  expect(texto?.style.textDecorationLine).toContain('line-through')
  expect(linha(errada)?.disabled).toBe(true)
  expect(linha(linhaCerta)?.disabled).toBe(true)
  expect([0, 1, 2].every((indice) => cartao(indice))).toBe(true)

  // Uma correção errada: o cartão fica marcado e o Zappy diz o porquê.
  expect(correcaoErrada).not.toBe(solucao.revisao.certo)
  await game.press(cartao(correcaoErrada), `correção ${correcaoErrada}`)
  expect(game.fala()).toBe(porque)
  expect(game.passou()).toBe(false)
  expect(cartao(correcaoErrada)?.classList).toContain('fg-wrong')
  expect(cartao(correcaoErrada)?.getAttribute('aria-pressed')).toBe('true')

  // A certa passa com a festa.
  await game.press(cartao(solucao.revisao.certo), 'correção certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(solucao.revisao.certo)?.disabled).toBe(true)
}

test('A29 M1: prevê “O × 2”; o × 2 antes treme; 22 volta; 12, 6 e 17; a revisão', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, 'O × 2')
  expect(game.el('Tabela de estados')?.textContent).toBe('entrada?depois do × 2?saída17')
  await game.tap('Desfazer × 2')
  expect(game.said.at(-1)).toBe('Desfaça do fim para o começo: o último passo foi + 5.')
  await game.tap('Desfazer + 5')
  expect(game.fala()).toBe('Desfazer o + 5 é tirar 5. Quanto é 17 − 5?')
  await game.digita(22)
  expect(game.fala()).toBe('Desfazer o + 5 é tirar 5, não somar.')
  await game.digita(12)
  expect(game.fala()).toBe('Isso: antes do + 5 era 12. Agora desfaça o × 2.')
  await game.tap('Desfazer × 2')
  await game.digita(6)
  expect(game.fala()).toBe(
    'A entrada é 6? Confira: rode a máquina para a frente. 6 × 2 + 5 é quanto?',
  )
  await game.digita(17)
  await revisa(
    game,
    item,
    'diferente',
    3,
    'A resposta vem do erro de antes. Confira: 11 × 2 + 5 = 27, não 17.',
    2,
    'Dividir desfaz uma multiplicação. A máquina somou 5: o contrário é tirar 5.',
  )
  await game.close()
})

test('A29 M2: prevê “Muda”; desfaz os dois; 10 volta; 8; a revisão', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'Muda: agora é o × 3')
  await game.tap('Desfazer + 3')
  expect(game.said.at(-1)).toBe('Desfaça do fim para o começo: o último passo foi × 3.')
  await game.tap('Desfazer × 3')
  expect(game.fala()).toBe('O × 3 foi desfeito. Guarde o resultado de cabeça e desfaça o + 3.')
  await game.tap('Desfazer + 3')
  await game.digita(10)
  expect(game.fala()).toBe('Confira: (10 + 3) × 3 = 39. O último passo foi × 3.')
  await game.digita(8)
  expect(game.el('Tabela de estados')?.textContent).toBe('entrada8depois do + 311saída33')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são os passos e a saída da máquina.',
    0,
    '8 × 3 + 3 dá 27 mesmo. O problema é a ordem dos passos.',
  )
  await game.close()
})

test('A30 M1: prevê “Passa”; 36 volta; 45 e 15; a peça que estoura volta; a grade; a revisão', async () => {
  const item = momento(30, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.digita(36)
  expect(game.fala()).toBe('Faltou o 9.')
  await game.digita(45)
  await game.digita(15)
  expect(game.fala()).toBe(
    'Isso: cada linha soma 15. Complete a grade: toque numa peça e depois numa casa.',
  )
  await game.tap('Peça 9')
  await game.tap('Casa 2')
  expect(game.fala()).toBe('Essa linha passou de 15.')
  for (const [peca, casa] of [
    ['Peça 7', 'Casa 2'],
    ['Peça 9', 'Casa 4'],
    ['Peça 1', 'Casa 6'],
    ['Peça 3', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: 1 + 2 + … + 9 = 45.',
    0,
    '45 é a soma das 3 linhas juntas. Cada linha leva uma parte.',
  )
  await game.close()
})

test('A30 M2: prevê “1”; 15 volta; 18; a grade de 2 a 10; a revisão', async () => {
  const item = momento(30, 2)
  const game = await mount(item)
  await preve(game, item, '1')
  await game.digita(15)
  expect(game.fala()).toBe('Os números agora vão de 2 a 10: a soma de todos é 54.')
  await game.digita(18)
  for (const [peca, casa] of [
    ['Peça 8', 'Casa 2'],
    ['Peça 5', 'Casa 7'],
    ['Peça 2', 'Casa 6'],
    ['Peça 10', 'Casa 4'],
    ['Peça 4', 'Casa 8'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await revisa(
    game,
    item,
    'diferente',
    2,
    'O 15 está certo, mas o + 1 veio do erro de antes.',
    2,
    'Os números ficaram maiores, então a soma cresce. Some todos: 54.',
  )
  await game.close()
})

test('A31 M1: prevê “7”; 6 diagonais; 6 volta; 7 triângulos; 1260; a revisão', async () => {
  const item = momento(31, 1)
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
  await revisa(
    game,
    item,
    'certa',
    2,
    'Cada triângulo tem 180° mesmo, mas o 9 veio do erro de antes.',
    2,
    'Todo triângulo tem 180°. O que muda é quantos triângulos cabem.',
  )
  await game.close()
})

test('A31 M2: prevê “Maior”; heptágono; 1260 volta; 900; a revisão', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, 'Maior')
  for (const c of [3, 4, 5, 6]) await game.tap(`Canto ${c}`)
  await game.digita(1260)
  expect(game.fala()).toBe('1260 é para 9 lados.')
  await game.digita(900)
  await revisa(
    game,
    item,
    'diferente',
    3,
    'A resposta vem do erro de antes. Procure onde ele começou.',
    1,
    'Cada lado a menos tira um triângulo inteiro, e um triângulo tem 180°.',
  )
  await game.close()
})

test('A32 M1: prevê “Precisa mais”; 6 caixas; sobra 1; 6 volta; 7; a revisão', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'Precisa mais')
  for (let k = 1; k <= 6; k++) await game.tap(`Caixa ${k}`)
  await game.digita(30)
  expect(game.fala()).toBe('30 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(1)
  await game.tap('Peça solta')
  await game.digita(6)
  expect(game.fala()).toBe('A peça que sobrou também precisa de caixa.')
  await game.digita(7)
  await revisa(
    game,
    item,
    'certa',
    3,
    'A resposta vem do erro de antes. Procure onde ele começou.',
    0,
    'Uma caixa cheia já tem 5: não cabe mais nada.',
  )
  await game.close()
})

test('A32 M2: prevê “Fica certinho”; 7 caixas; 7 volta; a caixa 8; 8; a revisão', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica certinho')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  await game.digita(7)
  expect(game.fala()).toBe('Sobraram 5 peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 8')
  await game.digita(8)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os dados do problema.',
    2,
    '5 são as peças que sobram. Numa caixa cabem 6, então basta uma.',
  )
  await game.close()
})

test('A33 M1: prevê “Menos de 1 kg”; 600 volta; 6000; os pesos; 5644 volta; 350; a revisão', async () => {
  const item = momento(33, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 1 kg')
  await game.digita(600)
  expect(game.fala()).toBe('1 kg são 1000 g. 600 g não chega nem a 1 kg.')
  await game.digita(6000)
  for (let i = 0; i < 3; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 50 gramas:')
  await game.digita(5644)
  expect(game.fala()).toBe('6 está em quilos e 5650 em gramas.')
  await game.digita(350)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são os dados da caixa.',
    2,
    '1 kg são 1000 g: 5650 g é pouco mais de 5 kg.',
  )
  await game.close()
})

test('A33 M2: prevê “Menos que antes”; 3000; os pesos; 2997 volta; 525; a revisão', async () => {
  const item = momento(33, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que antes')
  await game.digita(3000)
  for (let i = 0; i < 5; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 25 gramas:')
  await game.digita(2997)
  expect(game.fala()).toBe('3 está em quilos e 2475 em gramas.')
  await game.digita(525)
  await revisa(
    game,
    item,
    'diferente',
    1,
    'Esta está certa: 1 kg são 1000 g.',
    0,
    'Somar passaria do limite. Quanto falta é uma subtração.',
  )
  await game.close()
})

test('A34 M1: prevê “Menos”; até as 10h; 45 volta; 15; 75; a revisão', async () => {
  const item = momento(34, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.tap('+15 min')
  await game.digita(45)
  expect(game.fala()).toBe('45 é o minuto do começo. Conte de 9h45 até 10h.')
  await game.digita(15)
  for (let i = 0; i < 5; i++) await game.tap('+15 min')
  await game.digita(75)
  await revisa(
    game,
    item,
    'diferente',
    2,
    'A conta 90 − 45 está certa, mas o 45 veio do erro de antes.',
    0,
    'De 9h45 até 10h não chega a 1 hora: o relógio já marca 45.',
  )
  await game.close()
})

test('A34 M2: prevê “Mais”; os pedaços por toque; 10 volta; 90; a revisão', async () => {
  const item = momento(34, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  for (let i = 0; i < 10; i++) await game.tap('Pedaço de 10 minutos')
  await game.digita(10)
  expect(game.fala()).toBe('10 é antes das 15h.')
  await game.digita(90)
  await revisa(
    game,
    item,
    'certa',
    3,
    'A resposta vem do erro de antes. Procure onde ele começou.',
    1,
    'No relógio a troca é de 60, não de 100: 1 hora tem 60 minutos.',
  )
  await game.close()
})

test('A35 M1: prevê “Não tem”; 2 × 6 e 3 × 4; 12 volta; 16 e 14; o menor; a revisão', async () => {
  const item = momento(35, 1)
  const game = await mount(item)
  await preve(game, item, 'Não tem')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(12)
  expect(game.fala()).toBe('12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.')
  await game.digita(16)
  await game.digita(14)
  await game.tap('3 por 4')
  await revisa(
    game,
    item,
    'certa',
    3,
    'A resposta vem do erro de antes. Procure onde ele começou.',
    2,
    '4 × 4 usa 16 quadradinhos, não 12.',
  )
  await game.close()
})

test('A35 M2: prevê “Sim”; a lista toda de 24; 25 volta; 4 × 6; a revisão', async () => {
  const item = momento(35, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Guardar')
  for (let i = 0; i < 3; i++) {
    await game.tap('Uma linha a mais')
    await game.tap('Guardar')
  }
  await game.tap('Uma linha a mais')
  await game.digita(25)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 24 + 1 + 24.')
  for (const n of [50, 28, 22, 20]) await game.digita(n)
  await game.tap('4 por 6')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: 1 + 24 + 1 + 24 = 50.',
    0,
    'Há um ainda mais parecido. A lista de 24 está completa?',
  )
  await game.close()
})

test('A36 M1: prevê “Mais”; as trocas; 2250; 494 volta; 4006; a revisão', async () => {
  const item = momento(36, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(0)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(5)
  await game.digita(2)
  await game.digita(2)
  await game.digita(494)
  expect(game.fala()).toBe('Para conferir, some: 2250 mais 1756.')
  await game.digita(4006)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: 6 − 6 = 0, sem troca.',
    0,
    'De 0 não se tiram 5: falta. A troca traz 10 da ordem de cima.',
  )
  await game.close()
})

test('A36 M2: prevê “Vai”; 2243 volta; as trocas em cadeia; 1757 e 3005; a revisão', async () => {
  const item = momento(36, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai')
  await game.digita(2243)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(1757)
  await game.digita(3005)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: o milhar desce em trocas até as unidades.',
    2,
    'Parecer não confere. Some de volta: 2757 + 1248 = 4005, não 3005.',
  )
  await game.close()
})

test('A37 M1: prevê “Passa”; corta 20 | 6 e 10 | 5; 230 volta; 390; a revisão', async () => {
  const item = momento(37, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 20 e 6')
  await game.tap('Cortar em 10 e 5')
  await game.tap('Retângulo 6 por 10')
  await game.digita(60)
  await game.tap('Retângulo 20 por 5')
  await game.digita(100)
  await game.digita(230)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(390)
  await revisa(
    game,
    item,
    'certa',
    2,
    'A soma está certa, mas faltam partes desde a linha de antes.',
    2,
    'O corte faz 4 partes. Ainda falta o 20 × 5.',
  )
  await game.close()
})

test('A37 M2: prevê “Não passa”; 30 | 4 e 10 | 2; as quatro áreas; 308 volta; 408; a revisão', async () => {
  const item = momento(37, 2)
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
  await revisa(
    game,
    item,
    'diferente',
    3,
    'A resposta vem do erro de antes. Procure onde ele começou.',
    0,
    'O 2 é das unidades. A dezena do 12 é o 1, que vale 10.',
  )
  await game.close()
})

test('A38 M1: prevê “Mais de 100”; grupos grandes, depois menores; 16 volta; 160 e 5; a revisão', async () => {
  const item = momento(38, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 100')
  await game.tap('100 grupos de 7')
  for (let i = 0; i < 6; i++) await game.tap('10 grupos de 7')
  await game.digita(16)
  expect(game.fala()).toBe('Cada toque do meio são 10 grupos. Veja o contador de grupos.')
  await game.digita(160)
  await game.digita(5)
  await revisa(
    game,
    item,
    'certa',
    3,
    'A resposta vem do erro de antes. Procure onde ele começou.',
    0,
    'O resto tem de ser menor que 7, não que 100. Em 75 ainda cabem grupos.',
  )
  await game.close()
})

test('A38 M2: prevê “Pode”; 950 ÷ 6; 158 volta; 2; a revisão', async () => {
  const item = momento(38, 2)
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('100 grupos de 6')
  for (let i = 0; i < 5; i++) await game.tap('10 grupos de 6')
  for (let i = 0; i < 8; i++) await game.tap('1 grupo de 6')
  await game.digita(158)
  expect(game.fala()).toBe('158 são os grupos. A pergunta é o resto.')
  await game.digita(2)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os dados da divisão.',
    1,
    'O resto da divisão por 6 tem de ser menor que 6.',
  )
  await game.close()
})
