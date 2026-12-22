import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_VISIONARIO } from '@sistemazero/core/activity-games/aulas-visionario'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  fronteira: Readonly<{ caso: number; falasCasos: readonly string[]; certa: number }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos casos e das condições). Como o palco: o que decide (`onDecide`, ou uma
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
 * Depois do brinquedo certo: a fronteira abre (com a comparação da previsão). Um caso que não
 * testa treme e o Zappy diz a fala dele; o caso certo fica marcado ("testa!"), o Zappy diz por que
 * a afirmação cai e aparecem a pergunta e os 3 cartões de condição; a condição errada treme e o
 * Zappy diz o porquê dela; a certa passa com a festa.
 */
async function testa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  casoErrado: number,
  falaCaso: string,
  condicaoErrada: number,
  porque: string,
) {
  const { fronteira } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(fronteira.afirmacao)
  expect(painel()?.textContent).toContain('Toque no caso que testa a afirmação de verdade.')
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const caso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').startsWith(fronteira.casos[indice] ?? '?'))
  const condicao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${fronteira.condicoes[indice]}`)
  expect(fronteira.casos.every((_, indice) => caso(indice))).toBe(true)
  expect(condicao(0)).toBeUndefined()
  expect(painel()?.textContent).not.toContain(fronteira.pergunta)

  // Um caso que não testa: treme, o Zappy diz a fala dele e a fronteira continua.
  expect(casoErrado).not.toBe(solucao.fronteira.caso)
  await game.press(caso(casoErrado), `caso ${casoErrado}`)
  expect(game.fala()).toBe(falaCaso)
  expect(game.passou()).toBe(false)
  expect(caso(casoErrado)?.classList).toContain('fg-wrong')
  expect(caso(casoErrado)?.getAttribute('aria-pressed')).toBe('true')
  expect(condicao(0)).toBeUndefined()

  // O caso certo: o Zappy diz por que a afirmação cai; os casos travam; a pergunta e as condições.
  const certo = solucao.fronteira.caso
  await game.press(caso(certo), `caso ${certo} (certo)`)
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[certo] as string)
  expect(game.passou()).toBe(false)
  expect(caso(certo)?.textContent).toBe(`${fronteira.casos[certo]}testa!`)
  expect(caso(certo)?.disabled).toBe(true)
  expect(caso(casoErrado)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(fronteira.pergunta)
  expect([0, 1, 2].every((indice) => condicao(indice))).toBe(true)

  // Uma condição errada: o cartão treme e o Zappy diz o porquê.
  expect(condicaoErrada).not.toBe(solucao.fronteira.certa)
  await game.press(condicao(condicaoErrada), `condição ${condicaoErrada}`)
  expect(game.fala()).toBe(porque)
  expect(game.passou()).toBe(false)
  expect(condicao(condicaoErrada)?.classList).toContain('fg-wrong')
  expect(condicao(condicaoErrada)?.getAttribute('aria-pressed')).toBe('true')

  // A certa passa com a festa.
  await game.press(condicao(solucao.fronteira.certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(solucao.fronteira.certa)?.disabled).toBe(true)
}

// O caso próprio do Visionário nas aulas 36 a 42 (`wv8-casos.ts`), jogado só com toques.

test('V36 M1 (4 kg com 3235 g): prevê “Mais de 3/4 de quilo”; o brinquedo; a fronteira', async () => {
  const item = momento(36, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 3/4 de quilo')
  await game.digita(400)
  expect(game.fala()).toBe('1 kg são 1000 g. 400 g não chega nem a 1 kg.')
  await game.digita(4000)
  for (let i = 0; i < 3; i++) await game.tap('Peso de 250 gramas:')
  for (let i = 0; i < 3; i++) await game.tap('Peso de 5 gramas:')
  await game.digita(3231)
  expect(game.fala()).toBe('4 está em quilos e 3235 em gramas.')
  await game.digita(765)
  await testa(
    game,
    item,
    'certa',
    2,
    '2 L é capacidade, não massa: nem testa a afirmação.',
    0,
    '4 e 3235 são inteiros, e 4 kg pesa mais que 3235 g.',
  )
  await game.close()
})

test('V36 M2 (2 kg com 1160 g): prevê “Menos que antes”; o brinquedo; a fronteira', async () => {
  const item = momento(36, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que antes')
  await game.digita(2000)
  for (let i = 0; i < 4; i++) await game.tap('Peso de 200 gramas:')
  await game.tap('Peso de 40 gramas:')
  await game.digita(940)
  expect(game.fala()).toBe('Confira somando: 1160 + 940 passa de 2000.')
  await game.digita(840)
  await testa(
    game,
    item,
    'diferente',
    1,
    'Os dois têm expoente 2: não há expoente maior. Nem testa a afirmação.',
    1,
    '8,4 e 2 são diferentes, e o expoente maior perdeu mesmo assim.',
  )
  await game.close()
})

test('V37 M1 (20h48 + 144 min): prevê “Mais de 2 horas”; o brinquedo; a fronteira', async () => {
  const item = momento(37, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 2 horas')
  await game.tap('+12 min')
  await game.digita(48)
  expect(game.fala()).toBe('48 é o minuto do começo. Conte de 20h48 até 21h.')
  await game.digita(12)
  for (let i = 0; i < 11; i++) await game.tap('+12 min')
  await game.digita(96)
  expect(game.fala()).toBe('Esse tirou 48, o minuto do relógio. Tire só o pedaço antes das 21h.')
  await game.digita(132)
  await testa(
    game,
    item,
    'certa',
    0,
    '20h48 + 2h24 = 23h12, no mesmo dia. Este caso só confirma.',
    1,
    '23h12 é depois do meio-dia, e o fim cai no dia seguinte.',
  )
  await game.close()
})

test('V37 M2 (17h42 + 198 min): prevê “Mais de 3 horas”; o brinquedo; a fronteira', async () => {
  const item = momento(37, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais de 3 horas')
  for (let i = 0; i < 11; i++) await game.tap('Pedaço de 18 minutos')
  await game.digita(18)
  expect(game.fala()).toBe('Esses 18 minutos ficam antes das 18h.')
  await game.digita(180)
  await testa(
    game,
    item,
    'diferente',
    2,
    'Isso volta no tempo, não soma a duração: nem testa a afirmação.',
    2,
    '198 min são menos de 4 horas, e mesmo assim a troca de 60 deu mais 1 hora.',
  )
  await game.close()
})

test('V38 M1 (9 quadradinhos): prevê “Entra”; o brinquedo; a fronteira', async () => {
  const item = momento(38, 1)
  const game = await mount(item)
  await preve(game, item, 'Entra')
  await game.tap('Uma linha a mais')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(9)
  expect(game.fala()).toBe('9 são os quadradinhos de dentro. Some os 4 lados: 3 + 3 + 3 + 3.')
  await game.digita(12)
  await game.tap('3 por 3')
  await testa(
    game,
    item,
    'certa',
    2,
    'Um círculo não é um retângulo de quadradinhos: nem testa a afirmação.',
    0,
    '14 é par, e o menor contorno é 18, não 4 × √14.',
  )
  await game.close()
})

test('V38 M2 (22 quadradinhos): prevê “Existe”; o brinquedo; a fronteira', async () => {
  const item = momento(38, 2)
  const game = await mount(item)
  await preve(game, item, 'Existe')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(23)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 22 + 1 + 22.')
  await game.digita(46)
  await game.digita(26)
  await game.tap('2 por 11')
  await testa(
    game,
    item,
    'diferente',
    0,
    'O menor é o 2 × 11, com 26, e não o 1 × 22. Este caso só confirma.',
    1,
    '17 é ímpar, e o único retângulo é o de 1 linha.',
  )
  await game.close()
})

test('V39 M1 (7050 − 2386): prevê “3”; o brinquedo; a fronteira', async () => {
  const item = momento(39, 1)
  const game = await mount(item)
  await preve(game, item, '3')
  await game.tap('dezenas:')
  await game.digita(4)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(7)
  expect(game.fala()).toBe(
    'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.',
  )
  await game.digita(6)
  await game.digita(6)
  await game.digita(4)
  await game.digita(2278)
  expect(game.fala()).toBe('Para conferir, some: 4664 mais 2386.')
  await game.digita(7050)
  await testa(
    game,
    item,
    'certa',
    2,
    'Aqui o de cima é o menor: o quadro nem tira. Nem testa a afirmação.',
    1,
    '7050 é maior que 6386, e o resultado tem 3 algarismos.',
  )
  await game.close()
})

test('V39 M2 (5103 − 2648): prevê “Mais que 2500”; o brinquedo; a fronteira', async () => {
  const item = momento(39, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que 2500')
  await game.digita(3545)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.tap('milhares:')
  await game.digita(2455)
  await game.digita(4093)
  expect(game.fala()).toBe('Faltou o vai-um: quando passa de 9, troque 10 por 1 da ordem de cima.')
  await game.digita(5103)
  await testa(
    game,
    item,
    'diferente',
    0,
    '1 milhar = 10 centenas: na base dez a troca é de 10. Este caso só confirma.',
    0,
    'Hora e minuto são vizinhos, e 1 hora vale 60 minutos.',
  )
  await game.close()
})

test('V40 M1 (47 × 23): prevê “Passa”; o brinquedo; a fronteira', async () => {
  const item = momento(40, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 23 e 24')
  expect(game.fala()).toBe('Corte em dezenas e unidades: quantas dezenas inteiras cabem no 47?')
  await game.tap('Cortar em 40 e 7')
  await game.tap('Cortar em 20 e 3')
  await game.tap('Retângulo 7 por 20')
  await game.digita(140)
  await game.tap('Retângulo 40 por 3')
  await game.digita(120)
  await game.digita(821)
  expect(game.fala()).toBe('Faltaram dois retângulos.')
  await game.digita(1081)
  await testa(
    game,
    item,
    'certa',
    2,
    'Os dois fatores são diferentes: não é um quadrado. Nem testa a afirmação.',
    0,
    '40 e 7 são positivos, e faltaram 560.',
  )
  await game.close()
})

test('V40 M2 (39 × 28): prevê “Passa”; o brinquedo; a fronteira', async () => {
  const item = momento(40, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Cortar em 30 e 9')
  await game.tap('Cortar em 20 e 8')
  for (const [rotulo, area] of [
    ['Retângulo 30 por 20', 600],
    ['Retângulo 9 por 20', 180],
    ['Retângulo 30 por 8', 240],
    ['Retângulo 9 por 8', 72],
  ] as const) {
    await game.tap(rotulo)
    await game.digita(area)
  }
  await game.digita(672)
  expect(game.fala()).toBe('Faltaram dois retângulos: 9 × 20 e 30 × 8.')
  await game.digita(1092)
  await testa(
    game,
    item,
    'diferente',
    1,
    'Aqui nenhum fator perdeu 1: nem testa a afirmação.',
    2,
    '28 tem 2 algarismos, e o produto perdeu 28.',
  )
  await game.close()
})

test('V41 M1 (6053 ÷ 9): prevê “Não passa”; o brinquedo; a fronteira', async () => {
  const item = momento(41, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (let i = 0; i < 6; i++) await game.tap('100 grupos de 9')
  for (let i = 0; i < 7; i++) await game.tap('10 grupos de 9')
  for (let i = 0; i < 2; i++) await game.tap('1 grupo de 9')
  expect(game.fala()).toBe(
    'Não cabe mais nenhum grupo de 9. Agora o registro: some os grupos de cada etapa.',
  )
  await game.digita(15)
  expect(game.fala()).toBe(
    'Cada toque vale 100, 10 ou 1 grupo, pelo tamanho. Confira as tiradas de cada tamanho.',
  )
  await game.digita(672)
  await game.digita(14)
  expect(game.fala()).toBe('14 é a soma dos algarismos de 6053. O resto tem de ser menor que 9.')
  await game.digita(5)
  await testa(
    game,
    item,
    'diferente',
    2,
    'A afirmação fala da divisão por 9, não por 7: nem testa.',
    2,
    '6053 é ímpar, e a soma 14 passa do resto, 5.',
  )
  await game.close()
})

test('V41 M2 (2026 ÷ 7): prevê “Não pode”; o brinquedo; a fronteira', async () => {
  const item = momento(41, 2)
  const game = await mount(item)
  await preve(game, item, 'Não pode')
  for (let i = 0; i < 2; i++) await game.tap('100 grupos de 7')
  for (let i = 0; i < 8; i++) await game.tap('10 grupos de 7')
  for (let i = 0; i < 9; i++) await game.tap('1 grupo de 7')
  await game.digita(289)
  expect(game.fala()).toBe('289 são os grupos. A pergunta é o resto.')
  await game.digita(3)
  await testa(
    game,
    item,
    'certa',
    0,
    'Restos 3 e 3 somam 6, e 4052 = 7 × 578 + 6. Este caso só confirma.',
    1,
    '2026 e 2029 passam de 7, e o resto da soma é 2, não 9.',
  )
  await game.close()
})

test('V42 M1 (de 11 a 19): prevê “Passa”; o brinquedo; a fronteira', async () => {
  const item = momento(42, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.digita(116)
  expect(game.fala()).toBe('Faltou o 19.')
  await game.digita(135)
  await game.digita(15)
  expect(game.fala()).toBe('15 é o número do centro. A linha soma três números.')
  await game.digita(45)
  expect(game.fala()).toBe(
    'Isso: cada linha soma 45. Complete a grade: toque numa peça e depois numa casa.',
  )
  await game.tap('Peça 16')
  await game.tap('Casa 2')
  expect(game.fala()).toBe('Essa coluna passou de 45.')
  for (const [peca, casa] of [
    ['Peça 11', 'Casa 2'],
    ['Peça 16', 'Casa 3'],
    ['Peça 13', 'Casa 4'],
    ['Peça 14', 'Casa 7'],
    ['Peça 12', 'Casa 9'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await testa(
    game,
    item,
    'certa',
    0,
    'As linhas não têm a mesma soma: nem testa a afirmação.',
    1,
    'O 5 está no centro, e mesmo assim as colunas não somam igual.',
  )
  await game.close()
})

test('V42 M2 (de 26 a 34): prevê “15”; o brinquedo; a fronteira', async () => {
  const item = momento(42, 2)
  const game = await mount(item)
  await preve(game, item, '15')
  await game.digita(60)
  expect(game.fala()).toBe('Cada linha tem 3 números, e cada um deles cresceu 15.')
  await game.digita(90)
  for (const [peca, casa] of [
    ['Peça 27', 'Casa 1'],
    ['Peça 29', 'Casa 3'],
    ['Peça 32', 'Casa 4'],
    ['Peça 26', 'Casa 8'],
    ['Peça 33', 'Casa 9'],
  ] as const) {
    await game.tap(peca)
    await game.tap(casa)
  }
  await testa(
    game,
    item,
    'diferente',
    2,
    '270 ÷ 9 = 30, e o centro é 30. Este caso só confirma.',
    2,
    'Os nove são diferentes, e o centro 9 não é a média 5.',
  )
  await game.close()
})
