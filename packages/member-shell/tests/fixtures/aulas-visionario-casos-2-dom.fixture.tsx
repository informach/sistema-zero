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
import {
  visInducaoFala,
  visPolinomioFala,
  visRecorrenciaFala,
} from '@sistemazero/core/activity-games/explorador/w1'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/** O momento como o curso o usa: o catálogo do Visionário, com o caso próprio do módulo 2. */
function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_VISIONARIO[aula]?.[m - 1]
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
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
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
  expect(painel === null).toBe(false)
  expect(painel?.textContent).toContain(previsao.pergunta)
  expect(previsao.opcoes).toContain(texto)
  await game.press(
    game.buttons(painel ?? undefined).find((botao) => botao.textContent === texto),
    `previsão ${texto}`,
  )
  expect(game.el('Antes de fazer, preveja') === null).toBe(true)
  expect(game.el(`Sua previsão: ${texto}`) === null).toBe(false)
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
  condicaoErrada: number,
) {
  const { fronteira: f } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso: certo, certa } = solucao.fronteira
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(f.pedido ?? K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel() === undefined).toBe(false)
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
  expect(condicao(0) === undefined).toBe(true)
  // Os casos que não testam: tremem e o Zappy diz a fala de cada um.
  for (const indice of [0, 1, 2].filter((k) => k !== certo)) {
    await game.press(caso(indice), `caso ${indice}`)
    expect(game.fala()).toBe(solucao.fronteira.falasCasos[indice])
    expect(caso(indice)?.classList.contains('fg-wrong')).toBe(true)
    expect(condicao(0) === undefined).toBe(true)
  }
  // O caso que testa: o selo, a pergunta e as três condições.
  await game.press(caso(certo), 'caso certo')
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[certo])
  expect(caso(certo)?.textContent).toContain('testa!')
  expect(painel()?.textContent).toContain(f.pergunta)
  for (const indice of [0, 1, 2]) expect(condicao(indice) === undefined).toBe(false)
  // A condição errada: o cartão fica marcado e o Zappy diz o porquê.
  expect(condicaoErrada).not.toBe(certa)
  await game.press(condicao(condicaoErrada), `condição ${condicaoErrada}`)
  expect(game.fala()).toBe(solucao.fronteira.falas[condicaoErrada])
  expect(game.passou()).toBe(false)
  expect(condicao(condicaoErrada)?.classList.contains('fg-wrong')).toBe(true)
  expect(condicao(condicaoErrada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa, com a festa.
  await game.press(condicao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(certa)?.disabled).toBe(true)
}

test('V06 M1: prevê “Um só”; 4 e 3 recusado; 6 e 1; 5 e 2 voltam; 7, 5, 12; a fronteira', async () => {
  const item = momento(6, 1)
  const game = await mount(item)
  await preve(game, item, 'Um só')
  await game.tap('Par 4 e 3')
  expect(game.said.at(-1)).toBe('4 + 3 = 7, mas 4 − 3 = 1: diferença 1, não 5.')
  expect(game.fala()).toBeUndefined()
  await game.tap('Par 6 e 1')
  expect(game.fala()).toBe('O ponto cai na linha. Volte ao enunciado: 6 + 1 = ?')
  await game.digita(5)
  expect(game.fala()).toBe('5 é a diferença. Aqui é a soma: o maior mais o menor.')
  await game.digita(7)
  expect(game.fala()).toBe('Somam 7: confere. Agora a outra condição: 6 − 1 = ?')
  await game.digita(5)
  expect(game.fala()).toBe(
    'As duas batem. Só esse par serve? Some as duas condições: o menor se cancela.',
  )
  await game.digita(2)
  expect(game.fala()).toBe('7 − 5 tira a diferença: dá menor + menor. Aqui é maior + maior.')
  await game.digita(12)
  await fronteira(game, item, 'certa', 1)
  await game.close()
})

test('V06 M2: prevê “Nenhum inteiro”; 3 e 2 recusado; 4 e 1; 1 volta; 4; a fronteira', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Nenhum inteiro')
  await game.tap('Par 3 e 2')
  expect(game.said.at(-1)).toBe('3 + 2 = 5, mas 3 − 2 = 1: diferença 1, não 3.')
  await game.tap('Par 4 e 1')
  expect(game.fala()).toBe('Achou o par que cumpre as duas condições. Leia o maior dele.')
  await game.digita(1)
  expect(game.fala()).toBe('Esse é o menor do par. A pergunta pede o maior.')
  await game.digita(4)
  await fronteira(game, item, 'diferente', 2)
  await game.close()
})

test('V07 M1: prevê “Passam de 10”; avança até 6; o empate; 13 e 8 voltam; 7, 6; a fronteira', async () => {
  const item = momento(7, 1)
  const game = await mount(item)
  await preve(game, item, 'Passam de 10')
  for (let k = 0; k < 6; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 6: f dá 13 e g dá 13. Compare as duas saídas.')
  await game.tap('x = 6: f dá 13, g dá 13')
  expect(game.fala()).toBe(
    'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.',
  )
  await game.digita(13)
  expect(game.fala()).toBe('13 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.')
  await game.digita(7)
  expect(game.fala()).toBe('x + 1 = 7. Agora tire 1 dos dois lados: x = ?')
  await game.digita(8)
  expect(game.fala()).toBe('Tire 1 dos dois lados; não some.')
  await game.digita(6)
  await fronteira(game, item, 'certa', 1)
  await game.close()
})

test('V07 M2: prevê “Depois”; avança até 5; o empate; 14 e 9 voltam; 5; a fronteira', async () => {
  const item = momento(7, 2)
  const game = await mount(item)
  await preve(game, item, 'Depois')
  for (let k = 0; k < 5; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 5: f dá 14 e g dá 14. Compare as duas saídas.')
  await game.tap('x = 5: f dá 14, g dá 14')
  expect(game.fala()).toBe(
    'As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.',
  )
  await game.digita(14)
  expect(game.fala()).toBe('14 é a saída das duas regras. A pergunta pede a entrada x.')
  await game.digita(9)
  expect(game.fala()).toBe('9 é a saída de g em x = 0. Leia o x da coluna do empate.')
  await game.digita(5)
  await fronteira(game, item, 'diferente', 2)
  await game.close()
})

test('V08 M1: prevê “Não passa”; x = 1 recusado; x = 2; 6, 32, 17 voltam; 8, 6, 23; a fronteira', async () => {
  const item = momento(8, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('P(x) = x³ + 3x + 9')
  await game.tap('x = 1')
  expect(game.said.at(-1)).toBe(visPolinomioFala.x(3))
  expect(game.fala()).toBeUndefined()
  await game.tap('x = 2')
  expect(game.fala()).toBe('Em x = 2 o divisor zera: o resto é P(2). Quanto é 2³?')
  expect(game.container.textContent).toContain('P(2) = 2³ + 3 · 2 + 9')
  await game.digita(6)
  expect(game.fala()).toBe('2³ não é 3 · 2: são três fatores 2 multiplicados.')
  await game.digita(8)
  expect(game.fala()).toBe('Isso: 2³ = 8. E a parcela 3x, com x = 2?')
  await game.digita(32)
  expect(game.fala()).toBe('3x é 3 vezes x, não o número 32.')
  await game.digita(6)
  expect(game.fala()).toBe('Isso. Agora some as três parcelas.')
  await game.digita(17)
  expect(game.fala()).toBe('Faltou a parcela 3 · 2: são três parcelas.')
  await game.digita(23)
  expect(game.el('O resto')?.textContent).toContain('23')
  await fronteira(game, item, 'diferente', 1)
  await game.close()
})

test('V08 M2: prevê “Aumenta”; x = 2; 10 e 23 voltam; 24; a fronteira', async () => {
  const item = momento(8, 2)
  const game = await mount(item)
  await preve(game, item, 'Aumenta')
  expect(game.container.textContent).toContain('P(x) = x³ + 7x + 2')
  await game.tap('x = 2')
  expect(game.fala()).toBe('Em x = 2 o divisor zera. Calcule P(2) de cabeça e digite o resto.')
  await game.digita(10)
  expect(game.fala()).toBe('10 é P(1), a soma dos coeficientes. Aqui x vale 2, não 1.')
  await game.digita(23)
  expect(game.fala()).toBe('23 era o resto de x³ + 3x + 9. Aqui as parcelas mudaram.')
  await game.digita(24)
  expect(game.el('O resto')?.textContent).toContain('24')
  await fronteira(game, item, 'certa', 2)
  await game.close()
})

test('V09 M1: prevê “Não passa”; a máquina por toques; 3 e 9 voltam; 7, 12, 19; a fronteira', async () => {
  const item = momento(9, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('a₁ = 2, a₂ = 5')
  await game.tap('a₂ = 5')
  await game.tap('Entrada 1 da máquina, vazia')
  expect(game.said.at(-1)).toBe('Isso. E a outra entrada?')
  await game.tap('a₁ = 2')
  await game.tap('Entrada 2 da máquina, vazia')
  expect(game.fala()).toBe(visRecorrenciaFala.cheia(2))
  expect(game.container.textContent).toContain('a₃ = a₂ + a₁ = 5 + 2')
  await game.digita(3)
  expect(game.fala()).toBe('A máquina soma, não subtrai.')
  await game.digita(7)
  expect(game.fala()).toBe('Isso: a₃ = 7. Agora o a₄: quais dois termos vão para a máquina?')
  await game.tap('a₃ = 7')
  await game.tap('Entrada 1 da máquina, vazia')
  await game.tap('a₂ = 5')
  await game.tap('Entrada 2 da máquina, vazia')
  expect(game.fala()).toBe(visRecorrenciaFala.cheia(3))
  await game.digita(9)
  expect(game.fala()).toBe('9 = 7 + 2: pulou o a₂. A regra usa os dois vizinhos de trás.')
  await game.digita(12)
  expect(game.fala()).toBe('Isso: a₄ = 12. Agora o a₅: quais dois termos vão para a máquina?')
  await game.tap('a₄ = 12')
  await game.tap('Entrada 1 da máquina, vazia')
  await game.tap('a₃ = 7')
  await game.tap('Entrada 2 da máquina, vazia')
  await game.digita(19)
  expect(game.el('a₅ = 19') === null).toBe(false)
  await fronteira(game, item, 'certa', 2)
  await game.close()
})

test('V09 M2: prevê “Sobe 3”; sem a máquina; 10 e 11 mostram a conta; 8, 13, 21; a fronteira', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Sobe 3')
  expect(game.el('Entrada 1 da máquina') === null).toBe(true)
  await game.digita(10)
  expect(game.fala()).toBe(
    '10 = 5 + 5: somou o último com ele mesmo. A regra soma os dois anteriores.',
  )
  expect(game.container.textContent).toContain('5 + 5 = 10')
  await game.digita(8)
  expect(game.fala()).toBe('Isso: a₃ = 8. E o a₄?')
  await game.digita(11)
  expect(game.fala()).toBe('11 = 8 + 3: pulou o a₂. Use os dois termos logo antes do a₄.')
  await game.digita(13)
  await game.digita(26)
  expect(game.fala()).toBe(
    '26 = 13 + 13: somou o último com ele mesmo. A regra soma os dois anteriores.',
  )
  await game.digita(21)
  expect(game.el('a₅ = 21') === null).toBe(false)
  await fronteira(game, item, 'diferente', 1)
  await game.close()
})

test('V10 M1: prevê “Passa de 40”; a camada 3 primeiro recusada; seis camadas; 25 volta; 36; a fronteira', async () => {
  const item = momento(10, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa de 40')
  await game.tap('Camada 3')
  await game.tap('Quadrado de lado 0')
  expect(game.said.at(-1)).toBe(visInducaoFala.errada(3, 0))
  expect(game.state().play).toMatchObject({ camadas: [] })
  for (const v of [1, 3, 5, 7, 9, 11]) {
    await game.tap(`Camada ${v}`)
    await game.tap('Quadrado de lado')
  }
  expect(game.fala()).toBe('Lado 6! Quantos quadradinhos somam as 6 camadas? Use o teclado.')
  expect(game.container.textContent).toContain('1 + 3 + 5 + 7 + 9 + 11 =')
  await game.digita(25)
  expect(game.fala()).toBe('25 é o quadrado 5 × 5: falta a camada 11.')
  await game.digita(36)
  await fronteira(game, item, 'diferente', 1)
  await game.close()
})

test('V10 M2: prevê “Mais”; 2k mostra o canto; k² + 1 volta; 48 volta; 49; a fronteira', async () => {
  const item = momento(10, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  expect(game.container.textContent).toContain('k = 6')
  await game.tap('Camada nova: 2k')
  expect(game.said.at(-1)).toBe('2k = 12 cobre os dois braços de 6, mas o canto fica vazio.')
  await game.tap('Camada nova: 2k + 1')
  expect(game.fala()).toBe(visInducaoFala.camadaCerta)
  await game.tap('Quadrado: k² + 1')
  expect(game.said.at(-1)).toBe(
    'k² + 1 só junta 1 quadradinho. Com k = 6 dá 37, e o desenho tem 36 + 13.',
  )
  await game.tap('Quadrado: (k + 1)²')
  expect(game.fala()).toBe('k² + 2k + 1 = (k + 1)². Confira com k = 6: quanto dá 36 + 13?')
  await game.digita(48)
  expect(game.fala()).toBe('36 + 12 esquece o canto: a camada tem 13.')
  await game.digita(49)
  await fronteira(game, item, 'certa', 1)
  await game.close()
})
