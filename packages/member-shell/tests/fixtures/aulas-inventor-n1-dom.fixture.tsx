import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { invParidadeFala, invRestosFala } from '@sistemazero/core/activity-games/explorador/n1'
import { N1_AULAS } from '@sistemazero/core/activity-games/explorador/n1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = N1_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  porque: Readonly<{ pergunta: string; itens: readonly string[] }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  previsao: number
  porque: Readonly<{ certo: number; falas: readonly string[] }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e do “Por quê?”). Como o palco: o que decide (`onDecide`, ou uma mudança que
 * `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a conferência
 * do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
 * Depois do brinquedo certo: o “Por quê?” abre (com a comparação da previsão); o cartão errado
 * fica marcado e o Zappy diz o porquê dele; o certo passa com a festa.
 */
async function explica(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  errado: number,
  falaErrada: string,
) {
  const { porque } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(porque.pergunta)
  const painel = game.el(porque.pergunta)
  expect(painel).not.toBeNull()
  expect(painel?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const cartao = (indice: number) =>
    game
      .buttons(game.el(porque.pergunta) ?? undefined)
      .find((botao) => botao.textContent === `${'ABC'[indice]}${porque.itens[indice]}`)
  expect(errado).not.toBe(solucao.porque.certo)
  await game.press(cartao(errado), `cartão ${errado}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(cartao(errado)?.classList).toContain('fg-wrong')
  expect(cartao(errado)?.getAttribute('aria-pressed')).toBe('true')
  await game.press(cartao(solucao.porque.certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(solucao.porque.certo)?.disabled).toBe(true)
}

/** Deixa o tempo passar dentro do `act` (a volta do ponteiro no relógio de restos). */
const espera = (ms: number) => act(async () => new Promise((fim) => setTimeout(fim, ms)))
/** Espera o ponteiro parar (cada `act` deixa a volta andar um passo). */
async function ateParar(game: Jogo) {
  for (let k = 0; k < 80 && !game.said.at(-1)?.startsWith('Parou!'); k++) await espera(150)
}

test('I05 M1: prevê “Sobra”; cinco grupos de 3; a sobra; 4 volta; 5 e 1; o porquê', async () => {
  const item = momento(5, 1)
  const config = item.config as Parameters<typeof invRestosFala.grupo>[0]
  const game = await mount(item)
  await preve(game, item, 'Sobra')
  await game.tap('Mais um grupo de 3')
  expect(game.said.at(-1)).toBe(invRestosFala.grupo(config, 1))
  await game.tap('Peça no grupo 1')
  expect(game.said.at(-1)).toBe('Essa já está num grupo.')
  // Tocar numa peça solta também faz um grupo.
  await game.tap('Peça solta')
  for (let k = 0; k < 3; k++) await game.tap('Mais um grupo de 3')
  expect(game.said.at(-1)).toBe('5 grupos. Ainda cabe outro? Tente mais um grupo de 3.')
  expect(game.state().play).toMatchObject({ grupos: 5, viuSobra: false })
  await game.tap('Mais um grupo de 3')
  expect(game.fala()).toBe(invRestosFala.sobra(config))
  expect(game.el('Peça da sobra')).not.toBeNull()
  await game.digita(4)
  expect(game.fala()).toBe('Com 4 sobrando, ainda cabe um grupo de 3.')
  expect(game.el('Grupos')?.classList).toContain('fg-wrong')
  await game.digita(5)
  expect(game.fala()).toBe('Isso: 5 grupos. E quantas peças sobram?')
  await game.digita(1)
  await explica(game, item, 'certa', 1, 'Par fala de grupos de 2. Aqui os grupos são de 3.')
  await game.close()
})

test('I05 M2: prevê “Sempre o mesmo”; 7 → 22 para no 2; 7 volta; 12 → 37; resto sempre 2', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, 'Sempre o mesmo')
  await game.tap('Cartão 7')
  expect(game.fala()).toBe('7 × 3 + 1 = 22. Veja as 22 peças dando voltas no relógio de 5.')
  await game.tap('Cartão 12')
  expect(game.said.at(-1)).toBe('Espere o ponteiro parar.')
  await ateParar(game)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(22))
  expect(game.el('Casa 2, o ponteiro parou aqui')).not.toBeNull()
  await game.digita(7)
  expect(game.fala()).toBe('O resto por 5 vai de 0 a 4.')
  await game.digita(2)
  expect(game.fala()).toBe('Isso: resto 2. Será sorte? Teste outro cartão.')
  await game.tap('Cartão 7')
  expect(game.said.at(-1)).toBe('Esse você já testou. Escolha outro.')
  await game.tap('Cartão 12')
  expect(game.fala()).toBe('12 × 3 + 1 = 37. Veja as 37 peças dando voltas no relógio de 5.')
  await ateParar(game)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(37))
  await game.digita(2)
  expect(game.fala()).toBe('De novo resto 2! Conclua: o resto é sempre quanto?')
  await game.digita(2)
  await explica(
    game,
    item,
    'certa',
    0,
    'Dois testes não provam para todos. A conta com o resto prova.',
  )
  await game.close()
}, 20_000)

test('I06 M1: prevê “Não pode”; junta 3 e 5; o 7; 8 volta; 15; par volta; outro trio', async () => {
  const item = momento(6, 1)
  const config = item.config as Parameters<typeof invParidadeFala.outroTrio>[0]
  const game = await mount(item)
  await preve(game, item, 'Não pode')
  // Tocar num cartão e depois no outro: a alternativa ao arrastar.
  await game.tap('Cartão 3')
  expect(game.said.at(-1)).toBe('Agora toque no cartão que vai se juntar a ele.')
  await game.tap('Cartão 5')
  expect(game.fala()).toBe(
    '3 + 5 = 8: as duas sozinhas formaram um par. 8 é par! Agora junte o terceiro.',
  )
  await game.tap('Cartão 3 + 5 = 8')
  await game.tap('Cartão 7')
  expect(game.fala()).toBe('15: ímpar. Uma bolinha ficou sem par. Complete: 3 + 5 + 7 = ?')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma de só dois cartões. Falta o terceiro.')
  expect(game.el('Soma')?.classList).toContain('fg-wrong')
  await game.digita(15)
  expect(game.fala()).toBe('15. E 15 é par ou ímpar? Toque num botão.')
  await game.tap('par')
  expect(game.fala()).toBe('Olhe a bolinha sozinha: em 15, uma fica sem par.')
  expect(game.el('par')?.classList).toContain('fg-wrong')
  await game.tap('ímpar')
  expect(game.fala()).toBe('15 é ímpar. Será sorte? Teste outro trio.')
  await game.tap('Teste outro trio')
  expect(game.said.at(-1)).toBe(invParidadeFala.outroTrio(config))
  await game.tap('ímpar')
  expect(game.state().play).toMatchObject({ trio: 1, paridade: ['impar', 'impar'] })
  await explica(
    game,
    item,
    'certa',
    0,
    'Testes ajudam, mas não provam. A bolinha que sobra explica.',
  )
  await game.close()
})

test('I06 M2: prevê “Não dá”; dominós recusados e aceitos; contar; 0 volta; sobra 1', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  await game.tap('Casa 1, livre')
  expect(game.said.at(-1)).toBe('2 casas cobertas.')
  await game.tap('Casa 1, coberta')
  expect(game.said.at(-1)).toBe('Aí já tem dominó. Toque numa casa livre.')
  await game.tap('Casa 5, livre')
  expect(game.said.at(-1)).toBe('Assim o dominó sai do tabuleiro. Gire ou escolha outra casa.')
  await game.tap('Girar o dominó')
  expect(game.el('Girar o dominó, agora: em pé')).not.toBeNull()
  await game.tap('Casa 3, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 11, livre')
  expect(game.said.at(-1)).toBe('3 dominós: 6 casas. Continue, ou toque em "Contar as casas".')
  await game.tap('Desfazer o último dominó')
  expect(game.state().play).toMatchObject({
    dominos: [
      { r: 0, c: 0 },
      { r: 0, c: 2 },
    ],
  })
  await game.tap('Casa 11, livre')
  await game.tap('Contar as casas')
  expect(game.fala()).toBe('São 5 × 5 = 25 casas. Cada dominó cobre 2. De 2 em 2, sobra quanto?')
  await game.digita(0)
  expect(game.fala()).toBe('25 é ímpar: de 2 em 2, não fecha. Olhe a casa 25.')
  await game.digita(1)
  await explica(game, item, 'certa', 1, 'Não conseguir não prova. A conta das casas prova.')
  await game.close()
})

test('I07 M1: prevê “Antes”; B antes de A volta; 12, 24; 48 volta; 36; 216 volta; 36', async () => {
  const item = momento(7, 1)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  await game.tap('Apito B: mais 18 segundos')
  expect(game.said.at(-1)).toBe('Siga o plano: primeiro os toques de A.')
  await game.tap('Sino A: mais 12 segundos')
  expect(game.said.at(-1)).toBe('A toca aos 12 s.')
  await game.tap('Sino A: mais 12 segundos')
  expect(game.fala()).toBe('A toca aos 12 e aos 24. Qual é o próximo toque? Complete o registro.')
  await game.digita(48)
  expect(game.fala()).toBe('48 vem depois. Qual vem logo depois de 24?')
  await game.digita(36)
  expect(game.fala()).toBe('Isso: 12, 24, 36. Agora os toques de B: toque em +18 s.')
  await game.tap('Apito B: mais 18 segundos')
  expect(game.said.at(-1)).toBe('B toca aos 18 s.')
  await game.tap('Apito B: mais 18 segundos')
  expect(game.fala()).toBe(
    'Os dois tocam juntos! Complete: o primeiro encontro é aos quantos segundos?',
  )
  await game.digita(216)
  expect(game.fala()).toBe('12 × 18 também é um encontro, mas não o primeiro.')
  await game.digita(36)
  await explica(game, item, 'certa', 0, 'Somar não dá o encontro: 30 não é múltiplo de 12.')
  await game.close()
})

test('I07 M2: prevê “Só em 16 × 24”; dois de A e dois de B; 24 e 96 voltam; 48', async () => {
  const item = momento(7, 2)
  const game = await mount(item)
  await preve(game, item, 'Só em 16 × 24')
  await game.tap('Sino A: mais 16 segundos')
  await game.tap('Sino A: mais 16 segundos')
  expect(game.fala()).toBe('A: 16 e 32. Agora marque os toques de B: toque em +24 s.')
  await game.tap('Apito B: mais 24 segundos')
  expect(game.said.at(-1)).toBe('B toca aos 24 s.')
  await game.tap('Apito B: mais 24 segundos')
  expect(game.fala()).toBe(
    'Quando tocam juntos pela primeira vez? Marque mais, se precisar, e digite.',
  )
  await game.digita(24)
  expect(game.fala()).toBe('A toca aos 16, 32, 48: não toca aos 24.')
  await game.digita(96)
  expect(game.fala()).toBe('Também é encontro, mas antes já tocaram juntos.')
  await game.digita(48)
  await explica(game, item, 'diferente', 1, 'Somar não explica. Olhe as duas listas.')
  await game.close()
})

test('I08 M1: prevê “Passa”; tira o pedaço; 10 e 4 voltam; 4, 2; devolve; 3 volta; 5', async () => {
  const item = momento(8, 1)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  // Tocar no pedaço tira a diferença (como arrastar ou o botão).
  await game.tap('Pedaço da diferença, 3, na barra do maior')
  expect(game.fala()).toBe('Sem o pedaço, as duas barras ficaram iguais. Complete: 7 − 3 = ?')
  await game.tap('Pedaço da diferença, 3, fora da barra')
  expect(game.said.at(-1)).toBe('Primeiro complete o registro: reparta as barras iguais.')
  await game.digita(10)
  expect(game.fala()).toBe('Tire o pedaço: 7 menos 3, não mais.')
  await game.digita(4)
  expect(game.fala()).toBe('Isso: 4 nas duas barras iguais juntas. Reparta: 4 ÷ 2 = ?')
  await game.digita(4)
  expect(game.fala()).toBe('4 são as duas barras iguais juntas.')
  await game.digita(2)
  expect(game.fala()).toBe(
    'Cada barra igual vale 2: esse é o menor. Agora devolva o pedaço 3 ao maior.',
  )
  await game.tap('Devolver o pedaço')
  expect(game.fala()).toBe('O pedaço voltou ao maior. Complete: maior = 2 + 3 = ?')
  await game.digita(3)
  expect(game.fala()).toBe('3 é só o pedaço. Some o menor e o pedaço.')
  await game.digita(5)
  await explica(game, item, 'certa', 1, '7 − 3 = 4 são as duas barras iguais juntas.')
  await game.close()
})

test('I08 M2: prevê “Iguais”; diferença 0; 8 volta; 4', async () => {
  const item = momento(8, 2)
  const game = await mount(item)
  await preve(game, item, 'Iguais')
  await game.tap('Tirar a diferença')
  expect(game.fala()).toBe('A diferença é 0: as barras já são iguais. Quanto é o maior?')
  await game.tap('Tirar a diferença')
  expect(game.said.at(-1)).toBe('As barras já são iguais. Complete: quanto é o maior?')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma dos dois.')
  await game.digita(4)
  await explica(game, item, 'certa', 0, 'Só com diferença 0. Com soma 7 e diferença 3, deu 5.')
  await game.close()
})

test('I21 M1: prevê “Bem diferentes”; 10, 5; devolve tocando no pedaço; 11 volta; 6', async () => {
  const item = momento(21, 1)
  const game = await mount(item)
  await preve(game, item, 'Bem diferentes')
  await game.tap('Tirar a diferença')
  expect(game.fala()).toBe('Sem o pedaço, as duas barras ficaram iguais. Complete: 11 − 1 = ?')
  await game.digita(10)
  await game.digita(5)
  expect(game.fala()).toBe(
    'Cada barra igual vale 5: esse é o menor. Agora devolva o pedaço 1 ao maior.',
  )
  await game.tap('Pedaço da diferença, 1, fora da barra')
  expect(game.fala()).toBe('O pedaço voltou ao maior. Complete: maior = 5 + 1 = ?')
  await game.digita(11)
  expect(game.fala()).toBe('11 é a soma dos dois.')
  await game.digita(6)
  await explica(game, item, 'diferente', 2, 'Os dois não são iguais: 6 + 5 = 11 e 6 − 5 = 1.')
  await game.close()
})

test('I21 M2: prevê “Passa”; tira o pedaço 4; devolver espera; 7 volta; 9', async () => {
  const item = momento(21, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Pedaço da diferença, 4, na barra do maior')
  expect(game.fala()).toBe('Sem o pedaço, as duas barras são iguais. Quanto é o maior?')
  await game.tap('Pedaço da diferença, 4, fora da barra')
  expect(game.said.at(-1)).toBe('Primeiro descubra o maior. Depois o pedaço volta.')
  await game.digita(7)
  expect(game.fala()).toBe('7 é a metade da soma; o maior tem 4 a mais que o menor.')
  await game.digita(9)
  await explica(game, item, 'certa', 0, '10 são as duas barras iguais; cada uma tem 5.')
  await game.close()
})
