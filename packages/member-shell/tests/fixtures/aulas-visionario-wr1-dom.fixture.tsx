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
import { WR1_AULAS } from '@sistemazero/core/activity-games/explorador/wr1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = WR1_AULAS[aula]?.[m - 1]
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
  previsao: number
  fronteira: Readonly<{
    caso: number
    falasCasos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos casos e das condições da fronteira). Como o palco: o que decide
 * (`onDecide`, ou uma mudança que `faiscaGameDecides` reconhece) guarda a jogada e o servidor
 * confere; as marcas voltam para a tela e passar trava o jogo.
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
  /** Uma tecla do teclado de toque (dentro do “Teclado de números”, quando ele tem esse nome). */
  const tecla = async (nome: string) => {
    const teclado = container.querySelector('[aria-label="Teclado de números"]') ?? container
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação, os 3 casos e a comparação com a
 * previsão). Cada caso que não testa treme e o Zappy diz a fala dele; o caso certo ganha o selo
 * “testa!”, o Zappy diz por que a afirmação cai e aparecem a pergunta e as 3 condições; cada
 * condição errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function testaFronteira(game: Jogo, item: AulaFaiscaMomento, prevista: string) {
  const { previsao, fronteira } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const resposta = solucao.fronteira
  const certa = previsao.opcoes.indexOf(prevista) === solucao.previsao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(fronteira.afirmacao)
  expect(painel()?.textContent).toContain('Toque no caso que testa a afirmação de verdade.')
  expect(painel()?.textContent).toContain(
    certa
      ? `Sua previsão: ${prevista}. Deu certo!`
      : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`,
  )
  const caso = (i: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          botao.textContent === fronteira.casos[i] ||
          botao.textContent === `${fronteira.casos[i]}testa!`,
      )
  const condicao = (i: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[i]}${fronteira.condicoes[i]}`)
  expect([0, 1, 2].every((i) => caso(i) !== undefined)).toBe(true)
  expect(condicao(0)).toBeUndefined()
  // Os casos que não testam: tremem, e o Zappy diz por quê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.caso)) {
    await game.press(caso(i), `caso ${i}`)
    expect(game.fala()).toBe(resposta.falasCasos[i])
    expect(game.passou()).toBe(false)
    expect(caso(i)?.classList).toContain('fg-wrong')
    expect(caso(i)?.getAttribute('aria-pressed')).toBe('true')
    expect(condicao(0)).toBeUndefined()
  }
  // O caso que testa: ganha o selo, e aparecem a pergunta e as 3 condições.
  await game.press(caso(resposta.caso), 'caso certo')
  expect(game.fala()).toBe(resposta.falasCasos[resposta.caso])
  expect(game.passou()).toBe(false)
  expect(caso(resposta.caso)?.textContent).toBe(`${fronteira.casos[resposta.caso]}testa!`)
  expect(caso(resposta.caso)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(fronteira.pergunta)
  expect([0, 1, 2].every((i) => condicao(i) !== undefined)).toBe(true)
  // As condições erradas: tremem, e o Zappy diz o porquê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.certa)) {
    await game.press(condicao(i), `condição ${i}`)
    expect(game.fala()).toBe(resposta.falas[i])
    expect(game.passou()).toBe(false)
    expect(condicao(i)?.classList).toContain('fg-wrong')
    expect(condicao(i)?.getAttribute('aria-pressed')).toBe('true')
  }
  // A certa passa, com a festa.
  await game.press(condicao(resposta.certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(resposta.certa)?.disabled).toBe(true)
}

async function poe(game: Jogo, s: number, p: number) {
  await game.tap(`Separador ${s}`)
  await game.tap(`Posição ${p}`)
}

test('V01 M1: prevê “Não passa”; o 3 na centena volta; 430; 7 volta; a fronteira', async () => {
  const item = momento(1, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Cartão 3')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  await game.tap('Cartão 4')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 3')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(7)
  expect(game.fala()).toBe('4 + 3 + 0 soma os algarismos. Cada um vale pela casa: 400, 30 e 0.')
  await game.digita(430)
  await testaFronteira(game, item, 'Não passa')
  await game.close()
})

test('V01 M2: prevê “Fica maior”; 504 volta; 540; a fronteira', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica maior')
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 4')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '504 não é o maior. A dezena vale mais que a unidade: o 4 rende mais nas dezenas.',
  )
  await game.tap('Cartão 4')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await testaFronteira(game, item, 'Fica maior')
  await game.close()
})

test('V02 M1: prevê “Mais que 6”; metade; o terço do resto; 4 volta; sobram 4; a fronteira', async () => {
  const item = momento(2, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 6')
  await game.tap('Cortar depois da peça 6')
  await game.tap('Parte de 6 peças', 1)
  await game.digita(6)
  await game.tap('Cortar depois da peça 2')
  await game.tap('Cortar depois da peça 4')
  await game.tap('Parte de 2 peças')
  await game.digita(4)
  expect(game.fala()).toBe('4 é o terço de 12. O inteiro agora é o resto: 6.')
  await game.digita(2)
  await game.digita(4)
  await testaFronteira(game, item, 'Mais que 6')
  await game.close()
})

test('V02 M2: prevê “Sim, o dobro”; ÷ 2 e ÷ 3; 4 volta; 8; a fronteira', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim, o dobro')
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 12 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 4 peças')
  await game.digita(4)
  expect(game.fala()).toBe('O terço é do resto, 12 peças, não das 24.')
  await game.digita(8)
  await testaFronteira(game, item, 'Sim, o dobro')
  await game.close()
})

test('V03 M1: prevê “Meio”; o bloco; 7 blocos; 3 volta; 2; o círculo; a fronteira', async () => {
  const item = momento(3, 1)
  const game = await mount(item)
  await preve(game, item, 'Meio')
  await game.tap('Posição 1: estrela')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: quadrado')
  for (let k = 0; k < 7; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 24.')
  await game.digita(2)
  await game.tap('estrela')
  expect(game.fala()).toBe('Sobra 2: é o 2º do bloco.')
  await game.tap('círculo')
  await testaFronteira(game, item, 'Meio')
  await game.close()
})

test('V03 M2: prevê “Não”; 10 blocos; o círculo volta; o quadrado; a fronteira', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Não')
  for (let k = 0; k < 10; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('círculo')
  expect(game.fala()).toBe('Círculo fica no meio do bloco.')
  await game.tap('quadrado')
  await testaFronteira(game, item, 'Não')
  await game.close()
})

test('V04 M1: prevê “Menos de 100 m”; a régua; 3 cm; 6000 cm; 600 volta; 60; a fronteira', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 100 m')
  await game.tap('Régua em centímetros')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(6000)
  await game.digita(600)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(60)
  await testaFronteira(game, item, 'Menos de 100 m')
  await game.close()
})

test('V04 M2: prevê “Cai pela metade”; 1 : 4000; 12000 volta; 120; a fronteira', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Cai pela metade')
  await game.tap('Régua em centímetros')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(12000)
  expect(game.fala()).toBe('Isso está em centímetros. A pergunta pede metros.')
  await game.digita(120)
  await testaFronteira(game, item, 'Cai pela metade')
  await game.close()
})

test('V05 M1: prevê “Antes”; 12, 24; 36; os toques de B; 216 volta; 36; a fronteira', async () => {
  const item = momento(5, 1)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  await game.tap('Sino A: mais 12 segundos')
  await game.tap('Sino A: mais 12 segundos')
  await game.digita(36)
  await game.tap('Apito B: mais 18 segundos')
  await game.tap('Apito B: mais 18 segundos')
  await game.digita(216)
  expect(game.fala()).toBe('12 × 18 também é um encontro, mas não o primeiro.')
  await game.digita(36)
  await testaFronteira(game, item, 'Antes')
  await game.close()
})

test('V05 M2: prevê “Só em 16 × 24”; dois de A e dois de B; 96 volta; 48; a fronteira', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, 'Só em 16 × 24')
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Apito B: mais 24 segundos')
  await game.tap('Apito B: mais 24 segundos')
  await game.digita(96)
  expect(game.fala()).toBe('Também é encontro, mas antes já tocaram juntos.')
  await game.digita(48)
  await testaFronteira(game, item, 'Só em 16 × 24')
  await game.close()
})

test('V06 M1: prevê “Nenhum”; 4 e 3, 6 e 1 recusados; 5 e 2; 3, 4, 21 voltam; 10; a fronteira', async () => {
  const item = momento(6, 1)
  const game = await mount(item)
  await preve(game, item, 'Nenhum')
  await game.tap('Par 4 e 3')
  expect(game.said.at(-1)).toBe('4 + 3 = 7, mas 4 − 3 = 1: diferença 1, não 3.')
  await game.tap('Par 6 e 1')
  expect(game.fala()).toBeUndefined()
  await game.tap('Par 5 e 2')
  expect(game.fala()).toBe('5 − 2 = 3: o ponto cai na linha. Volte ao enunciado: 5 + 2 = ?')
  await game.digita(3)
  expect(game.fala()).toBe('3 é a diferença. Aqui é a soma: o maior mais o menor.')
  await game.digita(7)
  await game.digita(3)
  expect(game.fala()).toBe(
    'As duas batem. Só esse par serve? Some as duas condições: o menor se cancela.',
  )
  await game.digita(4)
  expect(game.fala()).toBe('7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.')
  await game.digita(21)
  expect(game.fala()).toBe('Junte as condições somando, não multiplicando.')
  await game.digita(10)
  await testaFronteira(game, item, 'Nenhum')
  await game.close()
})

test('V06 M2: prevê “Iguais”; 5 e 3 recusado; 4 e 4 confere as duas; 8 e 0 voltam; 4; a fronteira', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Iguais')
  await game.tap('Par 5 e 3')
  expect(game.said.at(-1)).toBe('5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 0.')
  await game.tap('Par 4 e 4')
  expect(game.fala()).toBe('4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma dos dois. O maior é um número só.')
  await game.digita(0)
  expect(game.fala()).toBe('0 é a diferença. O maior é um dos números do par.')
  await game.digita(4)
  await testaFronteira(game, item, 'Iguais')
  await game.close()
})

test('V07 M1: prevê “Nunca alcança”; avança x; empate em 5; 12 e 9 voltam; 7, 5; a fronteira', async () => {
  const item = momento(7, 1)
  const game = await mount(item)
  await preve(game, item, 'Nunca alcança')
  for (let k = 0; k < 6; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 6: f dá 14 e g dá 13. Agora f passou de g.')
  await game.tap('x = 5: f dá 12, g dá 12')
  expect(game.fala()).toBe(
    'Empate em x = 5: as duas dão 12. Confira pela regra: tire x dos dois lados.',
  )
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.')
  await game.digita(7)
  expect(game.fala()).toBe('x + 2 = 7. Agora tire 2 dos dois lados: x = ?')
  await game.digita(9)
  expect(game.fala()).toBe('Tire 2, não some: 7 menos 2.')
  await game.digita(5)
  await testaFronteira(game, item, 'Nunca alcança')
  await game.close()
})

test('V07 M2: prevê “Antes”; empate em 4; 12 e 8 voltam; 4; a fronteira', async () => {
  const item = momento(7, 2)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  for (let k = 0; k < 4; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 4: f dá 12 e g dá 12. Achou? Toque na coluna.')
  await game.tap('x = 4: f dá 12, g dá 12')
  expect(game.fala()).toBe('As duas dão 12 nessa coluna. Para qual x? Responda com a entrada.')
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída das duas regras. A pergunta pede a entrada x.')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a saída de g em x = 0. Leia o x da coluna do empate.')
  await game.digita(4)
  await testaFronteira(game, item, 'Antes')
  await game.close()
})

test('V11 M1: prevê “9”; toque-toque; as 6 filas; 12 e 9 voltam; 6; a fronteira', async () => {
  const item = momento(11, 1)
  const game = await mount(item)
  await preve(game, item, '9')
  await poe(game, 1, 1)
  await poe(game, 2, 2)
  expect(game.said.at(-1)).toBe('Nova: 0, 0, 2. Monte outra fila.')
  for (const [a, b] of [
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
    [3, 4],
  ] as const) {
    await poe(game, 1, a)
    await poe(game, 2, b)
  }
  expect(game.fala()).toBe(
    'Todas na lista! Agora conte sem listar: 4 posições, escolha 2. 4 × 3 ÷ 2 = ?',
  )
  await game.digita(12)
  expect(game.fala()).toBe(
    '4 × 3 = 12 conta cada fila 2 vezes: os separadores são iguais. Divida por 2.',
  )
  await game.digita(9)
  expect(game.fala()).toBe('3 × 3 = 9 trata os 2 objetos como diferentes. Confira na lista.')
  await game.digita(6)
  await testaFronteira(game, item, '9')
  await game.close()
})

test('V11 M2: prevê “Mais que dobram”; a fila 1, 2, 1; 30 e 3 voltam; 15; a fronteira', async () => {
  const item = momento(11, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais que dobram')
  await poe(game, 1, 2)
  await poe(game, 2, 5)
  expect(game.fala()).toBe('Esta fila é a distribuição 1, 2, 1. Quantas filas diferentes existem?')
  await game.digita(30)
  expect(game.fala()).toBe(
    '6 × 5 = 30 conta cada fila 2 vezes: trocar os separadores dá a mesma fila.',
  )
  await game.digita(3)
  expect(game.fala()).toBe('Caixa vazia vale: a fila 4, 0, 0 também conta. 3 é sem caixa vazia.')
  await game.digita(15)
  await testaFronteira(game, item, 'Mais que dobram')
  await game.close()
})

test('V12 M1: prevê “Mais de 7”; a linha enche; 9 volta; 10 e 9; a fronteira', async () => {
  const item = momento(12, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 7')
  await game.tap('Símbolo estrela: testar cada moldura')
  await game.tap('Símbolo lua: testar cada moldura')
  await game.digita(9)
  expect(game.fala()).toBe(
    '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  )
  await game.digita(10)
  await game.digita(9)
  await testaFronteira(game, item, 'Mais de 7')
  await game.close()
})

test('V12 M2: prevê “Não passa”; a tabela 4 × 4; 8 volta; 15; a fronteira', async () => {
  const item = momento(12, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (const s of ['estrela', 'lua', 'coração', 'gota'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(8)
  expect(game.fala()).toBe('4 mais 4 conta as peças, não os pares.')
  await game.digita(15)
  await testaFronteira(game, item, 'Não passa')
  await game.close()
})

test('V13 M1: prevê “Bastam”; o pior caso, 3 + 3; mais uma; 6 volta; 7; a fronteira', async () => {
  const item = momento(13, 1)
  const game = await mount(item)
  await preve(game, item, 'Bastam')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 1')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 2')
  expect(game.fala()).toBe('3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?')
  await game.digita(6)
  await game.tap('Caixa 1')
  await game.digita(6)
  expect(game.fala()).toBe('Com 6 dá para não ter 4. Conte a peça a mais.')
  await game.digita(7)
  await testaFronteira(game, item, 'Bastam')
  await game.close()
})

test('V13 M2: prevê “Menos de 14”; 12 no pior caso; a 13ª; 12 volta; 13; a fronteira', async () => {
  const item = momento(13, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos de 14')
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4']) await game.tap(caixa)
  await game.tap('Caixa 3')
  await game.digita(12)
  expect(game.fala()).toBe('Com 12 todas ficam com 3.')
  await game.digita(13)
  await testaFronteira(game, item, 'Menos de 14')
  await game.close()
})
