import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { AULAS_ARQUITETO } from '@sistemazero/core/activity-games/aulas-arquiteto'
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
 * botões da previsão, das linhas e dos cartões da revisão). Como o palco: o que decide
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
  /** O elemento com este nome exato (o título da revisão pode ter caracteres especiais). */
  const exato = (label: string) =>
    [...container.querySelectorAll<HTMLElement>('[aria-label]')].find(
      (element) => element.getAttribute('aria-label') === label,
    ) ?? null
  const has = (label: string) => el(label) !== null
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
    exato,
    has,
    said,
    fala: () => falas.at(-1),
    marks: () => marks,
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
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa
 * treme e o Zappy diz por que ela está certa; a linha com o erro fica riscada e aparecem os 3
 * cartões; a correção errada fica marcada e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  certa: number,
  falaCerta: string,
  errado: number,
  falaErrada: string,
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_REVISAO_PEDIDO)
  const painel = () => game.exato(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain('Revise a solução')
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
  expect(revisao.linhas.every((_, i) => linha(i) !== undefined)).toBe(true)
  expect(cartao(0)).toBeUndefined()
  // Uma linha certa: treme, e o Zappy diz por que ela está certa.
  expect(certa).not.toBe(solucao.revisao.errada)
  await game.press(linha(certa), `linha ${certa}`)
  expect(game.fala()).toBe(falaCerta)
  expect(game.passou()).toBe(false)
  expect(linha(certa)?.classList).toContain('fg-wrong')
  expect(linha(certa)?.getAttribute('aria-pressed')).toBe('true')
  expect(cartao(0)).toBeUndefined()
  // A linha com o erro: fica riscada e aparecem os 3 cartões de correção.
  const errada = solucao.revisao.errada
  await game.press(linha(errada), `linha errada ${errada}`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(painel()?.textContent).toContain(revisao.pergunta)
  expect(linha(errada)?.innerHTML).toContain('line-through')
  expect(linha(errada)?.disabled).toBe(true)
  expect([0, 1, 2].every((i) => cartao(i) !== undefined)).toBe(true)
  // A correção errada: fica marcada, e o Zappy diz o porquê.
  expect(errado).not.toBe(solucao.revisao.certo)
  await game.press(cartao(errado), `correção ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(cartao(errado)?.classList).toContain('fg-wrong')
  expect(cartao(errado)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa, com a festa.
  await game.press(cartao(solucao.revisao.certo), 'correção certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(solucao.revisao.certo)?.disabled).toBe(true)
}

test('A01 M1: prevê “Na unidade”; o 5 na centena volta; 9, 5, 0; 14 volta; 950; a revisão', async () => {
  const item = momento(1, 1)
  const game = await mount(item)
  await preve(game, item, 'Na unidade')
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  await game.tap('Cartão 9')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 5')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(14)
  expect(game.fala()).toBe(
    'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
  )
  await game.digita(950)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: a centena é a casa que vale mais.',
    1,
    'Muda, sim: na dezena o 0 vale 0 × 10, e o 5 valeria 5 × 10. O zero desperdiça a casa.',
  )
  await game.close()
})

test('A01 M2: prevê “Valem o mesmo”; 707 volta; 770 com os dois setes; a revisão', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Valem o mesmo')
  await game.tap('Cartão 7', 0)
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 7', 1)
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '707 não é o maior. A dezena vale mais que a unidade: o 7 rende mais nas dezenas.',
  )
  await game.tap('Cartão 7', 1)
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await revisa(
    game,
    item,
    'diferente',
    1,
    'Esta está certa: é o que sobra para a dezena e a unidade.',
    0,
    'Na unidade o 7 vale só 7. Na dezena vale 70.',
  )
  await game.close()
})

test('A02 M1: prevê “Mais que um quarto”; ÷ 2; 15; ÷ 3; 10 volta; 5; 25 volta; 10; a revisão', async () => {
  const item = momento(2, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que um quarto')
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 15 peças', 1)
  await game.digita(15)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 5 peças')
  await game.digita(10)
  expect(game.fala()).toBe(
    'Esse é o terço da barra toda. O inteiro agora é o que restou da metade.',
  )
  await game.digita(5)
  await game.digita(25)
  expect(game.fala()).toBe(
    'A metade usada também saiu da barra. Conte só as peças que não estão cinza.',
  )
  await game.digita(10)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: metade de 30 é 15, e as outras 15 ficam.',
    0,
    'A conta está certa, mas o terço é do que restou, e não das 30.',
  )
  await game.close()
})

test('A02 M2: prevê “Um terço”; 36 peças; ÷ 2 e ÷ 3; 24 volta; 12; a revisão', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Um terço')
  await game.tap('Cortar em 2 partes iguais')
  await game.tap('Parte de 18 peças', 1)
  await game.tap('Cortar em 3 partes iguais')
  await game.tap('Parte de 6 peças')
  await game.digita(24)
  expect(game.fala()).toBe('O terço é do resto, as peças que sobraram da metade, e não das 36.')
  await game.digita(12)
  await revisa(
    game,
    item,
    'certa',
    1,
    'Esta está certa: o terço é do que restou, 18.',
    2,
    'Falta a metade usada: 18 + 6 + 30 = 54, mais que 36.',
  )
  await game.close()
})

test('A03 M1: prevê “Fim”; o bloco; 12 blocos; 3 volta; 2; a estrela volta; o círculo; a revisão', async () => {
  const item = momento(3, 1)
  const game = await mount(item)
  await preve(game, item, 'Fim')
  await game.tap('Posição 1: estrela')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: quadrado')
  for (let k = 0; k < 12; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 39, depois do 38.')
  await game.digita(2)
  await game.tap('estrela')
  expect(game.fala()).toBe('A estrela abre o bloco: seria sobra 1. Confira a sobra do registro.')
  await game.tap('círculo')
  await revisa(
    game,
    item,
    'diferente',
    1,
    'Esta está certa: 12 × 3 = 36, e de 36 até 38 faltam 2.',
    2,
    'Contar o que mais aparece não diz quem está no 38. O resto por 3 diz.',
  )
  await game.close()
})

test('A03 M2: prevê “Sim”; o bloco começa no círculo; 14 blocos; o círculo volta; a estrela; a revisão', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  for (let k = 0; k < 14; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('círculo')
  expect(game.fala()).toBe(
    'O círculo abre o bloco. Veja se sobra alguma posição depois dos blocos inteiros.',
  )
  await game.tap('estrela')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: 14 blocos de 3 chegam ao 42, sem sobra.',
    2,
    'O 14 conta os blocos, não é uma posição do caso. E o 14 deixa sobra 2; o 42, sobra 0.',
  )
  await game.close()
})

test('A04 M1: prevê “Mais de 10”; a tabela 3 × 4; 11 volta; 12; 10 volta; 11; a revisão', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 10')
  for (const s of ['estrela', 'lua', 'coração']) await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(11)
  expect(game.fala()).toBe(
    'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  )
  await game.digita(12)
  await game.digita(10)
  expect(game.fala()).toBe('Só um par é proibido. Tire só ele.')
  await game.digita(11)
  await revisa(
    game,
    item,
    'certa',
    2,
    'Esta está certa: só a casa do cadeado é proibida.',
    2,
    'O proibido não pode ser feito. Ele sai da conta.',
  )
  await game.close()
})

test('A04 M2: prevê “Chegam”; a tabela 4 × 5; 12 volta; 19; a revisão', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Chegam')
  for (const s of ['estrela', 'lua', 'coração', 'gota'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  await game.digita(12)
  expect(game.fala()).toBe('Só sai a casa do cadeado, não a linha e a coluna dela.')
  await game.digita(19)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: a tabela 4 por 5 tem 20 casas.',
    1,
    'A lua em outra moldura é permitida. Só um par é proibido.',
  )
  await game.close()
})
