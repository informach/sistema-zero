import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import {
  AULAS_ARQUITETO,
  AULAS_ARQUITETO_BASE,
} from '@sistemazero/core/activity-games/aulas-arquiteto'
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
 * botões da previsão, das linhas e das correções). Como o palco: o que decide (`onDecide`, ou uma
 * mudança que `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a
 * conferência do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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

// O caso próprio do Arquiteto nas aulas 31 a 38 (módulo 6, `qa6-casos.ts`), jogado como o curso usa
// (`AULAS_ARQUITETO`): o brinquedo só com toques, os erros típicos com a fala do caso, a previsão e
// a revisão do colega.

test('A31 M1: prevê “Não passa”; 14 lados; 11 volta; 12 triângulos; 2520 volta; 2160; a revisão', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('tetradecágono · 14 lados')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  await game.tap('Canto 14')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  for (let c = 3; c <= 13; c++) await game.tap(`Canto ${c}`)
  expect(game.fala()).toBe('11 diagonais! O polígono virou triângulos. Quantos triângulos?')
  expect(game.container.querySelectorAll('[data-triangulo]').length).toBe(12)
  await game.digita(11)
  expect(game.fala()).toBe('11 são as diagonais. Conte os triângulos pintados.')
  await game.digita(12)
  await game.digita(2520)
  expect(game.fala()).toBe('2520 usa os 14 lados. Use os triângulos que você contou.')
  await game.digita(2160)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os dados do polígono.',
    0,
    '11 são as diagonais. Elas cortam o polígono em mais partes: conte.',
  )
  await game.close()
})

test('A31 M2: prevê “360°”; 13 lados; 2160 volta; 1980; a revisão', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, '360°')
  expect(game.container.textContent).toContain('tridecágono · 13 lados')
  for (let c = 3; c <= 12; c++) await game.tap(`Canto ${c}`)
  expect(game.container.querySelectorAll('[data-triangulo]').length).toBe(11)
  await game.digita(2160)
  expect(game.fala()).toBe('2160 é para 14 lados. Conte os triângulos pintados.')
  await game.digita(1980)
  await revisa(
    game,
    item,
    'diferente',
    1,
    'Esta está certa: 14 − 13 = 1.',
    1,
    'Um lado a menos tira um triângulo só, e um triângulo tem 180°.',
  )
  await game.close()
})

test('A32 M1: prevê “É o quociente”; 7 caixas; 42 volta; sobra 3; a caixa 8; 7 volta; 8; a revisão', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'É o quociente')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe(
    'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
  )
  await game.digita(42)
  expect(game.fala()).toBe('42 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(3)
  await game.tap('Caixa 8')
  await game.digita(7)
  expect(game.fala()).toBe('As 3 peças que sobraram também precisam de caixa.')
  await game.digita(8)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os dados do problema.',
    0,
    '7 caixas guardam 42: 3 peças ficariam fora.',
  )
  await game.close()
})

test('A32 M2: prevê “Não é”; 6 caixas; 6 volta; a caixa 7; 7; a revisão', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Não é')
  for (let k = 1; k <= 6; k++) await game.tap(`Caixa ${k}`)
  await game.digita(6)
  expect(game.fala()).toBe('Sobraram peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 7')
  await game.digita(7)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são os dados do problema.',
    2,
    '3 são as peças que sobram. Numa caixa cabem 5, então basta uma.',
  )
  await game.close()
})

test('A33 M1: prevê “Menos de meio quilo”; 700 volta; 7000; os pesos; 6273 volta; 720; a revisão', async () => {
  const item = momento(33, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de meio quilo')
  await game.digita(700)
  expect(game.fala()).toBe('1 kg são 1000 g. 700 g não chega nem a 1 kg.')
  await game.digita(7000)
  for (let i = 0; i < 7; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 20 gramas:')
  await game.digita(6273)
  expect(game.fala()).toBe('7 está em quilos e 6280 em gramas.')
  await game.digita(720)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os dados da caixa.',
    1,
    'O 7 está em quilos e o 6280 em gramas: essa conta mistura unidades.',
  )
  await game.close()
})

test('A33 M2: prevê “Menos que antes”; 5000; os pesos; 775 volta; 675; a revisão', async () => {
  const item = momento(33, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que antes')
  await game.digita(5000)
  for (let i = 0; i < 6; i++) await game.tap('Peso de 100 gramas:')
  for (let i = 0; i < 3; i++) await game.tap('Peso de 25 gramas:')
  await game.digita(775)
  expect(game.fala()).toBe('Confira somando: 4325 + 775 passa de 5000.')
  await game.digita(675)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: 1 kg são 1000 g.',
    0,
    'Somar passaria do limite. Quanto falta é uma subtração.',
  )
  await game.close()
})

test('A34 M1: prevê “Menos de 2 horas”; até as 14h; 40 volta; 20; 100 volta; 120; a revisão', async () => {
  const item = momento(34, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 2 horas')
  await game.tap('+20 min')
  await game.digita(40)
  expect(game.fala()).toBe('40 é o minuto do começo. Conte de 13h40 até 14h.')
  await game.digita(20)
  for (let i = 0; i < 6; i++) await game.tap('+20 min')
  await game.digita(100)
  expect(game.fala()).toBe('Esse tirou 40, o minuto do relógio. Tire só o pedaço antes das 14h.')
  await game.digita(120)
  await revisa(
    game,
    item,
    'diferente',
    2,
    'A conta 140 − 40 está certa, mas o 40 veio do erro de antes.',
    0,
    'De 13h40 até 14h não chega a 1 hora: o relógio já marca 40.',
  )
  await game.close()
})

test('A34 M2: prevê “Mais”; os pedaços por toque; 25 volta; 100; a revisão', async () => {
  const item = momento(34, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  for (let i = 0; i < 5; i++) await game.tap('Pedaço de 25 minutos')
  await game.digita(25)
  expect(game.fala()).toBe('25 é antes das 17h.')
  await game.digita(100)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: 60 − 35 = 25.',
    1,
    'No relógio a troca é de 60, não de 100: 1 hora tem 60 minutos.',
  )
  await game.close()
})

test('A35 M1: prevê “2”; 2 × 9 e 3 × 6; 18 volta; 22; 9 volta; 18; o menor; a revisão', async () => {
  const item = momento(35, 1)
  const game = await mount(item)
  await preve(game, item, '2')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(18)
  expect(game.fala()).toBe('18 são os quadradinhos de dentro. Some os 4 lados: 2 + 9 + 2 + 9.')
  await game.digita(22)
  await game.digita(9)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 3 + 6 + 3 + 6.')
  await game.digita(18)
  await game.tap('3 por 6')
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: 1 + 18 + 1 + 18 = 38.',
    1,
    '9 × 2 é o 2 × 9 girado: é o mesmo retângulo.',
  )
  await game.close()
})

test('A35 M2: prevê “Não dá”; 1 × 21 e 3 × 7; 22 volta; 44; 21 volta; 20; o menor; a revisão', async () => {
  const item = momento(35, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(22)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 21 + 1 + 21.')
  await game.digita(44)
  await game.digita(21)
  expect(game.fala()).toBe('21 são os quadradinhos de dentro. Some os 4 lados: 3 + 7 + 3 + 7.')
  await game.digita(20)
  await game.tap('3 por 7')
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: 3 + 7 + 3 + 7 = 20.',
    2,
    '7 × 3 é o 3 × 7 girado: o mesmo retângulo e o mesmo contorno.',
  )
  await game.close()
})

test('A36 M1: prevê “Entre 3000 e 3500”; as trocas em cadeia; 6, 6, 2 e 3; 528 volta; 6004; a revisão', async () => {
  const item = momento(36, 1)
  const game = await mount(item)
  await preve(game, item, 'Entre 3000 e 3500')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(6)
  await game.digita(7)
  expect(game.fala()).toBe(
    'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.',
  )
  for (const n of [6, 2, 3]) await game.digita(n)
  await game.digita(528)
  expect(game.fala()).toBe('Para conferir, some: 3266 mais 2738.')
  await game.digita(6004)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta repete o erro de antes. Procure onde ele começou.',
    0,
    'De 4 não se tiram 8: falta. A troca traz 10 da ordem de cima.',
  )
  await game.close()
})

test('A36 M2: prevê “2”; 5385 volta; as trocas em cadeia; 4615; 229 volta; 9001; a revisão', async () => {
  const item = momento(36, 2)
  const game = await mount(item)
  await preve(game, item, '2')
  await game.digita(5385)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(4615)
  await game.digita(229)
  expect(game.fala()).toBe('Para conferir, some: 4615 mais 4386.')
  await game.digita(9001)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: 9001 tem 0 centenas e 0 dezenas.',
    1,
    '11 − 6 = 5 mesmo. Confira: 5 + 6 = 11.',
  )
  await game.close()
})

test('A37 M1: prevê “Passa”; corta 30 | 2 e 10 | 4; 308 volta; 448; a revisão', async () => {
  const item = momento(37, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 16 e 16')
  expect(game.fala()).toBe('Corte em dezenas e unidades: quantas dezenas inteiras cabem no 32?')
  await game.tap('Cortar em 30 e 2')
  await game.tap('Cortar em 10 e 4')
  await game.tap('Retângulo 2 por 10')
  await game.digita(20)
  await game.tap('Retângulo 30 por 4')
  await game.digita(120)
  await game.digita(308)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(448)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são as dezenas e as unidades de cada lado.',
    1,
    'O corte faz 4 partes. O 2 × 10 também é um pedaço do retângulo.',
  )
  await game.close()
})

test('A37 M2: prevê “Passa”; 30 | 7 e 20 | 2; as quatro áreas; 614 volta; 814; a revisão', async () => {
  const item = momento(37, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 20 e 2')
  await game.tap('Cortar em 30 e 7')
  for (const [rotulo, area] of [
    ['Retângulo 30 por 20', 600],
    ['Retângulo 7 por 20', 140],
    ['Retângulo 30 por 2', 60],
    ['Retângulo 7 por 2', 14],
  ] as const) {
    await game.tap(rotulo)
    await game.digita(area)
  }
  await game.digita(614)
  expect(game.fala()).toBe('Faltaram dois retângulos: 7 × 20 e 30 × 2.')
  await game.digita(814)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: 37 × 2 = 74.',
    1,
    'Vale 20 vezes o 37, não 20 a mais: é uma multiplicação.',
  )
  await game.close()
})

test('A38 M1: prevê “3”; 300 grupos e 4 de um; 34 volta; 304 e 2; a revisão', async () => {
  const item = momento(38, 1)
  const game = await mount(item)
  await preve(game, item, '3')
  for (let i = 0; i < 3; i++) await game.tap('100 grupos de 7')
  for (let i = 0; i < 4; i++) await game.tap('1 grupo de 7')
  expect(game.fala()).toBe(
    'Não cabe mais nenhum grupo de 7. Agora o registro: some os grupos de cada etapa.',
  )
  // O contador mostra as tiradas de cada tamanho, não o total, até o registro dos grupos.
  expect(game.el('Grupos por etapa')?.getAttribute('aria-label')).toBe(
    'Grupos por etapa: 3 de 100, 0 de 10, 4 de 1',
  )
  expect(game.el('Grupos:') === null).toBe(true)
  await game.digita(34)
  expect(game.fala()).toBe(
    'Os 3 toques de 100 grupos valem 300. Confira as tiradas de cada tamanho.',
  )
  await game.digita(304)
  expect(game.el('Grupos:')?.getAttribute('aria-label')).toBe('Grupos: 304')
  await game.digita(2)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: 7 × 300 = 2100, e 2130 − 2100 = 30.',
    0,
    'O 3 vale 300 grupos. Confira: 7 × 34 = 238, longe de 2130.',
  )
  await game.close()
})

test('A38 M2: prevê “Pode”; 862 ÷ 8; 75 volta; 6; a revisão', async () => {
  const item = momento(38, 2)
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('100 grupos de 8')
  for (let i = 0; i < 7; i++) await game.tap('1 grupo de 8')
  await game.digita(75)
  expect(game.fala()).toBe('O resto da divisão por 8 tem de ser menor que 8.')
  await game.digita(6)
  await revisa(
    game,
    item,
    'diferente',
    1,
    'Esta está certa: 8 × 107,75 = 862.',
    0,
    'O resto da divisão por 8 tem de ser menor que 8. 75 não pode ser.',
  )
  await game.close()
})

test('Sem `semAntecipar` (o protótipo, como as outras faixas): o contador mostra o total de grupos', async () => {
  const item = AULAS_ARQUITETO_BASE[38]?.[0]
  if (!item) throw new Error('Protótipo ausente: 38 1')
  const game = await mount(item)
  await preve(game, item, 'Mais de 100')
  await game.tap('100 grupos de 7')
  for (let i = 0; i < 6; i++) await game.tap('10 grupos de 7')
  expect(game.fala()).toBe('Sobram 5. Agora o registro: quantos grupos de 7 ao todo?')
  expect(game.el('Grupos:')?.getAttribute('aria-label')).toBe('Grupos: 160')
  expect(game.el('Grupos por etapa') === null).toBe(true)
  await game.close()
})
