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

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    pedido?: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  previsao: number
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos caminhos e das razões da situação). Como o palco: o que decide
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia, os 3 caminhos e a
 * comparação com a previsão). Cada caminho que não serve treme e o Zappy diz a fala dele; o
 * caminho certo ganha o selo “mesma ideia”, o Zappy diz por que ele serve e aparecem a pergunta e
 * as 3 razões; cada razão errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situacao(game: Jogo, item: AulaFaiscaMomento, prevista: string) {
  const { previsao, situacao: s } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const resposta = solucao.situacao
  const certa = previsao.opcoes.indexOf(prevista) === solucao.previsao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(s.pedido ?? K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(s.contexto)
  expect(painel()?.textContent).toContain(
    certa
      ? `Sua previsão: ${prevista}. Deu certo!`
      : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`,
  )
  const metodo = (i: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/mesma ideia$/, '') === s.metodos[i])
  const razao = (i: number) =>
    game.buttons(painel()).find((botao) => botao.textContent === `${'ABC'[i]}${s.razoes[i]}`)
  expect([0, 1, 2].every((i) => metodo(i) !== undefined)).toBe(true)
  expect(razao(0)).toBeUndefined()
  // Os caminhos que não usam a mesma matemática: tremem, e o Zappy diz por quê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.metodo)) {
    await game.press(metodo(i), `caminho ${i}`)
    expect(game.fala()).toBe(resposta.falasMetodos[i])
    expect(game.passou()).toBe(false)
    expect(metodo(i)?.classList).toContain('fg-wrong')
    expect(razao(0)).toBeUndefined()
  }
  // O caminho certo: ganha o selo, e aparecem a pergunta e as 3 razões.
  await game.press(metodo(resposta.metodo), 'caminho certo')
  expect(game.fala()).toBe(resposta.falasMetodos[resposta.metodo])
  expect(game.passou()).toBe(false)
  expect(metodo(resposta.metodo)?.textContent).toBe(`${s.metodos[resposta.metodo]}mesma ideia`)
  expect(painel()?.textContent).toContain(s.pergunta)
  expect([0, 1, 2].every((i) => razao(i) !== undefined)).toBe(true)
  // As razões erradas: tremem, e o Zappy diz o porquê.
  for (const i of [0, 1, 2].filter((k) => k !== resposta.certa)) {
    await game.press(razao(i), `razão ${i}`)
    expect(game.fala()).toBe(resposta.falas[i])
    expect(game.passou()).toBe(false)
    expect(razao(i)?.classList).toContain('fg-wrong')
    expect(razao(i)?.getAttribute('aria-pressed')).toBe('true')
  }
  // A certa passa, com a festa.
  await game.press(razao(resposta.certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(resposta.certa)?.disabled).toBe(true)
}

/**
 * O módulo 1 do Realizador (aulas 1 a 6) com o caso próprio (`rv1-casos.ts`, revisão de
 * 22/12/2026): cada momento do curso (`AULAS_REALIZADOR`) jogado só com toques, da previsão ao fim
 * da situação nova, com um erro típico de cada brinquedo no caminho.
 */

test('R01 M1: prevê “Passa de 740”; o 5 na centena volta; 12 e 705 voltam; 750; a situação', async () => {
  const item = momento(1, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa de 740')
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  expect(game.fala()).toBe('Para o maior número, a centena recebe o maior cartão.')
  await game.tap('Cartão 7')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 5')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await game.digita(12)
  expect(game.fala()).toBe(
    'Isso soma os algarismos. Cada um vale pela casa em que está: o da centena vale cem vezes ele.',
  )
  await game.digita(705)
  expect(game.fala()).toBe('Leia na ordem das casas: centena, dezena, unidade.')
  await game.digita(750)
  await situacao(game, item, 'Passa de 740')
  await game.close()
})

test('R01 M2: prevê “Aumenta 10”; 706 volta sem dizer o cartão da dezena; 760; a situação', async () => {
  const item = momento(1, 2)
  const game = await mount(item)
  await preve(game, item, 'Aumenta 10')
  await game.tap('Cartão 7')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 6')
  await game.tap('Casa das unidades')
  expect(game.fala()).toBe(
    '706 não é o maior. A dezena vale mais que a unidade: compare os dois cartões que sobraram.',
  )
  await game.tap('Cartão 6')
  await game.tap('Casa das dezenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  await situacao(game, item, 'Aumenta 10')
  await game.close()
})

test('R02 M1: prevê “Meio”; o bloco; 13 blocos; 3 volta; 2; o quadrado volta; o círculo; a situação', async () => {
  const item = momento(2, 1)
  const game = await mount(item)
  await preve(game, item, 'Meio')
  await game.tap('Posição 1: quadrado')
  await game.tap('Posição 2: círculo')
  await game.tap('Posição 3: estrela')
  for (let k = 0; k < 13; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('Parar aqui')
  await game.digita(3)
  expect(game.fala()).toBe('Com 3 fecha outro bloco: chegaria ao 42, depois do 41.')
  await game.digita(2)
  await game.tap('quadrado')
  expect(game.fala()).toBe('O quadrado abre o bloco: seria sobra 1. Confira a sobra do registro.')
  await game.tap('círculo')
  await situacao(game, item, 'Meio')
  await game.close()
})

test('R02 M2: prevê “Sim”; 18 blocos; o círculo volta; a estrela; a situação', async () => {
  const item = momento(2, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  for (let k = 0; k < 18; k++) await game.tap('Pular mais 1 bloco')
  await game.tap('círculo')
  expect(game.fala()).toBe(
    'O círculo abre o bloco: seria sobra 1. Veja se sobra alguma posição depois dos blocos inteiros.',
  )
  await game.tap('estrela')
  await situacao(game, item, 'Sim')
  await game.close()
})

test('R03 M1: prevê “Um quadrado por coluna”; de frente conta as 3 colunas; 5 volta; 10; a situação', async () => {
  const item = momento(3, 1)
  const game = await mount(item)
  await preve(game, item, 'Um quadrado por coluna')
  await game.tap('Ver de frente')
  await game.tap('Coluna 1. Toque para contar.')
  expect(game.said.at(-1)).toBe('Esta coluna tem 3 cubinhos. E as outras?')
  await game.tap('Coluna 2. Toque para contar.')
  await game.tap('Coluna 3. Toque para contar.')
  expect(game.said.at(-1)).toBe(
    'As 3 colunas contadas. Complete o registro: quantos cubinhos ao todo?',
  )
  await game.digita(5)
  expect(game.fala()).toBe('5 é só a coluna mais alta. As outras também têm cubinhos.')
  await game.digita(10)
  await situacao(game, item, 'Um quadrado por coluna')
  await game.close()
})

test('R03 M2: prevê “Aumenta 3”; o teclado já pede o total; 10 volta; 13; a situação', async () => {
  const item = momento(3, 2)
  const game = await mount(item)
  await preve(game, item, 'Aumenta 3')
  await game.digita(10)
  expect(game.fala()).toBe('10 era o total de antes. Cada coluna ganhou cubinhos: olhe de frente.')
  await game.tap('Ver de frente')
  await game.digita(13)
  await situacao(game, item, 'Aumenta 3')
  await game.close()
})

const FAIXA = 'O desenho: toque aqui para pôr o bloco escolhido'
const PECA = 'Peça de valor desconhecido'

test('R04 M1: prevê “Menos que 6”; monta com o bloco de 2; tira; 14 volta; 10; 5; a situação', async () => {
  const item = momento(4, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 6')
  await game.tap(PECA)
  await game.tap(FAIXA)
  await game.tap(PECA)
  await game.tap(FAIXA)
  await game.tap('Bloco de 2 unidades')
  await game.tap(FAIXA)
  await game.tap('Bloco de 2 unidades, no desenho')
  expect(game.said.at(-1)).toBe(
    'Saíram 2 do desenho e do total. Registro: quanto sobra para as 2 peças?',
  )
  await game.digita(14)
  expect(game.fala()).toBe('Tiramos 2: o total diminui, não aumenta.')
  await game.digita(10)
  await game.digita(5)
  await situacao(game, item, 'Menos que 6')
  await game.close()
})

test('R04 M2: prevê “Menos que antes”; o bloco de 2 é recusado; monta com o de 4; tira; 4 volta; 3; a situação', async () => {
  const item = momento(4, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que antes')
  await game.tap('Bloco de 2 unidades')
  await game.tap(FAIXA)
  expect(game.said.at(-1)).toBe(
    'A pergunta diz 4 unidades a mais, não 2. O desenho guarda os números da pergunta.',
  )
  await game.tap('Bloco de 4 unidades')
  await game.tap(FAIXA)
  await game.tap(PECA)
  await game.tap(FAIXA)
  await game.tap(PECA)
  await game.tap(FAIXA)
  expect(game.said.at(-1)).toBe(
    'O desenho fecha com o total 10. Agora desfaça de trás para frente: toque no bloco que sai primeiro.',
  )
  await game.tap('Bloco de 4 unidades, no desenho')
  await game.digita(4)
  expect(game.fala()).toBe('Essas são as unidades a mais da pergunta, não o valor de uma peça.')
  await game.digita(6)
  expect(game.fala()).toBe('Esse é o valor das 2 peças juntas. Reparta em 2.')
  await game.digita(3)
  expect(game.state().play).toMatchObject({ registro: [3] })
  await situacao(game, item, 'Menos que antes')
  await game.close()
})

const COMECO = 'O começo dos fios: toque aqui para alinhar o fio escolhido'
const METRO = 'Bloco de 1 metro: toque para trocar por cm'

test('R05 M1: prevê “O de 235 cm”; troca os metros; 20 volta; 200; alinha; 233 volta; 35; a situação', async () => {
  const item = momento(5, 1)
  const game = await mount(item)
  await preve(game, item, 'O de 235 cm')
  await game.tap(METRO)
  await game.tap(METRO)
  await game.digita(20)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10. Some os dois blocos.')
  await game.digita(200)
  await game.tap('Fio B, 235 cm')
  await game.tap(COMECO)
  await game.digita(233)
  expect(game.fala()).toBe('235 está em cm e 2 em metros: misturou unidades. 2 m = 200 cm.')
  await game.digita(35)
  await situacao(game, item, 'O de 235 cm')
  await game.close()
})

test('R05 M2: prevê “Diminui”; troca os 4 metros; alinha; 428 e 35 voltam; 32; a situação', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, 'Diminui')
  for (let k = 0; k < 4; k++) await game.tap(METRO)
  await game.tap('Fio B, 432 cm')
  await game.tap(COMECO)
  expect(game.said.at(-1)).toBe('Começos alinhados. Quantos cm o fio B tem a mais?')
  await game.digita(428)
  expect(game.fala()).toBe(
    '432 está em cm e 4 em metros: misturou unidades. Passe os metros para cm.',
  )
  await game.digita(35)
  expect(game.fala()).toBe('Passe 4 m para cm e veja quanto o fio B passa do fio A.')
  await game.digita(32)
  expect(game.state().play).toMatchObject({ registro: [32] })
  await situacao(game, item, 'Diminui')
  await game.close()
})

test('R06 M1: prevê “Nem todos”; marca (1,1); 2 e 3; a soma é recusada; 2 × 3; 6; 4 volta na estrela; 10; 16 volta; 4; a situação', async () => {
  const item = momento(6, 1)
  const game = await mount(item)
  await preve(game, item, 'Nem todos')
  await game.tap('Ponto (1,1)')
  await game.digita(2)
  await game.digita(2)
  expect(game.fala()).toBe(
    '2 são os caminhos até (1,1). Depois dele, conte de novo, com o (1,1) valendo 1.',
  )
  await game.digita(3)
  expect(game.fala()).toBe('2 trechos até (1,1) e 3 depois. Quantos caminhos passam por (1,1)?')
  await game.tap('2 + 3')
  expect(game.said.at(-1)).toBe(
    'Somar conta cada trecho sozinho. Mas cada trecho até (1,1) segue por cada trecho depois dele: são combinações.',
  )
  await game.tap('2 × 3')
  await game.digita(6)
  expect(game.fala()).toBe(
    'Passam 6 por (1,1). E ao todo? O mapa já está somado: toque na estrela.',
  )
  await game.tap('Ponto (3,2), estrela')
  await game.digita(4)
  expect(game.fala()).toBe(
    'Essa é só a entrada de baixo. Some as duas: a de baixo e a da esquerda.',
  )
  await game.digita(10)
  expect(game.fala()).toBe('10 ao todo e 6 passam por (1,1). Quantos evitam esse ponto?')
  await game.digita(16)
  expect(game.fala()).toBe(
    'Isso junta o total e os que passam: os que passam já estão dentro do total. Tire.',
  )
  await game.digita(4)
  expect(game.state().play).toMatchObject({ registro: [2, 3, 6, 10, 4] })
  await situacao(game, item, 'Nem todos')
  await game.close()
})

test('R06 M2: prevê “Entre 13 e 20”; a linha 1 por toque; 3, 6, 10; 14 volta na estrela; 15; a situação', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Entre 13 e 20')
  for (const x of [1, 2, 3, 4]) await game.tap(`Ponto (${x}, 1)`)
  await game.tap('Ponto (1, 2)')
  await game.digita(3)
  await game.tap('Ponto (2, 2)')
  await game.digita(6)
  await game.tap('Ponto (3, 2)')
  await game.digita(10)
  await game.tap('Estrela (4, 2)')
  await game.digita(14)
  expect(game.fala()).toBe('Some as duas entradas: a de baixo e a da esquerda.')
  await game.digita(15)
  expect(game.state().play).toMatchObject({ registro: [3, 6, 10, 15] })
  await situacao(game, item, 'Entre 13 e 20')
  await game.close()
})
