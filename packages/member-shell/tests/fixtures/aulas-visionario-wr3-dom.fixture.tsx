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
import { WR3_AULAS } from '@sistemazero/core/activity-games/explorador/wr3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = WR3_AULAS[aula]?.[m - 1]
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
  fronteira: Readonly<{ caso: number; certa: number }>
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
  /** Uma tecla do teclado de toque (nome exato: a tecla “1” não é “10”). */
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
  /** Uma fração: em cima, “Pronto”; embaixo, “Pronto”. */
  const fracao = async (n: number, d: number) => {
    await digita(n)
    await digita(d)
  }
  /** Espera o tempo real (os timers da tela). */
  const espera = async (ms: number) => {
    await act(async () => {
      await new Promise((ok) => setTimeout(ok, ms))
    })
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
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
    fracao,
    espera,
    el,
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação e a comparação da previsão). Um caso que
 * não testa treme e o Zappy diz a fala dele; o caso que testa ganha o selo “testa!”, os casos
 * travam e aparecem a pergunta e as 3 condições; a condição errada fica marcada e o Zappy diz o
 * porquê dela; a certa passa com a festa.
 */
async function testa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  casoErrado: readonly [indice: number, fala: string],
  casoCerto: string,
  condicaoErrada: readonly [indice: number, fala: string],
) {
  const { fronteira } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso: certo, certa } = solucao.fronteira
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(fronteira.pedido ?? K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(fronteira.afirmacao)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  expect(painel()?.textContent).toContain('Toque no caso que testa a afirmação de verdade.')
  const caso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/testa!$/, '') === fronteira.casos[indice])
  const condicao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${fronteira.condicoes[indice]}`)
  expect(condicao(0)).toBeUndefined()
  // Um caso que não testa: treme, e o Zappy diz a fala dele.
  const [errado, falaErrada] = casoErrado
  expect(errado).not.toBe(certo)
  await game.press(caso(errado), `caso ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(caso(errado)?.classList).toContain('fg-wrong')
  expect(condicao(0)).toBeUndefined()
  // O caso que testa: o selo, os casos travam e aparecem a pergunta e as 3 condições.
  await game.press(caso(certo), `caso ${certo}`)
  expect(game.fala()).toBe(casoCerto)
  expect(caso(certo)?.textContent).toBe(`${fronteira.casos[certo]}testa!`)
  expect(caso(errado)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(fronteira.pergunta)
  for (const indice of [0, 1, 2]) expect(condicao(indice)).toBeDefined()
  // Uma condição errada: fica marcada, e o Zappy diz o porquê dela.
  const [errada, porque] = condicaoErrada
  expect(errada).not.toBe(certa)
  await game.press(condicao(errada), `condição ${errada}`)
  expect(game.fala()).toBe(porque)
  expect(game.passou()).toBe(false)
  expect(condicao(errada)?.classList).toContain('fg-wrong')
  expect(condicao(errada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa com a festa.
  await game.press(condicao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(certa)?.disabled).toBe(true)
}

test('V26 M1: prevê “2 vezes”; base 90; 92 volta; 180; três despejos; 90 volta; 60; a fronteira', async () => {
  const item = momento(26, 1)
  const game = await mount(item)
  await preve(game, item, '2 vezes')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  expect(game.fala()).toBe('Duas camadas de 90. Complete o registro: 90 × 2 = ?')
  await game.digita(92)
  expect(game.fala()).toBe('90 + 2 soma. São 2 camadas de 90: 90 × 2.')
  await game.digita(180)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  expect(game.fala()).toBe('Três pirâmides encheram o prisma! Complete: 180 ÷ 3 = ?')
  await game.digita(90)
  expect(game.fala()).toBe(
    '90 é a área da base, e também a metade do prisma. A pirâmide enche um terço.',
  )
  await game.digita(60)
  await testa(
    game,
    item,
    'diferente',
    [0, 'Prisma 180, pirâmide 60: um terço. Este caso só confirma.'],
    'Pirâmide 60, prisma 540: é um nono, não um terço. A afirmação cai!',
    [1, 'No caso, os dois têm base 90 e a pirâmide é um nono: as alturas diferem.'],
  )
  await game.close()
})

test('V26 M2: prevê “Não passa”; base 48; 16 volta; 32; a fronteira', async () => {
  const item = momento(26, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(16)
  expect(game.fala()).toBe('Um terço de 96, e não de 48.')
  await game.digita(32)
  await testa(
    game,
    item,
    'certa',
    [2, 'Aqui muda a altura, não a base: nem testa a afirmação.'],
    'Base 192, altura 2: volume 128, quatro vezes 32. A afirmação cai!',
    [0, 'Em 16 × 12 a altura é 2, e o volume vira 128: quatro vezes 32.'],
  )
  await game.close()
})

test('V27 M1: prevê “Menos que 6”; tira 6 de cada lado; 22 volta; 10, 5 e 16; a fronteira', async () => {
  const item = momento(27, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 6')
  for (let k = 0; k < 6; k++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 16')
  }
  await game.digita(22)
  expect(game.fala()).toBe('22 é 16 mais 6. Tirar é menos: conte o que ficou do lado do 16.')
  await game.digita(10)
  await game.digita(5)
  await game.digita(16)
  await testa(
    game,
    item,
    'certa',
    [0, 'Aqui se tira 6, não se divide: este caso nem testa a afirmação.'],
    '0 ÷ 0 não é um número, e 0 × peça = 0 vale para qualquer peça. A afirmação cai!',
    [2, 'Em 0 × peça = 0 os lados são iguais, e dividir por 0 não dá.'],
  )
  await game.close()
})

test('V27 M2: prevê “Mais”; 6 volta; estrela 8, lua 5 e 18; a fronteira', async () => {
  const item = momento(27, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais')
  await game.digita(6)
  expect(game.fala()).toBe('6 mais 6 dá 12, não 16.')
  await game.digita(8)
  await game.digita(5)
  await game.digita(18)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Sem a lua não dá para conferir as pistas 2 e 3: nem testa a afirmação.'],
    '7 + 6 = 13 confere a pista 2, mas 7 + 7 = 14 na pista 1, não 16. A afirmação cai!',
    [0, '7 e 6 conferem a pista 2, que tem a lua, e falham na pista 1.'],
  )
  await game.close()
})

test('V28 M1: prevê “Outro número”; em ordem; 9 volta; 8, 8; a fronteira', async () => {
  const item = momento(28, 1)
  const game = await mount(item)
  await preve(game, item, 'Outro número')
  await game.tap('Barra 13')
  await game.tap('Lugar: maior')
  await game.tap('Barra 6')
  await game.tap('Lugar: menor')
  await game.digita(8)
  await game.digita(9)
  expect(game.fala()).toBe('9 é a média, a conta dividida. A mediana é a do meio, em ordem.')
  await game.digita(8)
  await testa(
    game,
    item,
    'diferente',
    [1, 'São as mesmas medidas fora de ordem: dá 8 de novo. Nem testa a afirmação.'],
    '4 medidas: o meio fica entre 8 e 12, e a mediana é 10, fora da lista. A afirmação cai!',
    [0, '6, 8, 12 e 13 está em ordem, e a mediana 10 não está na lista.'],
  )
  await game.close()
})

test('V28 M2: prevê “A média”; o 13 vira 31; 15 volta; 8 e 15; a fronteira', async () => {
  const item = momento(28, 2)
  const game = await mount(item)
  await preve(game, item, 'A média')
  await game.tap('O 13 virou 31')
  await game.digita(15)
  expect(game.fala()).toBe('15 é a média, a conta dividida. A mediana é a barra do meio.')
  await game.digita(8)
  await game.digita(15)
  await testa(
    game,
    item,
    'certa',
    [2, 'Em ordem, 2, 8, 13: a mediana fica 8. Este caso também só confirma.'],
    'Em ordem, 6, 13, 20: a mediana passa de 8 para 13. A afirmação cai!',
    [1, 'O 8 virou 20, que é maior, e a mediana passou para 13.'],
  )
  await game.close()
})

test('V29 M1: prevê “Quase iguais”; tira o pedaço; 10, 5; devolve; 11 volta; 6; a fronteira', async () => {
  const item = momento(29, 1)
  const game = await mount(item)
  await preve(game, item, 'Quase iguais')
  await game.tap('Tirar a diferença')
  await game.digita(10)
  await game.digita(5)
  await game.tap('Pedaço da diferença, 1, fora da barra')
  await game.digita(11)
  expect(game.fala()).toBe('11 é a soma dos dois.')
  await game.digita(6)
  await testa(
    game,
    item,
    'certa',
    [1, '11 − 1 = 10, e 10 ÷ 2 = 5: os números são 6 e 5. Este caso só confirma.'],
    '10 − 1 = 9, e 9 ÷ 2 = 4,5: os números são 5,5 e 4,5. A afirmação cai!',
    [1, 'Soma 10 e diferença 1 dá 5,5 e 4,5: não são inteiros.'],
  )
  await game.close()
})

test('V29 M2: prevê “Não passa”; tira o pedaço 4; 7 volta; 9; a fronteira', async () => {
  const item = momento(29, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Pedaço da diferença, 4, na barra do maior')
  await game.digita(7)
  expect(game.fala()).toBe('7 é a metade da soma; o maior tem 4 a mais que o menor.')
  await game.digita(9)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Sem a diferença, o maior pode ser 8, 10, 13… Nem testa a afirmação.'],
    'Metade de 14 é 7, mas o maior é 9: 9 + 5 = 14 e 9 − 5 = 4. A afirmação cai!',
    [2, '14 passa de 10, e metade dá 7; o maior é 9.'],
  )
  await game.close()
})

test('V30 M1: prevê “Dá 24”; o cartão no meio; 10, 8; 24 volta; 21; a fronteira', async () => {
  const item = momento(30, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá 24')
  await game.tap('Cartão: 3 usam A e B')
  await game.tap('Região A e B')
  await game.digita(10)
  await game.digita(8)
  await game.digita(24)
  expect(game.fala()).toBe('Os 3 do meio foram contados duas vezes.')
  await game.digita(21)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Sem ninguém no meio, tirar 0 não muda nada: nem testa a afirmação.'],
    'Já são grupos sem o meio: 10 + 3 + 8 = 21. Tirar 3 daria 18. A afirmação cai!',
    [0, 'Em só A 10, só B 8, há 3 nos dois, e tirar o meio dá 18, não 21.'],
  )
  await game.close()
})

test('V30 M2: prevê “Não passa”; 5 no meio; 17 volta; 22; a fronteira', async () => {
  const item = momento(30, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Região A e B')
  await game.digita(17)
  expect(game.fala()).toBe('Tirou o meio duas vezes.')
  await game.digita(22)
  await testa(
    game,
    item,
    'certa',
    [1, 'Sem meio, 15 + 12 = 27, mais que 15. Também só confirma.'],
    '15 + 5 − 5 = 15: os 5 de B estão todos em A. Não passa de 15. A afirmação cai!',
    [2, 'A tem 15, e o total fica 15: os 5 de B estão dentro de A.'],
  )
  await game.close()
})

test('V31 M1: prevê “1 inteiro”; toque-toque tira; 9 volta; 11 e 6; a fronteira com x e y', async () => {
  const item = momento(31, 1)
  const game = await mount(item)
  await preve(game, item, '1 inteiro')
  await game.tap('2ª barra')
  await game.tap('1ª barra')
  expect(game.fala()).toBe('A parte igual saiu: sobrou 1 inteiro. Complete: 28 − 17 = ?')
  await game.digita(9)
  expect(game.fala()).toBe(
    'Dividir 28 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(11)
  await game.digita(6)
  expect(game.fala()).toBe(
    'x é o inteiro e y, o reduzido. Isso vale sempre? Toque no caso que testa.',
  )
  await testa(
    game,
    item,
    'certa',
    [0, 'Com uma relação só não há duas para comparar: nem testa a afirmação.'],
    '2x + 2y = 34 é x + y = 17 dobrada: 11 e 6, 10 e 7… servem. A afirmação cai!',
    [2, 'Há duas, e mesmo assim 11 e 6 ou 10 e 7 servem nas duas.'],
  )
  await game.close()
})

test('V31 M2: prevê “Não dá mais”; o botão tira; 11 volta; 13 e 8; a fronteira com x e y', async () => {
  const item = momento(31, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá mais')
  await game.tap('Tirar a 2ª da 1ª')
  expect(game.fala()).toBe('Sobrou 1 inteiro. Quanto custa o inteiro?')
  await game.digita(11)
  expect(game.fala()).toBe(
    'Dividir 34 por 3 supõe 3 preços iguais. O reduzido é diferente: veja as barras.',
  )
  await game.digita(13)
  await game.digita(8)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Tirando, sobra x = 13: o y já estava sozinho. Também só confirma.'],
    'Tirando uma da outra, sobra x − y = 5: os dois tipos continuam. A afirmação cai!',
    [0, '34 é maior que 29, e tirando sobra x − y = 5: dois tipos.'],
  )
  await game.close()
})

test('V32 M1: prevê “O + 5”; 22 volta; 12, 6 e 17; a fronteira', async () => {
  const item = momento(32, 1)
  const game = await mount(item)
  await preve(game, item, 'O + 5')
  await game.tap('Desfazer + 5')
  expect(game.fala()).toBe('Desfazer o + 5 é tirar 5. Quanto é 17 − 5?')
  await game.digita(22)
  expect(game.fala()).toBe('Desfazer o + 5 é tirar 5, não somar.')
  await game.digita(12)
  await game.tap('Desfazer × 2')
  await game.digita(6)
  await game.digita(17)
  await testa(
    game,
    item,
    'certa',
    [0, 'Com um passo só não há ordem para trocar: 20 ÷ 4 = 5. Nem testa a afirmação.'],
    'Mesma ordem: (10 − 1) ÷ 2 = 4,5. Mas (4 + 1) × 2 = 10: era 4. A afirmação cai!',
    [1, '10 é par, e desfazer na mesma ordem deu 4,5 em vez de 4.'],
  )
  await game.close()
})

test('V32 M2: prevê “Não: ainda é a soma”; desfaz os dois; 10 volta; 8; a fronteira', async () => {
  const item = momento(32, 2)
  const game = await mount(item)
  await preve(game, item, 'Não: ainda é a soma')
  await game.tap('Desfazer × 3')
  await game.tap('Desfazer + 3')
  await game.digita(10)
  expect(game.fala()).toBe('Confira: (10 + 3) × 3 = 39. O último passo foi × 3.')
  await game.digita(8)
  await testa(
    game,
    item,
    'diferente',
    [2, '33 − 3 = 30 e 30 ÷ 3 = 10: volta também. Só confirma.'],
    '× 0 apaga a entrada: 1, 2 ou 9 saem 5. Não há como voltar. A afirmação cai!',
    [2, '× 0, + 5 tem só 2 passos e mesmo assim não volta.'],
  )
  await game.close()
})
