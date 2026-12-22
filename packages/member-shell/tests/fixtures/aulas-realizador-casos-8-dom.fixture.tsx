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

/**
 * O módulo 8 da Matemática do Realizador (aulas 43 a 47) como o curso usa (`AULAS_REALIZADOR`, com
 * os casos de `rv8-casos.ts`): cada momento jogado só com toques, num DOM isolado, da previsão até
 * a situação nova passar. Inclui as duas mecânicas que cresceram por acréscimo: a tabela com os
 * clientes do Pix (`eventos`) e as pistas com o cartão de outra forma.
 */
function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = AULAS_REALIZADOR[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

type Passo = Readonly<{
  previsao: Readonly<{ pergunta: string; opcoes: readonly string[] }>
  situacao: Readonly<{
    contexto: string
    metodos: readonly string[]
    pergunta: string
    razoes: readonly string[]
  }>
}>
type PassoSolucao = Readonly<{
  explanation: string
  situacao: Readonly<{
    metodo: number
    falasMetodos: readonly string[]
    certa: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão, dos caminhos e das razões). Como o palco: o que decide (`onDecide`, ou uma
 * mudança que `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a
 * conferência do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
 * Depois do brinquedo certo: a situação nova abre (o caso do dia a dia, os 3 caminhos e a
 * comparação da previsão). Um caminho que não usa a mesma matemática treme e o Zappy diz a fala
 * dele; o certo ganha o selo "mesma ideia", o Zappy diz a fala dele e aparecem a pergunta e as 3
 * razões; a razão errada treme e o Zappy diz o porquê dela; a certa passa com a festa.
 */
async function situa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  metodoErrado: number,
  razaoErrada: number,
) {
  const { situacao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { metodo: certo, certa } = solucao.situacao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(situacao.contexto)
  expect(painel()?.textContent).toContain('Qual caminho usa a mesma matemática da aula?')
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const metodo = (indice: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          (botao.textContent ?? '').replace(/mesma ideia$/, '') === situacao.metodos[indice],
      )
  const razao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${situacao.razoes[indice]}`)
  expect([0, 1, 2].every((indice) => metodo(indice))).toBe(true)
  expect(razao(0)).toBeUndefined()
  expect(painel()?.textContent).not.toContain(situacao.pergunta)

  // Um caminho que não serve: treme, o Zappy diz a fala dele e a situação continua.
  expect(metodoErrado).not.toBe(certo)
  await game.press(metodo(metodoErrado), `caminho ${metodoErrado}`)
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[metodoErrado])
  expect(game.passou()).toBe(false)
  expect(metodo(metodoErrado)?.classList).toContain('fg-wrong')
  expect(metodo(metodoErrado)?.getAttribute('aria-pressed')).toBe('true')
  expect(razao(0)).toBeUndefined()

  // O caminho certo: o selo, a fala dele; os caminhos travam; a pergunta e as 3 razões.
  await game.press(metodo(certo), `caminho ${certo} (certo)`)
  expect(game.fala()).toBe(solucao.situacao.falasMetodos[certo])
  expect(game.fala()).toMatch(/^É a mesma (matemática|ideia|lógica) da aula/)
  expect(game.passou()).toBe(false)
  expect(metodo(certo)?.textContent).toBe(`${situacao.metodos[certo]}mesma ideia`)
  expect(metodo(certo)?.disabled).toBe(true)
  expect(metodo(metodoErrado)?.disabled).toBe(true)
  expect(painel()?.textContent).toContain(situacao.pergunta)
  expect([0, 1, 2].every((indice) => razao(indice))).toBe(true)

  // Uma razão errada: o cartão treme e o Zappy diz o porquê.
  expect(razaoErrada).not.toBe(certa)
  await game.press(razao(razaoErrada), `razão ${razaoErrada}`)
  expect(game.fala()).toBe(solucao.situacao.falas[razaoErrada])
  expect(game.passou()).toBe(false)
  expect(razao(razaoErrada)?.classList).toContain('fg-wrong')
  expect(razao(razaoErrada)?.getAttribute('aria-pressed')).toBe('true')

  // A certa passa, com a festa.
  await game.press(razao(certa), 'razão certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(razao(certa)?.disabled).toBe(true)
}

test('R43 M1: prevê “Menos que 44 + 33”; anda até B; 77 volta; 3025; 44 volta; 55; a situação', async () => {
  const item = momento(43, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 44 + 33')
  for (let k = 0; k < 4; k++) await game.tap('Para a direita 11')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 11')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 44 e 33. Some os quadrados: 1936 + 1089.')
  await game.digita(77)
  expect(game.fala()).toBe('44 + 33 soma os lados. Aqui some os quadrados dos lados.')
  await game.digita(3025)
  expect(game.fala()).toBe('Isso: AB × AB = 3025. Que número vezes ele mesmo dá 3025?')
  await game.digita(44)
  expect(game.fala()).toBe('44 é só o lado de baixo. AB é a reta, mais longa que cada lado.')
  await game.digita(55)
  await situa(game, item, 'certa', 0, 2)
  await game.close()
})

test('R43 M2: prevê “Na mesma razão”; cada quadrado vale 19; 55 volta; 95; a situação', async () => {
  const item = momento(43, 2)
  const game = await mount(item)
  await preve(game, item, 'Na mesma razão')
  for (let k = 0; k < 4; k++) await game.tap('Para a direita 19')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 19')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 76 e 57. Quanto mede a reta AB?')
  await game.digita(55)
  expect(game.fala()).toBe('55 é a AB de antes, com quadrados de 11. Agora cada um vale 19.')
  await game.digita(95)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R44 M1: prevê “Mais perto de 45”; 69 volta; 51; etiquetas por toque-toque; 45 volta; 15/17; a situação', async () => {
  const item = momento(44, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais perto de 45')
  await game.digita(69)
  expect(game.fala()).toBe('45 + 24 soma os lados: 69 × 69 = 4761, não 2601.')
  await game.digita(51)
  await game.tap('Etiqueta do lado: cateto 24')
  await game.tap('Em cima da fração')
  expect(game.said.at(-1)).toBe(
    'O 24 encosta no ângulo θ: é o adjacente. O oposto fica de frente para θ.',
  )
  await game.tap('Etiqueta do lado: cateto 45')
  await game.tap('Em cima da fração, vazio')
  expect(game.said.at(-1)).toBe('Isso: o 45 fica de frente para θ. E embaixo?')
  await game.tap('Etiqueta do lado: hipotenusa')
  await game.tap('Embaixo da fração')
  expect(game.fala()).toBe(
    'sen θ = 45/51. Simplifique: divida em cima e embaixo pelo mesmo número.',
  )
  await game.digita(45)
  expect(game.fala()).toBe(
    'Ainda dá para simplificar: há um número que divide 45 e 51 ao mesmo tempo.',
  )
  await game.digita(15)
  expect(game.fala()).toBe('45 ÷ 3 = 15. E embaixo?')
  await game.digita(17)
  await situa(game, item, 'certa', 1, 0)
  await game.close()
})

test('R44 M2: prevê “Dá isso”; 18 volta; altura 9; 27 volta; 81; a situação', async () => {
  const item = momento(44, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá isso')
  await game.digita(18)
  expect(game.fala()).toBe(
    '18 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
  )
  await game.digita(9)
  expect(game.fala()).toBe('Altura 9. Agora a área do triângulo, com base 18.')
  await game.digita(27)
  expect(game.fala()).toBe('18 + 9 soma. A área do triângulo é base × altura ÷ 2.')
  await game.digita(81)
  await situa(game, item, 'diferente', 0, 2)
  await game.close()
})

test('R45 M1: prevê “Mesma chance”; a tabela dos clientes do Pix; 3 e 4 voltam; 4, 3; a situação', async () => {
  const item = momento(45, 1)
  const game = await mount(item)
  await preve(game, item, 'Mesma chance')
  expect(game.container.textContent).toContain('2º cliente →')
  expect(game.container.textContent).toContain('ao menos um Pix')
  await game.tap('1º cliente: Pix. Testar os do 2º cliente')
  expect(game.said.at(-1)).toBe(
    'Com Pix no 1º cliente, o 2º cliente pode ter Pix ou cartão. Agora a outra linha.',
  )
  await game.tap('cartão no 1º cliente, cartão no 2º cliente')
  expect(game.said.at(-1)).toBe(
    'cartão e cartão: nenhum Pix. É um caso possível, mas fica fora da conta.',
  )
  expect(game.container.textContent).toContain('sem Pix')
  await game.tap('cartão no 1º cliente, Pix no 2º cliente')
  expect(game.said.at(-1)).toBe(
    'Tabela pronta. Registro: quantos casos há ao todo, com cartão e cartão?',
  )
  await game.digita(3)
  expect(game.fala()).toBe(
    'Esse total conta 2 Pix, 1 Pix e nenhum Pix. Mas Pix e cartão, e cartão e Pix, são 2 casas.',
  )
  await game.digita(4)
  expect(game.fala()).toBe('Isso: 4 casos, todos com a mesma chance. Agora tire o caso sem Pix.')
  await game.digita(4)
  expect(game.fala()).toBe(
    'Esse total conta também cartão e cartão, que não tem Pix. Tire esse caso.',
  )
  await game.digita(3)
  expect(game.state().play).toMatchObject({ registro: [4, 3] })
  await situa(game, item, 'diferente', 1, 2)
  await game.close()
})

test('R45 M2: prevê “A 8”; a tabela dos dados; marca a soma 5; 18 volta; 9; a situação', async () => {
  const item = momento(45, 2)
  const game = await mount(item)
  await preve(game, item, 'A 8')
  for (const n of [1, 2, 3, 4, 5, 6]) await game.tap(`1º dado: ${n}. Preencher a linha`)
  expect(game.said.at(-1)).toBe('Tabela pronta. Agora toque nas casas com soma 5.')
  await game.tap('2 e 2')
  expect(game.said.at(-1)).toBe('2 + 2 = 4, e não 5.')
  for (const par of ['1 e 4', '2 e 3', '3 e 2', '4 e 1']) await game.tap(par)
  expect(game.said.at(-1)).toBe('4 casas com soma 5, entre 36. A chance é 1 em quantas?')
  await game.digita(18)
  expect(game.fala()).toBe(
    '18 seria com 2 casas, como se 1 + 4 e 4 + 1 fossem uma só. Conte as casas marcadas.',
  )
  await game.digita(9)
  await situa(game, item, 'certa', 1, 2)
  await game.close()
})

test('R46 M1: prevê “Pode”; a regra, o cartão de outra forma; listrado volta; “não dá para saber”, sem registro; a situação', async () => {
  const item = momento(46, 1)
  const game = await mount(item)
  await preve(game, item, 'Pode')
  await game.tap('A regra: todo quadrado é listrado')
  await game.tap('O cartão virado: só o contorno de triângulo')
  await game.tap('listrado')
  expect(game.fala()).toBe(
    'Listrado pode ser, mas confira: de que forma a regra fala? E o cartão, que forma tem?',
  )
  expect(game.has('Lacuna do registro')).toBe(false)
  await game.tap('não dá para saber')
  // O cartão de outra forma: sem o registro, e o cartão continua virado.
  expect(game.has('Lacuna do registro')).toBe(false)
  expect(game.has('Desenho listrado')).toBe(false)
  expect(game.has('O cartão virado')).toBe(true)
  await situa(game, item, 'certa', 0, 1)
  await game.close()
})

test('R46 M2: prevê “Não é”; os cartões; o contraexemplo; Sim volta; Não; a situação', async () => {
  const item = momento(46, 2)
  const game = await mount(item)
  await preve(game, item, 'Não é')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('círculo', 'listrado')
  expect(game.fala()).toBe('Quebra a regra: todo círculo é liso.')
  await fazer('quadrado', 'liso')
  expect(game.fala()).toBe(
    'Respeita a regra, é liso e não é círculo. Então: um cartão liso precisa ser círculo?',
  )
  await game.tap('Sim')
  expect(game.fala()).toBe('Olhe a tabela: há um cartão liso que respeita a regra e não é círculo.')
  await game.tap('Não')
  await situa(game, item, 'certa', 2, 1)
  await game.close()
})

test('R47 M1: prevê “Não dá”; 3 passes; 42 volta; 17; 17 volta; 18; a situação', async () => {
  const item = momento(47, 1)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  expect(game.fala()).toBe(
    'O a passou por 6, mas o b estava em 11, não em 12. Some a 1ª dupla: 3 + 14.',
  )
  await game.digita(42)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 3 mais 14.')
  await game.digita(17)
  expect(game.fala()).toBe('Isso: 17. Veja o histórico: toda dupla soma 17. E o alvo, 6 + 12?')
  await game.digita(17)
  expect(game.fala()).toBe('Essa é a soma do começo. Agora some o alvo: 6 mais 12.')
  await game.digita(18)
  await situa(game, item, 'certa', 2, 0)
  await game.close()
})

test('R47 M2: prevê “Dá”; 4 jogadas; 0 e 3 voltam; 1; a situação', async () => {
  const item = momento(47, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (const jogada of ['Põe 2 peças', 'Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  expect(game.fala()).toBe('Olhe o histórico e o alvo. Com +2 ou −2, que sobra fica no monte?')
  await game.digita(0)
  expect(game.fala()).toBe('+2 ou −2 entra ou sai em par: a peça sem par do desenho não sai.')
  await game.digita(3)
  expect(game.fala()).toBe('3 são os pares do desenho. A sobra é a peça que fica sem par.')
  await game.digita(1)
  await situa(game, item, 'diferente', 0, 1)
  await game.close()
})
