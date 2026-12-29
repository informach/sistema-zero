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
import {
  visInducaoFala,
  visPolinomioFala,
  visRecorrenciaFala,
  visRecorrenciaRecusa,
} from '@sistemazero/core/activity-games/explorador/w1'
import { W1_AULAS } from '@sistemazero/core/activity-games/explorador/w1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = W1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  fronteira: Readonly<{
    afirmacao: string
    pedido?: string
    casos: readonly string[]
    pergunta: string
    condicoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e da fronteira). Como o palco: o que decide (`onDecide`, ou uma mudança que
 * `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a conferência
 * do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
  const confereSePendente = async () => {
    if (!pendente) return
    pendente = false
    await act(async () => {
      confere()
      render()
    })
  }
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
    await confereSePendente()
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
  /** Arrasta o botão com este nome por (dx, dy), com o dedo (eventos de ponteiro). */
  const arrasta = async (label: string, dx: number, dy: number) => {
    const alvo = buttons().find((element) => element.getAttribute('aria-label') === label)
    if (!alvo) throw new Error(`Botão ausente: ${label}`)
    const evento = (tipo: string, x: number, y: number) =>
      new PointerEvent(tipo, {
        pointerId: 3,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y,
        bubbles: true,
      })
    await act(async () => alvo.dispatchEvent(evento('pointerdown', 100, 100)))
    await act(async () => alvo.dispatchEvent(evento('pointermove', 100 + dx / 2, 100 + dy / 2)))
    await act(async () => alvo.dispatchEvent(evento('pointermove', 100 + dx, 100 + dy)))
    await act(async () => alvo.dispatchEvent(evento('pointerup', 100 + dx, 100 + dy)))
    // O arrasto suprime o clique que o navegador dispara junto com o fim dele, até o próximo
    // ciclo: espera esse ciclo, como um dedo de verdade antes do toque seguinte.
    await act(async () => new Promise((fim) => setTimeout(fim, 5)))
    await confereSePendente()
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
    arrasta,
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação e a comparação da previsão). Um caso
 * que não testa treme e o Zappy diz a fala dele; o caso que testa ganha o selo “testa!” e
 * aparecem a pergunta e as três condições; a condição errada fica marcada e o Zappy diz o porquê
 * dela; a certa passa com a festa.
 */
async function fronteira(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  casosErrados: readonly number[],
  condicaoErrada: number,
) {
  const { fronteira: f } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso: certo, certa } = solucao.fronteira
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(f.pedido ?? K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(f.afirmacao)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const caso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/testa!$/, '') === f.casos[indice])
  const condicao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${f.condicoes[indice]}`)
  expect(condicao(0)).toBeUndefined()
  // Os casos que não testam: tremem e o Zappy diz a fala de cada um.
  for (const indice of casosErrados) {
    expect(indice).not.toBe(certo)
    await game.press(caso(indice), `caso ${indice}`)
    expect(game.fala()).toBe(solucao.fronteira.falasCasos[indice])
    expect(caso(indice)?.classList).toContain('fg-wrong')
    expect(condicao(0)).toBeUndefined()
  }
  // O caso que testa: o selo, a pergunta e as três condições.
  await game.press(caso(certo), 'caso certo')
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[certo])
  expect(caso(certo)?.textContent).toContain('testa!')
  expect(painel()?.textContent).toContain(f.pergunta)
  for (const indice of [0, 1, 2]) expect(condicao(indice)).toBeDefined()
  // A condição errada: o cartão fica marcado e o Zappy diz o porquê.
  expect(condicaoErrada).not.toBe(certa)
  await game.press(condicao(condicaoErrada), `condição ${condicaoErrada}`)
  expect(game.fala()).toBe(solucao.fronteira.falas[condicaoErrada])
  expect(game.passou()).toBe(false)
  expect(condicao(condicaoErrada)?.classList).toContain('fg-wrong')
  expect(condicao(condicaoErrada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa, com a festa.
  await game.press(condicao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(certa)?.disabled).toBe(true)
}

const valorX = (game: Jogo, i: number) =>
  game.container.querySelector(`[data-valor="x-${i}"]`)?.textContent

test('V08 M1: prevê “Vai ter x”; −2, 1 e 3 recusados; x = 2; 6, 22, 12, 13 voltam; 8, 4, 17', async () => {
  const item = momento(8, 1)
  const game = await mount(item)
  await preve(game, item, 'Vai ter x')
  expect(game.container.textContent).toContain('P(x) = x³ + 2x + 5')
  expect(valorX(game, 0)).toBe('?')
  await game.tap('x = −2')
  expect(game.said.at(-1)).toBe(
    'Em x = −2, x − 2 vale −4: a parcela com Q não some. O sinal engana.',
  )
  expect(valorX(game, 0)).toBe('−4')
  expect(game.container.textContent).toContain('= −4 · Q(−2) + r')
  expect(game.el('x = −2')?.classList).toContain('fg-wrong')
  await game.tap('x = 1')
  expect(game.said.at(-1)).toBe(visPolinomioFala.x(3))
  expect(valorX(game, 3)).toBe('−1')
  expect(valorX(game, 0)).toBe('−4')
  await game.tap('x = 3')
  expect(game.said.at(-1)).toBe('Em x = 3, x − 2 vale 1: a parcela com Q não some.')
  expect(game.state().play).toMatchObject({ testados: [0, 3, 5] })
  expect(game.fala()).toBeUndefined()
  expect(game.container.textContent).not.toContain('Registro')
  await game.tap('x = 2')
  expect(game.fala()).toBe('Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?')
  expect(valorX(game, 4)).toBe('0')
  expect(game.container.textContent).toContain('P(2) = (2 − 2) · Q(2) + r = 0 + r = r')
  expect(game.container.textContent).toContain('P(2) = 2³ + 2 · 2 + 5')
  await game.tap('x = −2')
  expect(game.said.at(-1)).toBe('O x já está certo. Agora use o teclado.')
  await game.digita(6)
  expect(game.fala()).toBe('2³ não é 3 · 2: são três fatores 2 multiplicados.')
  expect(game.el('O cubo 2³')?.classList).toContain('fg-wrong')
  for (const c of '123') await game.tecla(c)
  expect(game.said.at(-1)).toBe('Cabem só 2 algarismos aqui.')
  await game.tecla('Apagar')
  await game.tecla('Apagar')
  await game.digita(8)
  expect(game.fala()).toBe('Isso: 2³ = 8. E a parcela 2x, com x = 2?')
  await game.digita(22)
  expect(game.fala()).toBe('2x é 2 vezes x, não o número 22.')
  await game.digita(4)
  expect(game.fala()).toBe('Isso. Agora some as três parcelas.')
  await game.digita(12)
  expect(game.fala()).toBe('Faltou o 5: o termo constante também entra.')
  await game.digita(13)
  expect(game.fala()).toBe('Faltou a parcela 2 · 2: são três parcelas.')
  await game.digita(17)
  expect(game.el('O resto')?.textContent).toContain('17')
  await fronteira(game, item, 'diferente', [0, 2], 1)
  await game.close()
})

test('V08 M2: prevê “Aumenta”; −2 recusado; x = 2; 9, 17, 16, 18 voltam; 20', async () => {
  const item = momento(8, 2)
  const game = await mount(item)
  await preve(game, item, 'Aumenta')
  expect(game.container.textContent).toContain('P(x) = x³ + 4x + 4')
  await game.tap('x = −2')
  expect(game.said.at(-1)).toContain('O sinal engana.')
  await game.tap('x = 2')
  expect(game.fala()).toBe('Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.')
  expect(game.container.textContent).toContain('resto = P(2) =')
  expect(game.container.textContent).not.toContain('Registro')
  await game.digita(9)
  expect(game.fala()).toBe('9 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.')
  await game.digita(17)
  expect(game.fala()).toBe('17 era o resto de x³ + 2x + 5. Aqui as parcelas mudaram.')
  await game.digita(16)
  expect(game.fala()).toBe('Confira as três parcelas em x = 2: x³, 4x e o 4 do fim.')
  await game.digita(18)
  expect(game.fala()).toBe('2³ não é 3 · 2: são três fatores 2 multiplicados.')
  expect(game.el('O resto: 18')?.classList).toContain('fg-wrong')
  await game.digita(20)
  expect(game.el('O resto')?.textContent).toContain('20')
  await fronteira(game, item, 'certa', [0, 1], 2)
  await game.close()
})

// As células da tabela de V09 (centro) e as entradas da máquina (centro), no quadro.
const celula = (i: number) => [20 + i * 150 + 68, 84 + 56] as const
const entrada = (j: number) => [[60, 240][j] ?? 0, 260].map((v, e) => v + (e ? 50 : 65))
const ateEntrada = (i: number, j: number) => {
  const [cx, cy] = celula(i)
  const [ex = 0, ey = 0] = entrada(j)
  return [ex - cx, ey - cy] as const
}

test('V09 M1: prevê “Não passa”; repetido e passo pulado recusados; arrasto e toques; 2, 31, 8 voltam; 4, 7, 11', async () => {
  const item = momento(9, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('a₁ = 1, a₂ = 3')
  await game.tap('Entrada 1 da máquina, vazia')
  expect(game.said.at(-1)).toBe(visRecorrenciaFala.semTermo)
  await game.tap('a₃, ainda não gerado')
  expect(game.said.at(-1)).toBe('É este que a máquina vai gerar.')
  await game.tap('a₄, ainda não gerado')
  expect(game.said.at(-1)).toBe('Este ainda não foi gerado.')
  // Toque-toque: o a₂ na entrada 1.
  await game.tap('a₂ = 3')
  expect(game.said.at(-1)).toBe('Agora toque numa entrada da máquina.')
  await game.tap('Entrada 1 da máquina, vazia')
  expect(game.said.at(-1)).toBe('Isso. E a outra entrada?')
  expect(game.el('Entrada 1 da máquina: a₂')?.textContent).toBe('a₂3')
  expect(game.fala()).toBeUndefined()
  // O a₂ de novo: somar o último com ele mesmo.
  await game.tap('a₂ = 3')
  await game.tap('Entrada 2 da máquina, vazia')
  expect(game.said.at(-1)).toBe(visRecorrenciaRecusa(1, 2, 1) ?? 'sem recusa')
  expect(game.el('Entrada 2 da máquina, vazia')?.classList).toContain('fg-wrong')
  expect(game.el('a₂ = 3')?.classList).toContain('fg-wrong')
  // Arrastar o a₁ até a entrada 2 enche a máquina e abre o registro.
  await game.arrasta('a₁ = 1', ...ateEntrada(0, 1))
  expect(game.fala()).toBe('A máquina tem os dois. Quanto dá o a₃? Use o teclado.')
  expect(game.container.textContent).toContain('a₃ = a₂ + a₁ = 3 + 1')
  await game.tap('a₁ = 1')
  expect(game.said.at(-1)).toBe('Primeiro digite o resultado da máquina.')
  await game.digita(2)
  expect(game.fala()).toBe('A máquina soma, não subtrai.')
  expect(game.el('O a₃')?.classList).toContain('fg-wrong')
  await game.digita(31)
  expect(game.fala()).toBe('31 junta os algarismos. A máquina soma os dois.')
  for (const c of '555') await game.tecla(c)
  expect(game.said.at(-1)).toBe('Cabem só 2 algarismos aqui.')
  await game.tecla('Apagar')
  await game.tecla('Apagar')
  await game.digita(4)
  expect(game.fala()).toBe('Isso: a₃ = 4. Agora o a₄: quais dois termos vão para a máquina?')
  expect(game.el('a₃ = 4')).not.toBeNull()
  expect(game.el('Entrada 1 da máquina, vazia')).not.toBeNull()
  // O a₄: o a₁ pula um passo (tocando e arrastando).
  await game.tap('a₁ = 1')
  await game.tap('Entrada 1 da máquina, vazia')
  expect(game.said.at(-1)).toBe(
    'Pulou um passo: o a₁ não fica logo antes do a₄. A regra usa os dois vizinhos de trás.',
  )
  const antes = game.said.length
  await game.arrasta('a₃ = 4', 300, 300)
  expect(game.said.length).toBe(antes)
  expect(game.state().play).toMatchObject({ maquina: [[1, 0]] })
  await game.arrasta('a₁ = 1', ...ateEntrada(0, 1))
  expect(game.said.at(-1)).toBe(visRecorrenciaRecusa(0, 3, null) ?? 'sem recusa')
  await game.arrasta('a₃ = 4', ...ateEntrada(2, 0))
  await game.tap('a₂ = 3')
  await game.tap('Entrada 2 da máquina, vazia')
  expect(game.fala()).toBe('A máquina tem os dois. Quanto dá o a₄? Use o teclado.')
  expect(game.container.textContent).toContain('a₄ = a₃ + a₂ = 4 + 3')
  await game.digita(8)
  expect(game.fala()).toBe('Some as duas entradas da máquina: 3 + 4.')
  await game.digita(7)
  expect(game.fala()).toBe('Isso: a₄ = 7. Agora o a₅: quais dois termos vão para a máquina?')
  await game.tap('a₄ = 7')
  await game.tap('Entrada 1 da máquina, vazia')
  await game.arrasta('a₃ = 4', ...ateEntrada(2, 1))
  expect(game.fala()).toBe('A máquina tem os dois. Quanto dá o a₅? Use o teclado.')
  await game.digita(11)
  expect(game.el('a₅ = 11')).not.toBeNull()
  await fronteira(game, item, 'diferente', [1, 2], 0)
  await game.close()
})

test('V09 M2: prevê “Sobe 3”; sem a máquina; 8, 6, 13, 18 mostram a conta; 5, 9, 14', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Sobe 3')
  expect(game.el('Entrada 1 da máquina')).toBeNull()
  expect(game.container.textContent).toContain('soma os dois termos logo antes do próximo')
  await game.tap('a₁ = 1')
  expect(game.said.at(-1)).toBe('Use o teclado: digite o a₃.')
  await game.digita(8)
  expect(game.fala()).toBe(
    '8 = 4 + 4: somou o último com ele mesmo. A regra soma os dois anteriores.',
  )
  expect(game.el('a₂ = 4')?.classList).toContain('fg-wrong')
  expect(game.el('a₁ = 1')?.classList).not.toContain('fg-wrong')
  expect(game.container.textContent).toContain('Sua conta4 + 4 = 8')
  await game.digita(5)
  expect(game.fala()).toBe('Isso: a₃ = 5. E o a₄?')
  expect(game.container.textContent).not.toContain('Sua conta')
  await game.digita(6)
  expect(game.fala()).toBe('6 = 5 + 1: pulou o a₂. Use os dois termos logo antes do a₄.')
  expect(game.el('a₃ = 5')?.classList).toContain('fg-wrong')
  expect(game.el('a₁ = 1')?.classList).toContain('fg-wrong')
  expect(game.container.textContent).toContain('5 + 1 = 6')
  await game.digita(9)
  expect(game.fala()).toBe('Isso: a₄ = 9. E o a₅?')
  await game.digita(13)
  expect(game.fala()).toBe('13 = 9 + 4: pulou o a₃. Use os dois termos logo antes do a₅.')
  await game.digita(18)
  expect(game.fala()).toBe(
    '18 = 9 + 9: somou o último com ele mesmo. A regra soma os dois anteriores.',
  )
  await game.digita(20)
  expect(game.fala()).toBe('Some os dois termos logo antes do a₅.')
  expect(game.container.textContent).not.toContain('Sua conta')
  await game.digita(14)
  expect(game.el('a₅ = 14')).not.toBeNull()
  await fronteira(game, item, 'certa', [0, 2], 1)
  await game.close()
})

// A bandeja de V10 (canto de cada cartão) e o centro do quadrado, no quadro.
const cartao = (i: number) => [408 + (i % 4) * 100 + 46, (i < 4 ? 104 : 212) + 50] as const
const aoQuadrado = (i: number) => {
  const [x, y] = cartao(i)
  return [48 + 161 - x, 88 + 161 - y] as const
}

test('V10 M1: prevê “Não passa”; 5 primeiro e 13 cedo recusados; arrasto e toques; 14, 13, 36, 64 voltam; 49', async () => {
  const item = momento(10, 1)
  const game = await mount(item)
  const vermelhas = () => game.container.querySelectorAll('span.fg-wrong').length
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('quadrado vazio')
  await game.tap('Quadrado de lado 0')
  expect(game.said.at(-1)).toBe('Escolha uma camada primeiro.')
  // A camada 5 primeiro: o buraco aparece em vermelho.
  await game.tap('Camada 5')
  expect(game.said.at(-1)).toBe('Agora toque no quadrado.')
  await game.tap('Quadrado de lado 0')
  expect(game.said.at(-1)).toBe(visInducaoFala.errada(5, 0))
  expect(vermelhas()).toBe(5)
  expect(game.el('Camada 5')?.classList).toContain('fg-wrong')
  expect(game.state().play).toMatchObject({ camadas: [] })
  // Toque-toque: a camada 1.
  await game.tap('Camada 1')
  await game.tap('Quadrado de lado 0')
  expect(game.said.at(-1)).toBe('Isso: a camada 1 é o começo. Qual camada abraça este quadrado?')
  expect(game.container.querySelector('[aria-label="Camada 1"]') === null).toBe(true)
  expect(game.fala()).toBeUndefined()
  // Arrasto: a camada 3; a 13 deixa buraco; solta longe e volta.
  await game.arrasta('Camada 3', ...aoQuadrado(3))
  expect(game.said.at(-1)).toBe(visInducaoFala.cabe(2))
  expect(game.container.textContent).toContain('camadas: 1 + 3')
  await game.arrasta('Camada 13', ...aoQuadrado(4))
  expect(game.said.at(-1)).toBe(
    'A camada 13 tem braços de 7: deixa um buraco entre ela e o quadrado 2 × 2.',
  )
  const antes = game.said.length
  await game.arrasta('Camada 5', 300, 300)
  expect(game.said.length).toBe(antes)
  expect(game.state().play).toMatchObject({ camadas: [1, 3] })
  await game.arrasta('Camada 5', ...aoQuadrado(0))
  await game.arrasta('Camada 7', ...aoQuadrado(5))
  await game.arrasta('Camada 9', ...aoQuadrado(6))
  await game.tap('Camada 11')
  await game.tap('Quadrado de lado')
  expect(game.said.at(-1)).toBe(
    'Isso: lado 6. A parte antiga ficou verde; qual é a próxima camada?',
  )
  await game.tap('Camada 13')
  await game.tap('Quadrado de lado')
  expect(game.fala()).toBe('Lado 7! Quantos quadradinhos somam as 7 camadas? Use o teclado.')
  expect(game.container.textContent).toContain('1 + 3 + 5 + 7 + 9 + 11 + 13 =')
  await game.tap('Quadrado de lado 7')
  expect(game.said.at(-1)).toBe('O quadrado está pronto. Agora some no registro.')
  await game.digita(14)
  expect(game.fala()).toBe('14 = 7 + 7 só conta dois lados. O quadrado tem 7 linhas de 7.')
  await game.digita(13)
  expect(game.fala()).toBe('13 é só a última camada. Some todas, ou conte o quadrado.')
  await game.digita(36)
  expect(game.fala()).toBe('36 é o quadrado 6 × 6: falta a camada 13.')
  await game.digita(64)
  expect(game.fala()).toBe('64 é 8 × 8, mas o quadrado tem lado 7.')
  expect(game.el('A soma das camadas')?.classList).toContain('fg-wrong')
  await game.digita(49)
  await fronteira(game, item, 'diferente', [0, 2], 1)
  await game.close()
})

test('V10 M2: prevê “9”; 2k e k + 1 mostram o que falta; k² + 1 e (2k + 1)² voltam; 24, 81 voltam; 25', async () => {
  const item = momento(10, 2)
  const game = await mount(item)
  const vermelhas = () => game.container.querySelectorAll('span.fg-wrong').length
  await preve(game, item, '9')
  expect(game.container.textContent).toContain('antiga: k × k, com k = 4')
  expect(game.el('Quadrado:')).toBeNull()
  await game.tap('Camada nova: 2k')
  expect(game.said.at(-1)).toBe('2k = 8 cobre os dois braços de 4, mas o canto fica vazio.')
  expect(vermelhas()).toBe(1)
  expect(game.el('Camada nova: 2k')?.classList).toContain('fg-wrong')
  await game.tap('Camada nova: k + 1')
  expect(game.said.at(-1)).toBe('k + 1 = 5 cobre um lado só: o outro braço fica vazio.')
  expect(vermelhas()).toBe(4)
  expect(game.fala()).toBeUndefined()
  await game.tap('Camada nova: 2k + 1')
  expect(game.fala()).toBe(
    'Isso: 2k + 1, dois braços de k e o canto. k² mais a camada dá que quadrado?',
  )
  expect(game.container.textContent).toContain('antiga: 4 × 4 = 16 · nova: 9')
  expect(game.container.textContent).toContain('k² + (2k + 1) = ?')
  await game.tap('Quadrado: k² + 1')
  expect(game.said.at(-1)).toBe(
    'k² + 1 só junta 1 quadradinho. Com k = 4 dá 17, e o desenho tem 16 + 9.',
  )
  await game.tap('Quadrado: (2k + 1)²')
  expect(game.said.at(-1)).toBe(
    '(2k + 1)² é um quadrado de lado 2k + 1 = 9. O desenho tem lado k + 1.',
  )
  await game.tap('Quadrado: (k + 1)²')
  expect(game.fala()).toBe('k² + 2k + 1 = (k + 1)². Confira com k = 4: quanto dá 16 + 9?')
  expect(game.container.textContent).toContain('k² + 2k + 1 = (k + 1)²')
  await game.digita(24)
  expect(game.fala()).toBe('16 + 8 esquece o canto: a camada tem 9.')
  await game.digita(81)
  expect(game.fala()).toBe('81 é (2k + 1)² = 9 × 9, não o quadrado novo.')
  await game.digita(25)
  await fronteira(game, item, 'certa', [1, 2], 0)
  await game.close()
})
