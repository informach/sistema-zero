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
import { visTabelaFala } from '@sistemazero/core/activity-games/explorador/w4'
import { W4_AULAS } from '@sistemazero/core/activity-games/explorador/w4-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = W4_AULAS[aula]?.[m - 1]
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

const casa = (game: Jogo, label: string) => game.el(label)
const anima = (game: Jogo, label: string) => casa(game, label)?.style.animation ?? ''
const teclado = (game: Jogo) => game.el('Teclado de números')

test('V20 M1: prevê “Não passa”; a tabela das moedas; 3, 2 voltam; 4; 4, 2, 1 voltam; 3; a fronteira', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(game.container.textContent).toContain('casos com cara, de todos')
  expect(teclado(game)).toBeNull()
  // A face da 1ª moeda preenche a linha.
  await game.tap('1ª moeda: cara. Testar as faces da 2ª')
  expect(game.said.at(-1)).toBe('A 1ª deu cara: a 2ª pode dar cara ou coroa. Agora a outra face.')
  expect(casa(game, 'cara na 1ª, cara na 2ª')?.getAttribute('aria-pressed')).toBe('true')
  expect(casa(game, 'cara na 1ª, coroa na 2ª')?.getAttribute('aria-pressed')).toBe('true')
  expect(casa(game, 'coroa na 1ª, cara na 2ª')?.getAttribute('aria-pressed')).toBe('false')
  // O par repetido treme; a linha cheia avisa.
  await game.tap('cara na 1ª, coroa na 2ª')
  expect(game.said.at(-1)).toBe('Esse par já está na tabela.')
  expect(casa(game, 'cara na 1ª, coroa na 2ª')?.classList).toContain('fg-wrong')
  await game.tap('1ª moeda: cara. Testar as faces da 2ª')
  expect(game.said.at(-1)).toBe('Essa linha já está completa.')
  // Coroa-coroa entra com o X: sem cara.
  await game.tap('coroa na 1ª, coroa na 2ª')
  expect(game.said.at(-1)).toBe(visTabelaFala.semCara)
  expect(game.container.textContent).toContain('sem cara')
  expect(game.fala()).toBeUndefined()
  // A tabela cheia abre o registro “2 × 2 = ☐”.
  await game.tap('coroa na 1ª, cara na 2ª')
  expect(game.said.at(-1)).toBe(
    'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?',
  )
  expect(game.state().play).toMatchObject({ casas: [0, 1, 3, 2] })
  expect(teclado(game)).not.toBeNull()
  expect(game.container.textContent).toContain('2 × 2 =')
  await game.tap('cara na 1ª, cara na 2ª')
  expect(game.said.at(-1)).toBe('Agora complete com o teclado.')
  // 3 e 2 voltam, com as 2 casas de cada linha à vista.
  await game.digita(3)
  expect(game.fala()).toBe(
    '3 conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
  )
  expect(game.el('Todos os casos')?.classList).toContain('fg-wrong')
  const contas = () =>
    [...game.container.querySelectorAll('[data-conta]')].map((e) => e.textContent).join(',')
  expect(contas()).toBe('2,2')
  await game.digita(2)
  expect(game.fala()).toBe('2 são as moedas. Cada uma tem 2 faces: conte as casas, 2 linhas de 2.')
  await game.tecla('4')
  await game.tecla('1')
  expect(game.said.at(-1)).toBe('Cabe só 1 algarismo aqui.')
  await game.tecla('Pronto')
  expect(game.fala()).toBe('Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem cara.')
  expect(game.container.textContent).toContain('casos com cara, de 4')
  // “4 − 1 = ☐”: 4 pisca o X; 2 e 1 mostram as casas com cara de cada linha.
  await game.digita(4)
  expect(game.fala()).toBe('4 conta também coroa-coroa, que não tem cara. Tire esse caso.')
  expect(anima(game, 'coroa na 1ª, coroa na 2ª')).toContain('w4-pulsa')
  await game.digita(2)
  expect(game.fala()).toBe('Cara-coroa e coroa-cara são casos diferentes, e os dois têm cara.')
  expect(contas()).toBe('2,1')
  await game.digita(1)
  expect(game.fala()).toBe('Ao menos uma cara vale também para as casas com uma cara só.')
  expect(game.el('Casos com cara')?.classList).toContain('fg-wrong')
  // 3: os casos com cara se numeram, a chance fica 3/4 e abre a fronteira.
  await game.digita(3)
  expect(game.state().play).toMatchObject({ registro: [4, 3] })
  expect(game.container.querySelectorAll('[data-numero]')).toHaveLength(3)
  expect(game.container.textContent).toContain('3 casos com cara, de 4')
  expect(teclado(game)).toBeNull()
  await fronteira(game, item, 'diferente', [0, 2], 0)
  await game.close()
})

test('V20 M2: prevê “A 7 tem mais”; a tabela dos dados; marca a soma 7; 11, 36, 7 voltam; 6; a fronteira', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'A 7 tem mais')
  const painel = () => game.el('Pares na tabela') ?? game.el('Casas com soma 7')
  expect(painel()?.textContent).toContain('0 de 36')
  expect(game.container.textContent).not.toContain('chance da soma 7')
  // O 1º dado preenche a linha com as somas.
  await game.tap('1º dado: 1. Preencher a linha')
  expect(game.said.at(-1)).toBe('O 1º dado deu 1: somas de 2 a 7. Faltam 30 casas.')
  expect(casa(game, '1 e 1')?.textContent).toBe('2')
  expect(casa(game, '1 e 6')?.textContent).toBe('7')
  expect(casa(game, '2 e 1')?.textContent).toBe('')
  expect(painel()?.textContent).toContain('6 de 36')
  // Uma casa só; a repetida treme.
  await game.tap('2 e 3')
  expect(game.said.at(-1)).toBe('2 + 3 = 5.')
  expect(casa(game, '2 e 3')?.textContent).toBe('5')
  await game.tap('1 e 6')
  expect(game.said.at(-1)).toBe('Esse par já está na tabela.')
  for (const n of [2, 3, 4, 5, 6]) await game.tap(`1º dado: ${n}. Preencher a linha`)
  expect(game.said.at(-1)).toBe('Tabela pronta. Agora toque nas casas com soma 7.')
  expect((game.state().play as Readonly<{ casas: readonly number[] }>).casas).toHaveLength(36)
  expect(painel()?.textContent).toContain('casas com soma 7')
  expect(teclado(game)).toBeNull()
  await game.tap('1º dado: 3. Preencher a linha')
  expect(game.said.at(-1)).toBe('Agora toque nas casas com soma 7.')
  // Outra soma treme, com a conta.
  await game.tap('3 e 5')
  expect(game.said.at(-1)).toBe('3 + 5 = 8, e não 7.')
  expect(casa(game, '3 e 5')?.classList).toContain('fg-wrong')
  await game.tap('1 e 6')
  expect(game.said.at(-1)).toBe('1 + 6 = 7. Achou 1.')
  expect(casa(game, '1 e 6')?.getAttribute('aria-pressed')).toBe('true')
  await game.tap('1 e 6')
  expect(game.said.at(-1)).toBe('Essa casa já está marcada.')
  for (const par of ['2 e 5', '3 e 4', '4 e 3', '5 e 2']) await game.tap(par)
  expect(game.said.at(-1)).toBe('5 + 2 = 7. Já são 5.')
  expect(painel()?.textContent).toContain('5 de 36')
  expect(teclado(game)).toBeNull()
  // A 6ª casa abre “1/☐”.
  await game.tap('6 e 1')
  expect(game.said.at(-1)).toBe('6 casas com soma 7, entre 36. A chance é 1 em quantas?')
  expect(game.fala()).toBeUndefined()
  expect(teclado(game)).not.toBeNull()
  expect(game.container.textContent).toContain('chance da soma 7')
  // 11 (as somas equiprováveis), 36 e 7 voltam; as casas da soma 7 piscam.
  await game.digita(11)
  expect(game.fala()).toBe(
    'Há 11 somas, de 2 a 12, mas não valem igual: a 7 tem 6 casas; a 2, só 1.',
  )
  expect(anima(game, '1 e 6')).toContain('w4-pulsa')
  expect(anima(game, '3 e 5')).toBe('')
  await game.digita(36)
  expect(game.fala()).toBe('36 são todos os pares. A soma 7 tem 6 deles: 6 em 36 é 1 em quantas?')
  await game.digita(7)
  expect(game.fala()).toBe('7 é a soma pedida. A chance vem das casas: 6 em 36.')
  expect(game.el('Chance da soma 7: 1 em')?.classList).toContain('fg-wrong')
  await game.digita(6)
  expect(game.state().play).toMatchObject({ registro: [6] })
  await fronteira(game, item, 'certa', [0, 1], 1)
  await game.close()
})
