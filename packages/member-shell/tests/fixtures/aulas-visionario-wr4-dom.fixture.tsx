import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { WR4_AULAS } from '@sistemazero/core/activity-games/explorador/wr4-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = WR4_AULAS[aula]?.[m - 1]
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

test('V35 M1 (base A32): prevê “Precisa mais”; o brinquedo; a fronteira', async () => {
  const item = momento(35, 1)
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
  await testa(
    game,
    item,
    'certa',
    0,
    'Sem limite não há divisão: uma caixa guarda tudo. Nem testa a afirmação.',
    2,
    'Com caixas de 5, as 30 peças cabem em 6 caixas, não em 7.',
  )
  await game.close()
})

test('V35 M2 (base A32): prevê “Fica certinho”; o brinquedo; a fronteira', async () => {
  const item = momento(35, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica certinho')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  await game.digita(7)
  expect(game.fala()).toBe('Sobraram 5 peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 8')
  await game.digita(8)
  await testa(
    game,
    item,
    'diferente',
    1,
    '47 ÷ 6 dá quase 7,8, que arredonda para 8: são 8 mesmo. Só confirma.',
    0,
    '31 passa de 30, e 6,2 arredondado dá 6: falta a caixa da sobra.',
  )
  await game.close()
})

test('V36 M1 (base A33): prevê “Menos de 1 kg”; o brinquedo; a fronteira', async () => {
  const item = momento(36, 1)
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
  await testa(
    game,
    item,
    'certa',
    0,
    '6 com três zeros: 6000 g. E 6 kg são 6000 g mesmo. Este caso só confirma.',
    1,
    '2,5 é menor que 10, e 2,5000 não são 2500 g.',
  )
  await game.close()
})

test('V36 M2 (base A33): prevê “Menos que antes”; o brinquedo; a fronteira', async () => {
  const item = momento(36, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que antes')
  await game.digita(3000)
  for (let i = 0; i < 5; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 25 gramas:')
  await game.digita(2997)
  expect(game.fala()).toBe('3 está em quilos e 2475 em gramas.')
  await game.digita(525)
  await testa(
    game,
    item,
    'diferente',
    1,
    '2 × 1000 = 2000 mL: 1 L tem 1000 mL. Também só confirma.',
    2,
    'O cm é menor que o m, e a troca é de 100, não de 1000.',
  )
  await game.close()
})

test('V37 M1 (base A34): prevê “Menos”; o brinquedo; a fronteira', async () => {
  const item = momento(37, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.tap('+15 min')
  await game.digita(45)
  expect(game.fala()).toBe('45 é o minuto do começo. Conte de 9h45 até 10h.')
  await game.digita(15)
  for (let i = 0; i < 5; i++) await game.tap('+15 min')
  await game.digita(75)
  await testa(
    game,
    item,
    'diferente',
    2,
    '15 − 15 = 0: acaba às 10h em ponto, sem passar. Também só confirma.',
    0,
    '10 é redondo, e com 10 min o evento acaba às 9h55.',
  )
  await game.close()
})

test('V37 M2 (base A34): prevê “Mais”; o brinquedo; a fronteira', async () => {
  const item = momento(37, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  for (let i = 0; i < 10; i++) await game.tap('Pedaço de 10 minutos')
  await game.digita(10)
  expect(game.fala()).toBe('10 é antes das 15h.')
  await game.digita(90)
  await testa(
    game,
    item,
    'certa',
    2,
    'Somar 0 min não muda nada: continua 8h00. Nem testa a afirmação.',
    1,
    '14h50 é da tarde, e 1550 daria 15h50 em vez de 16h30.',
  )
  await game.close()
})

test('V38 M1 (base A35): prevê “Não tem”; o brinquedo; a fronteira', async () => {
  const item = momento(38, 1)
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
  await testa(
    game,
    item,
    'certa',
    1,
    '4 × 4 tem área 16, não 12: nem testa a afirmação.',
    1,
    'O quadrado de lado √12 tem área exatamente 12 e contorno ≈ 13,86.',
  )
  await game.close()
})

test('V38 M2 (base A35): prevê “Não”; o brinquedo; a fronteira', async () => {
  const item = momento(38, 2)
  const game = await mount(item)
  await preve(game, item, 'Não')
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
  await testa(
    game,
    item,
    'diferente',
    2,
    '13 só forma 1 × 13: testar um já é testar todos. Nem testa a afirmação.',
    1,
    '24 é par, e os 3 testes deixaram de fora o 4 × 6, com 20.',
  )
  await game.close()
})

test('V39 M1 (base A36): prevê “Menos”; o brinquedo; a fronteira', async () => {
  const item = momento(39, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos')
  await game.digita(0)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(5)
  await game.digita(2)
  await game.digita(2)
  await game.digita(494)
  expect(game.fala()).toBe('Para conferir, some: 2250 mais 1756.')
  await game.digita(4006)
  await testa(
    game,
    item,
    'diferente',
    2,
    'Isso é uma soma, não uma subtração: nem testa a afirmação.',
    0,
    '4006 é maior que 1756, e mesmo assim 0 − 5 nas dezenas pede troca.',
  )
  await game.close()
})

test('V39 M2 (base A36): prevê “Vai”; o brinquedo; a fronteira', async () => {
  const item = momento(39, 2)
  const game = await mount(item)
  await preve(game, item, 'Vai')
  await game.digita(2243)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(1757)
  await game.digita(3005)
  await testa(
    game,
    item,
    'certa',
    1,
    '6 − 6 = 0: nas unidades não falta nada. Nem testa a afirmação.',
    2,
    '3005 e 1248 têm 4 algarismos, e a troca precisa descer do milhar.',
  )
  await game.close()
})

test('V40 M1 (base A37): prevê “Passa”; o brinquedo; a fronteira', async () => {
  const item = momento(40, 1)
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
  await testa(
    game,
    item,
    'certa',
    2,
    '6 e 5 têm um algarismo só: nem testa a afirmação.',
    1,
    '26 é maior que 10, e o corte dá só 2 partes.',
  )
  await game.close()
})

test('V40 M2 (base A37): prevê “Não passa”; o brinquedo; a fronteira', async () => {
  const item = momento(40, 2)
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
  await testa(
    game,
    item,
    'diferente',
    2,
    '0 × 1 + 0 × 2 = 0 = 0 × 12. Só confirma, porque tudo vezes 0 dá 0.',
    2,
    '1 e 2 são diferentes, e mesmo assim a soma dá 102, não 408.',
  )
  await game.close()
})

test('V41 M1 (base A38): prevê “Mais de 100”; o brinquedo; a fronteira', async () => {
  const item = momento(41, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 100')
  await game.tap('100 grupos de 7')
  for (let i = 0; i < 6; i++) await game.tap('10 grupos de 7')
  await game.digita(16)
  expect(game.fala()).toBe('Cada toque do meio são 10 grupos. Veja o contador de grupos.')
  await game.digita(160)
  await game.digita(5)
  await testa(
    game,
    item,
    'certa',
    1,
    '1120 = 7 × 160 + 0: 160 vans levam todos. Só confirma: o resto é 0.',
    0,
    '1125 passa de 1000, e as 5 pessoas de fora pedem a van 161.',
  )
  await game.close()
})

test('V41 M2 (base A38): prevê “Pode”; o brinquedo; a fronteira', async () => {
  const item = momento(41, 2)
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('100 grupos de 6')
  for (let i = 0; i < 5; i++) await game.tap('10 grupos de 6')
  for (let i = 0; i < 8; i++) await game.tap('1 grupo de 6')
  await game.digita(158)
  expect(game.fala()).toBe('158 são os grupos. A pergunta é o resto.')
  await game.digita(2)
  await testa(
    game,
    item,
    'diferente',
    2,
    '950 = 10 × 95 + 0: o resto é 0, o último algarismo. Também só confirma.',
    1,
    '950 tem 3 algarismos, e o resto da divisão por 6 é 2, não 0.',
  )
  await game.close()
})

test('V42 M1 (base A30): prevê “Passa”; o brinquedo; a fronteira', async () => {
  const item = momento(42, 1)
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
  await testa(
    game,
    item,
    'certa',
    0,
    'As linhas somam 6, 15 e 24: não é mágico. Nem testa a afirmação.',
    2,
    'As diagonais também somam 18. Em uma delas, 9 + 6 + 3 = 18.',
  )
  await game.close()
})

test('V42 M2 (base A30): prevê “1”; o brinquedo; a fronteira', async () => {
  const item = momento(42, 2)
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
  await testa(
    game,
    item,
    'diferente',
    0,
    '2 + 3 + … + 10 = 54, e 54 ÷ 3 = 18: cada linha soma 18. Só confirma.',
    1,
    'De 1 a 16 são todos diferentes, e cada linha soma 34, não 136 ÷ 3.',
  )
  await game.close()
})
