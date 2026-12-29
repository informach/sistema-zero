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

/**
 * O módulo 1 do Visionário (aulas 1 a 5) com o caso próprio (`wv1-casos.ts`, revisão de
 * 22/12/2026): cada momento do curso (`AULAS_VISIONARIO`) jogado só com toques, da previsão ao fim
 * da fronteira, com um erro típico de cada brinquedo no caminho.
 */

test('V01 M1: prevê “Passa de 850”; o 6 na centena volta; 14 e 806 voltam; 860; a fronteira', async () => {
  const item = momento(1, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa de 850')
  await game.tap('Cartão 6')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  await game.tap('Cartão 8')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 6')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(14)
  expect(game.fala()).toBe(
    'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
  )
  await game.digita(806)
  expect(game.fala()).toBe('Leia na ordem das casas: centena, dezena, unidade.')
  await game.digita(860)
  await testaFronteira(game, item, 'Passa de 850')
  await game.close()
})

test('V01 M2: prevê “Aumenta 10”; 906 volta sem dizer o cartão da dezena; 960; a fronteira', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Aumenta 10')
  await game.tap('Cartão 9')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 6')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '906 não é o maior. A dezena vale mais que a unidade: compare os dois cartões que sobraram.',
  )
  await game.tap('Cartão 6')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await testaFronteira(game, item, 'Aumenta 10')
  await game.close()
})

test('V02 M1: prevê “Um terço”; ÷ 2; 18; ÷ 3; 12 volta; 6; 30 volta; 12; a fronteira', async () => {
  const item = momento(2, 1)
  const game = await mount(item)
  await preve(game, item, 'Um terço')
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 18 peças', 1)
  await game.digita(18)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 6 peças')
  await game.digita(12)
  expect(game.fala()).toBe(
    'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
  )
  await game.digita(6)
  await game.digita(30)
  expect(game.fala()).toBe(
    'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
  )
  await game.digita(12)
  await testaFronteira(game, item, 'Um terço')
  await game.close()
})

test('V02 M2: prevê “Não”; ÷ 2 e ÷ 3; 3 volta; 6; a fronteira', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Não')
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 9 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 3 peças')
  await game.digita(3)
  expect(game.fala()).toBe('O terço é do resto, as peças que sobraram da metade, e não das 18.')
  await game.digita(6)
  await testaFronteira(game, item, 'Não')
  await game.close()
})

test('V03 M1: prevê “Meio”; o bloco; 15 blocos; 3 volta; 2; o círculo volta; a estrela; a fronteira', async () => {
  const item = momento(3, 1)
  const game = await mount(item)
  await preve(game, item, 'Meio')
  await game.tap('Posição 1: círculo')
  await game.tap('Posição 2: estrela')
  await game.tap('Posição 3: quadrado')
  for (let k = 0; k < 15; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 48, depois do 47.')
  await game.digita(2)
  await game.tap('círculo')
  expect(game.fala()).toBe('O círculo abre o bloco: seria sobra 1. Confira a sobra do registro.')
  await game.tap('estrela')
  await testaFronteira(game, item, 'Meio')
  await game.close()
})

test('V03 M2: prevê “Sim”; 17 blocos; a estrela volta; o círculo; a fronteira', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  for (let k = 0; k < 17; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('estrela')
  expect(game.fala()).toBe(
    'A estrela abre o bloco: seria sobra 1. Veja se sobra alguma posição depois dos blocos inteiros.',
  )
  await game.tap('círculo')
  await testaFronteira(game, item, 'Sim')
  await game.close()
})

test('V04 M1: prevê “Mais de meio km”; a régua; 4 cm; 3000 volta; 30000; 30 volta; 300; a fronteira', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de meio km')
  await game.tap('Régua em centímetros')
  await game.tap('4')
  for (let k = 0; k < 4; k++) await game.tap('1 centímetro do mapa')
  await game.digita(3000)
  expect(game.fala()).toBe('Faltou um zero? Confira quanto vale cada um dos cm do segmento.')
  await game.digita(30000)
  await game.digita(30)
  expect(game.fala()).toBe('1 m tem 100 cm, não 1000.')
  await game.digita(300)
  await testaFronteira(game, item, 'Mais de meio km')
  await game.close()
})

test('V04 M2: prevê “Três quintos”; 1 : 4500; 300 volta; 180; a fronteira', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Três quintos')
  await game.tap('Régua em centímetros')
  await game.tap('4')
  for (let k = 0; k < 4; k++) await game.tap('1 centímetro do mapa')
  await game.digita(300)
  expect(game.fala()).toBe(
    'Essa é a distância da escala de antes. Confira quanto vale cada cm agora.',
  )
  await game.digita(180)
  await testaFronteira(game, item, 'Três quintos')
  await game.close()
})

test('V05 M1: prevê “Depois”; 18, 36; 54; mais A até 90; os toques de B; 540 volta; 90; a fronteira', async () => {
  const item = momento(5, 1)
  const game = await mount(item)
  await preve(game, item, 'Depois')
  await game.tap('Sino A: mais 18 segundos')
  await game.tap('Sino A: mais 18 segundos')
  await game.digita(54)
  await game.tap('Sino A: mais 18 segundos')
  await game.tap('Sino A: mais 18 segundos')
  for (let k = 0; k < 3; k++) await game.tap('Apito B: mais 30 segundos')
  await game.digita(540)
  expect(game.fala()).toBe('18 × 30 também é um encontro, mas não o primeiro.')
  await game.digita(90)
  await testaFronteira(game, item, 'Depois')
  await game.close()
})

test('V05 M2: prevê “Sim”; dois de A e dois de B; 20 volta; 60; a fronteira', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  await game.tap('Sino A: mais 15 segundos')
  await game.tap('Sino A: mais 15 segundos')
  await game.tap('Apito B: mais 20 segundos')
  await game.tap('Apito B: mais 20 segundos')
  await game.digita(20)
  expect(game.fala()).toBe('A toca aos 15, 30, 45: não toca aos 20.')
  await game.digita(60)
  await testaFronteira(game, item, 'Sim')
  await game.close()
})
