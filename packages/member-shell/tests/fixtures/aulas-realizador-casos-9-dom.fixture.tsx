import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_REALIZADOR } from '@sistemazero/core/activity-games/aulas-realizador'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_SITUACAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/**
 * O módulo 9 do Realizador (aulas 48 a 54) com o caso próprio (`rv9-casos.ts`), como o curso usa
 * (`AULAS_REALIZADOR`): cada momento jogado só com toques, da previsão à situação nova.
 */
function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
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
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos caminhos e das razões). Como o palco: o que decide (`onDecide`, ou uma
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia, os 3 caminhos e a
 * comparação da previsão). Um caminho que não usa a mesma matemática treme e o Zappy diz a fala
 * dele; o certo ganha o selo "mesma ideia", o Zappy diz a fala dele e aparecem a pergunta e as 3
 * razões; a razão errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  metodoErrado: number,
  razaoErrada: number,
) {
  const { situacao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { metodo: certo, certa } = solucao.situacao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(situacao.contexto)
  expect(painel()?.textContent).toContain('Qual caminho usa a mesma matemática da aula?')
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const metodo = (indice: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          (botao.textContent ?? '').replace(/mesma ideia$/, '') === situacao.metodos[indice],
      )
  const razao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${situacao.razoes[indice]}`)
  expect([0, 1, 2].every((indice) => metodo(indice))).toBe(true)
  expect(razao(0)).toBeUndefined()
  expect(painel()?.textContent).not.toContain(situacao.pergunta)

  // Um caminho que não serve: treme, o Zappy diz a fala dele e a situação continua.
  expect(metodoErrado).not.toBe(certo)
  await game.press(metodo(metodoErrado), `caminho ${metodoErrado}`)
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[metodoErrado])
  expect(game.passou()).toBe(false)
  expect(metodo(metodoErrado)?.classList).toContain('fg-wrong')
  expect(metodo(metodoErrado)?.getAttribute('aria-pressed')).toBe('true')
  expect(razao(0)).toBeUndefined()

  // O caminho certo: o selo, a fala dele; os caminhos travam; a pergunta e as 3 razões.
  await game.press(metodo(certo), `caminho ${certo} (certo)`)
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[certo])
  expect(game.fala()).toMatch(/^É a mesma (matemática|ideia) da aula/)
  expect(game.passou()).toBe(false)
  expect(metodo(certo)?.textContent).toBe(`${situacao.metodos[certo]}mesma ideia`)
  expect(metodo(certo)?.disabled).toBe(true)
  expect(metodo(metodoErrado)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(situacao.pergunta)
  expect([0, 1, 2].every((indice) => razao(indice))).toBe(true)

  // Uma razão errada: o cartão treme e o Zappy diz o porquê.
  expect(razaoErrada).not.toBe(certa)
  await game.press(razao(razaoErrada), `razão ${razaoErrada}`)
  expect(game.fala()).toBe(solucao.situacao.falas[razaoErrada])
  expect(game.passou()).toBe(false)
  expect(razao(razaoErrada)?.classList).toContain('fg-wrong')
  expect(razao(razaoErrada)?.getAttribute('aria-pressed')).toBe('true')

  // A certa passa, com a festa.
  await game.press(razao(certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(certa)?.disabled).toBe(true)
}

test('R48 M1: prevê “Mais que 5”; tira 5 de cada lado; 22 volta; 12, 6 e 17; a situação', async () => {
  const item = momento(48, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 5')
  for (let k = 0; k < 5; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 17')
  }
  await game.digita(22)
  expect(game.fala()).toBe('22 é 17 mais 5. Tirar é menos: conte o que ficou do lado do 17.')
  await game.digita(12)
  await game.digita(6)
  await game.digita(17)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R48 M2: prevê “Menos que 28”; 13 volta; estrela 14, lua 9 e 32; a situação', async () => {
  const item = momento(48, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que 28')
  await game.digita(13)
  expect(game.fala()).toBe('13 mais 13 dá 26, não 28.')
  await game.digita(14)
  await game.digita(9)
  await game.digita(32)
  await situa(game, item, 'diferente', 0, 0)
  await game.close()
})

test('R49 M1: prevê “Precisa mais”; 8 caixas; 48 volta; 4; a sobra; 8 volta; 9; a situação', async () => {
  const item = momento(49, 1)
  const game = await mount(item)
  await preve(game, item, 'Precisa mais')
  for (let k = 1; k <= 8; k++) await game.tap(`Caixa ${k}`)
  expect(game.fala()).toBe(
    'Não cabe mais nenhuma caixa cheia. Quantas peças sobraram? Escreva no registro.',
  )
  await game.digita(48)
  expect(game.fala()).toBe('48 já estão nas caixas. Quantas ficaram fora?')
  await game.digita(4)
  for (let k = 0; k < 4; k++) await game.tap('Peça solta')
  await game.digita(8)
  expect(game.fala()).toBe('As 4 peças que sobraram também precisam de caixa.')
  await game.digita(9)
  await situa(game, item, 'certa', 0, 0)
  await game.close()
})

test('R49 M2: prevê “Fica com menos de 5”; 7 caixas; 7 volta; a caixa 8; 8; a situação', async () => {
  const item = momento(49, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica com menos de 5')
  for (let k = 1; k <= 7; k++) await game.tap(`Caixa ${k}`)
  await game.digita(7)
  expect(game.fala()).toBe('Sobraram peças fora. Elas também precisam de caixa.')
  await game.tap('Caixa 8')
  await game.digita(8)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R50 M1: prevê “Mais de meio quilo”; 700 volta; 7000; os pesos; 6133 volta; 860; a situação', async () => {
  const item = momento(50, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de meio quilo')
  await game.digita(700)
  expect(game.fala()).toBe('1 kg são 1000 g. 700 g não chega nem a 1 kg.')
  await game.digita(7000)
  for (let i = 0; i < 4; i++) await game.tap('Peso de 200 gramas:')
  for (let i = 0; i < 3; i++) await game.tap('Peso de 20 gramas:')
  await game.digita(6133)
  expect(game.fala()).toBe('7 está em quilos e 6140 em gramas.')
  await game.digita(860)
  await situa(game, item, 'certa', 0, 0)
  await game.close()
})

test('R50 M2: prevê “Mais que na primeira”; 9000; os pesos; 8646 volta; 345; a situação', async () => {
  const item = momento(50, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que na primeira')
  await game.digita(9000)
  for (let i = 0; i < 3; i++) await game.tap('Peso de 100 gramas:')
  for (let i = 0; i < 3; i++) await game.tap('Peso de 15 gramas:')
  await game.digita(8646)
  expect(game.fala()).toBe('9 está em quilos e 8655 em gramas.')
  await game.digita(345)
  await situa(game, item, 'diferente', 1, 0)
  await game.close()
})

test('R51 M1: prevê “Mais de 2 horas”; até as 7h; 35 volta; 25; 150; a situação', async () => {
  const item = momento(51, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 2 horas')
  await game.tap('+25 min')
  await game.digita(35)
  expect(game.fala()).toBe('35 é o minuto do começo. Conte de 6h35 até 7h.')
  await game.digita(25)
  for (let i = 0; i < 6; i++) await game.tap('+25 min')
  await game.digita(150)
  await situa(game, item, 'certa', 0, 1)
  await game.close()
})

test('R51 M2: prevê “Menos de 4 horas”; os pedaços de 30 min; 330 volta; 300; a situação', async () => {
  const item = momento(51, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos de 4 horas')
  for (let i = 0; i < 11; i++) await game.tap('Pedaço de 30 minutos')
  await game.digita(330)
  expect(game.fala()).toBe('330 é o simulado todo.')
  await game.digita(300)
  await situa(game, item, 'diferente', 0, 0)
  await game.close()
})

test('R52 M1: prevê “Não dá”; guarda o 3 por 5; 15 volta; 16; 3 por 5; a situação', async () => {
  const item = momento(52, 1)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  await game.tap('Uma linha a mais')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(15)
  expect(game.fala()).toBe('15 são os quadradinhos de dentro. Some os 4 lados: 3 + 5 + 3 + 5.')
  await game.digita(16)
  await game.tap('3 por 5')
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R52 M2: prevê “Tem”; guarda os 2; 15 volta; 30, 18; 2 por 7; a situação', async () => {
  const item = momento(52, 2)
  const game = await mount(item)
  await preve(game, item, 'Tem')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.digita(15)
  expect(game.fala()).toBe('Isso é só a metade. Some os 4 lados: 1 + 14 + 1 + 14.')
  await game.digita(30)
  await game.digita(18)
  await game.tap('2 por 7')
  await situa(game, item, 'diferente', 0, 2)
  await game.close()
})

test('R53 M1: prevê “Não passa”; o cartão no meio; 35, 22; 91 volta; 74; a situação', async () => {
  const item = momento(53, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cartão: 17 usam A e B')
  await game.tap('Região A e B')
  await game.digita(35)
  await game.digita(22)
  await game.digita(91)
  expect(game.fala()).toBe('Os 17 do meio foram contados duas vezes.')
  await game.digita(74)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R53 M2: prevê “Não passa”; 31 no meio; 77 volta; 108; a situação', async () => {
  const item = momento(53, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Região A e B')
  await game.digita(77)
  expect(game.fala()).toBe('Tirou o meio duas vezes: o meio conta uma vez.')
  await game.digita(108)
  await situa(game, item, 'diferente', 0, 1)
  await game.close()
})

test('R54 M1: prevê “Menos que 4000”; as trocas; 7 volta sem dizer as fichas; 8, 6, 4, 3; 1094 volta; 8030; a situação', async () => {
  const item = momento(54, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 4000')
  await game.tap('dezenas:')
  await game.digita(8)
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.digita(7)
  expect(game.fala()).toBe(
    'Depois de trocar, a ordem fica com uma a menos. Conte as fichas dela no quadro.',
  )
  await game.digita(6)
  await game.digita(4)
  await game.digita(3)
  await game.digita(1094)
  expect(game.fala()).toBe('Para conferir, some: 3468 mais 4562.')
  await game.digita(8030)
  await situa(game, item, 'certa', 0, 0)
  await game.close()
})

test('R54 M2: prevê “Não passa”; 4745 volta; as trocas em cadeia; 3255 e 6002; a situação', async () => {
  const item = momento(54, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.digita(4745)
  expect(game.fala()).toBe('Em cada ordem você tirou o menor do maior. Quando falta, troque.')
  await game.tap('milhares:')
  await game.tap('centenas:')
  await game.tap('dezenas:')
  await game.digita(3255)
  await game.digita(6002)
  await situa(game, item, 'diferente', 1, 0)
  await game.close()
})
