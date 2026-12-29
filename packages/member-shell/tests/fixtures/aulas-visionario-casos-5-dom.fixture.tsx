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
import { visTabelaFala } from '@sistemazero/core/activity-games/explorador/w4'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/**
 * O módulo 5 da Matemática do Visionário (aulas 20 a 23) como o curso usa (`AULAS_VISIONARIO`, com
 * os casos de `wv5-casos.ts`): cada momento jogado só com toques, num DOM isolado, da previsão até
 * a fronteira passar.
 */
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
    el,
    has,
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação e a comparação com a previsão). Um caso
 * que não testa treme e o Zappy diz a fala dele; o caso que testa ganha o selo, o Zappy diz por que
 * a afirmação cai e aparecem a pergunta e as três condições; a condição errada fica marcada e o
 * Zappy diz o porquê dela; a certa passa com a festa.
 */
async function testa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  casoErrado: readonly [indice: number, fala: string],
  condicaoErrada: readonly [indice: number, fala: string],
) {
  const { fronteira } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso: certo, certa, falasCasos } = solucao.fronteira
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(fronteira.pedido ?? K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(fronteira.afirmacao)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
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
  const [errado, falaErrado] = casoErrado
  expect(errado).not.toBe(certo)
  await game.press(caso(errado), `caso ${errado}`)
  expect(game.fala()).toBe(falaErrado)
  expect(game.passou()).toBe(false)
  expect(caso(errado)?.classList).toContain('fg-wrong')
  expect(condicao(0)).toBeUndefined()
  // O caso que testa: a afirmação cai; aparecem a pergunta e os 3 cartões de condição.
  await game.press(caso(certo), `caso ${certo}`)
  expect(game.fala()).toBe(falasCasos[certo])
  expect(game.fala()).toContain('A afirmação cai!')
  expect(caso(certo)?.textContent).toContain('testa!')
  expect(painel()?.textContent).toContain(fronteira.pergunta)
  for (const indice of [0, 1, 2]) expect(condicao(indice)).toBeDefined()
  // Uma condição errada: fica marcada, e o Zappy diz o porquê dela.
  const [errada, falaErrada] = condicaoErrada
  expect(errada).not.toBe(certa)
  await game.press(condicao(errada), `condição ${errada}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(condicao(errada)?.classList).toContain('fg-wrong')
  expect(condicao(errada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa com a festa.
  await game.press(condicao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(certa)?.disabled).toBe(true)
}

const teclado = (game: Jogo) => game.el('Teclado de números')
const anima = (game: Jogo, label: string) => game.el(label)?.style.animation ?? ''

test('V20 M1: prevê “Não passa”; a tabela das moedas; 3, 2 voltam sem a conta; 4; 4, 0 voltam; 3; a fronteira', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  expect(teclado(game)).toBeNull()
  await game.tap('1ª moeda: cara. Testar as faces da 2ª')
  expect(game.said.at(-1)).toBe('A 1ª deu cara: a 2ª pode dar cara ou coroa. Agora a outra face.')
  await game.tap('coroa na 1ª, coroa na 2ª')
  expect(game.said.at(-1)).toBe(visTabelaFala.semCara)
  await game.tap('coroa na 1ª, cara na 2ª')
  expect(game.said.at(-1)).toBe(
    'Tabela pronta. Registro: quantos casos há ao todo, com coroa-coroa?',
  )
  expect(teclado(game)).not.toBeNull()
  await game.digita(3)
  expect(game.fala()).toBe(
    'Esse total conta 2 caras, 1 cara e 0 cara. Mas cara-coroa e coroa-cara são 2 casas.',
  )
  await game.digita(2)
  expect(game.fala()).toBe('2 são as moedas. Conte as casas da tabela: uma para cada par de faces.')
  await game.digita(4)
  expect(game.fala()).toBe('Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem cara.')
  await game.digita(4)
  expect(game.fala()).toBe('4 conta também coroa-coroa, que não tem cara. Tire esse caso.')
  expect(anima(game, 'coroa na 1ª, coroa na 2ª')).toContain('w4-pulsa')
  await game.digita(0)
  expect(game.fala()).toBe('Conte as casas que têm pelo menos uma cara.')
  await game.digita(3)
  expect(game.state().play).toMatchObject({ registro: [4, 3] })
  await testa(
    game,
    item,
    'diferente',
    [0, '1/4 + 1/4 = 2/4, e a tabela tem 2 casas assim. Este caso só confirma.'],
    [0, 'As moedas são justas, e 1/2 + 1/2 = 1 passa de 3/4.'],
  )
  await game.close()
})

test('V20 M2: prevê “A 10 tem mais”; a tabela dos dados; marca a soma 10; 18, 11, 3 voltam; 12; a fronteira', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'A 10 tem mais')
  for (const n of [1, 2, 3, 4, 5, 6]) await game.tap(`1º dado: ${n}. Preencher a linha`)
  expect(game.said.at(-1)).toBe('Tabela pronta. Agora toque nas casas com soma 10.')
  expect(game.container.textContent).toContain('Marcar soma 10')
  expect(teclado(game)).toBeNull()
  // Outra soma treme, com a conta.
  await game.tap('3 e 5')
  expect(game.said.at(-1)).toBe('3 + 5 = 8, e não 10.')
  await game.tap('4 e 6')
  expect(game.said.at(-1)).toBe('4 + 6 = 10. Achou 1.')
  await game.tap('5 e 5')
  expect(game.said.at(-1)).toBe('5 + 5 = 10. Já são 2.')
  expect(teclado(game)).toBeNull()
  // A 3ª casa (o 6 + 4, que não é o mesmo par do 4 + 6) abre “1/☐”.
  await game.tap('6 e 4')
  expect(game.said.at(-1)).toBe('3 casas com soma 10, entre 36. A chance é 1 em quantas?')
  expect(teclado(game)).not.toBeNull()
  expect(game.container.textContent).toContain('chance da soma 10')
  await game.digita(18)
  expect(game.fala()).toBe(
    '18 seria com 2 casas, como se 4 + 6 e 6 + 4 fossem uma só. Conte as casas marcadas.',
  )
  expect(anima(game, '4 e 6')).toContain('w4-pulsa')
  await game.digita(11)
  expect(game.fala()).toBe(
    'Há 11 somas possíveis, mas não valem igual: cada soma ocupa um número diferente de casas.',
  )
  await game.digita(3)
  expect(game.fala()).toBe('3 são as casas marcadas. A pergunta é outra: 3 em 36 é 1 em quantas?')
  await game.digita(12)
  expect(game.state().play).toMatchObject({ registro: [12] })
  await testa(
    game,
    item,
    'certa',
    [1, 'Dado justo: 1/6 para cada face. Este caso também só confirma.'],
    [2, 'São só 11 somas, e a 10 tem 3 casas contra 1 da soma 2.'],
  )
  await game.close()
})

test('V21 M1: prevê “Não diz”; a regra “todo triângulo é liso”; listrado volta; o desenho liso; a fronteira', async () => {
  const item = momento(21, 1)
  const game = await mount(item)
  await preve(game, item, 'Não diz')
  await game.tap('A regra: todo triângulo é liso')
  await game.tap('O cartão')
  await game.tap('listrado')
  expect(game.fala()).toBe('Listrado contradiz a regra: ela vale para todo triângulo, sem exceção.')
  await game.tap('liso')
  await game.tap('Desenho listrado')
  await game.tap('Lacuna do registro')
  expect(game.fala()).toBe(
    'Listrado contradiz a regra: o cartão é triângulo, e ela vale para todo triângulo.',
  )
  await game.tap('Desenho liso')
  await game.tap('Lacuna do registro')
  await testa(
    game,
    item,
    'certa',
    [0, 'Não é triângulo e é listrado: este caso só confirma.'],
    [2, 'Com triângulos na mesa, o círculo liso ainda respeita a regra.'],
  )
  await game.close()
})

test('V21 M2: prevê “Precisa”; a regra “todo quadrado é liso”; o contraexemplo liso abre a fronteira', async () => {
  const item = momento(21, 2)
  const game = await mount(item)
  await preve(game, item, 'Precisa')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('quadrado', 'listrado')
  expect(game.fala()).toBe('Quebra a regra: todo quadrado é liso.')
  await fazer('quadrado', 'liso')
  await fazer('círculo', 'listrado')
  expect(game.fala()).toBe('Respeita a regra: ela só fala de quadrados. Teste outras formas lisas.')
  await fazer('triângulo', 'liso')
  expect(game.has('Sim')).toBe(false)
  await testa(
    game,
    item,
    'diferente',
    [1, 'A regra vale e "nenhum é liso" falha. Este caso só confirma.'],
    [1, '1 liso e 1 listrado são todos quadrados, e "nenhum" não nega.'],
  )
  await game.close()
})

test('V22 M1: prevê “Dá”; o monte de 10; 4 jogadas; 1 e 5 voltam; sobra 0 e 0, sem antecipar; a fronteira', async () => {
  const item = momento(22, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (const jogada of ['Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  expect(game.fala()).toBe(
    'Olhe o histórico: o que todos os números têm em comum? Registro: 10 em pares, sobra quanto?',
  )
  expect(game.container.textContent).toContain('5 pares e sobra')
  await game.digita(1)
  expect(game.fala()).toBe('Olhe o desenho: conte as peças que ficaram sem par.')
  await game.digita(5)
  expect(game.fala()).toBe('5 são os pares. A sobra é o que fica sem par.')
  await game.digita(0)
  expect(game.fala()).toBe('Isso. Agora a jogada: quando põe ou tira 2, que sobra fica?')
  await game.digita(1)
  expect(game.fala()).toBe('+2 ou −2 põe ou tira um par inteiro: não cria peça sem par.')
  await game.digita(0)
  expect(game.state().play).toMatchObject({ registro: [0, 0] })
  await testa(
    game,
    item,
    'diferente',
    [2, 'O 4 é par: este caso nem testa a afirmação.'],
    [1, '9 é mais que 8, e de 9 se chega a 13: 9, 11, 13.'],
  )
  await game.close()
})

test('V22 M2: prevê “Não dá”; de (6, 15); 3 passes; 90 e 21 voltam; 21 e 20; a fronteira', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  expect(game.fala()).toBe(
    'O a passou por 8, mas o b estava em 13, não em 12. Some a 1ª dupla: 6 + 15.',
  )
  await game.digita(90)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar.')
  await game.digita(21)
  expect(game.fala()).toBe('Isso: 21. Veja o histórico: toda dupla soma 21. E o alvo, 8 + 12?')
  await game.digita(21)
  expect(game.fala()).toBe('21 é a soma do começo. Agora some as duas quantidades do alvo.')
  await game.digita(20)
  await testa(
    game,
    item,
    'certa',
    [0, '(6, 15) vira (7, 14): a soma fica 21. Este caso só confirma.'],
    [2, 'a + 2 e b − 1 faz isso, e (6, 15) vira (8, 14): soma 22.'],
  )
  await game.close()
})

test('V23 M1: prevê “Dá”; de (7, 12) para (10, 10); 4 passes; 84 e 19 voltam; 19 e 20; a fronteira', async () => {
  const item = momento(23, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (let k = 0; k < 4; k++) await game.tap('Passa 1 de b para a')
  expect(game.fala()).toBe(
    'O a passou por 10, mas o b estava em 9, não em 10. Some a 1ª dupla: 7 + 12.',
  )
  await game.digita(84)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar.')
  await game.digita(19)
  await game.digita(19)
  expect(game.fala()).toBe('19 é a soma do começo. Agora some as duas quantidades do alvo.')
  await game.digita(20)
  await testa(
    game,
    item,
    'diferente',
    [1, '(7, 12), (8, 11), (9, 10): chegou em 2 jogadas. Este caso só confirma.'],
    [2, '(5, 14) tem b maior que a, e a teria de descer de 7 para 5.'],
  )
  await game.close()
})

test('V23 M2: prevê “Não dá”; o monte de 9; só “a sobra ☐ fica”, sem antecipar; 0 volta; 1; a fronteira', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (const jogada of ['Põe 2 peças', 'Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  expect(game.fala()).toBe('Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?')
  expect(game.container.textContent).toContain('4 pares e a sobra')
  expect(
    game.buttons().filter((b) => (b.getAttribute('aria-label') ?? '').startsWith('Lacuna da')),
  ).toHaveLength(1)
  await game.digita(0)
  expect(game.fala()).toBe('+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.')
  await game.digita(1)
  expect(game.state().play).toMatchObject({ registro: [1] })
  await testa(
    game,
    item,
    'certa',
    [2, 'Não chega mesmo: 16 é par, e o jogo só tem ímpares. Só confirma.'],
    [0, 'O alvo 51 pede 21 jogadas de +2: 20 testes ainda não chegam lá.'],
  )
  await game.close()
})
