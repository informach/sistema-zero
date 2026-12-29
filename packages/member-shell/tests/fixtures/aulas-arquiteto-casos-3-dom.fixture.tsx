import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import {
  AULAS_ARQUITETO,
  AULAS_ARQUITETO_BASE,
} from '@sistemazero/core/activity-games/aulas-arquiteto'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { arqPitagorasFala } from '@sistemazero/core/activity-games/explorador/q1'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/** O momento como o curso o usa: o catálogo do Arquiteto, com o caso próprio do módulo 3. */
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
  revisao: Readonly<{
    errada: number
    falasLinhas: readonly string[]
    certo: number
    falas: readonly string[]
  }>
}>

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e da revisão). Como o palco: o que decide (`onDecide`, ou uma mudança que
 * `faiscaGameDecides` reconhece) guarda a jogada e o servidor confere; as marcas voltam para a
 * tela e passar trava o jogo.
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
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa treme
 * e diz a fala dela; a linha errada fica riscada e aparecem os três cartões; a correção errada fica
 * marcada e diz o porquê; a certa passa com a festa.
 */
async function revisa(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  linhaCerta: number,
  correcaoErrada: number,
) {
  const { revisao } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { errada, certo } = solucao.revisao
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_REVISAO_PEDIDO)
  const painel = () => game.el(revisao.titulo) ?? undefined
  expect(painel()).toBeDefined()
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
  expect(cartao(0)).toBeUndefined()
  expect(linhaCerta).not.toBe(errada)
  await game.press(linha(linhaCerta), `linha ${linhaCerta}`)
  expect(game.fala()).toBe(solucao.revisao.falasLinhas[linhaCerta])
  expect(linha(linhaCerta)?.classList).toContain('fg-wrong')
  expect(cartao(0)).toBeUndefined()
  await game.press(linha(errada), `linha ${errada}`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(linha(errada)?.innerHTML).toContain('line-through')
  expect(linha(errada)?.disabled).toBe(true)
  for (const indice of [0, 1, 2]) expect(cartao(indice)).toBeDefined()
  expect(correcaoErrada).not.toBe(certo)
  await game.press(cartao(correcaoErrada), `cartão ${correcaoErrada}`)
  expect(game.fala()).toBe(solucao.revisao.falas[correcaoErrada])
  expect(game.passou()).toBe(false)
  expect(cartao(correcaoErrada)?.classList).toContain('fg-wrong')
  await game.press(cartao(certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(certo)?.disabled).toBe(true)
}

test('A10 M1: prevê “Um só”; 5 e 3 recusado; 7 e 1; 6 e 2 voltam; 8, 6, 14; a revisão', async () => {
  const item = momento(10, 1)
  const game = await mount(item)
  await preve(game, item, 'Um só')
  await game.tap('Par 5 e 3')
  expect(game.said.at(-1)).toBe('5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 6.')
  await game.tap('Par 7 e 1')
  expect(game.fala()).toBe('O ponto cai na linha. Volte ao enunciado: 7 + 1 = ?')
  await game.digita(6)
  expect(game.fala()).toBe('6 é a diferença. Aqui é a soma: o maior mais o menor.')
  await game.digita(8)
  expect(game.fala()).toBe('Somam 8: confere. Agora a outra condição: 7 − 1 = ?')
  await game.digita(6)
  await game.digita(2)
  expect(game.fala()).toBe('8 − 6 tira a diferença: dá menor + menor. Aqui é maior + maior.')
  await game.digita(14)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A10 M2: prevê “Menos que 2”; 4 e 2 recusado; 5 e 1; 1 volta; 5; a revisão', async () => {
  const item = momento(10, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que 2')
  await game.tap('Par 4 e 2')
  expect(game.said.at(-1)).toBe('4 + 2 = 6, mas 4 − 2 = 2: diferença 2, não 4.')
  await game.tap('Par 5 e 1')
  expect(game.fala()).toBe('Achou o par que cumpre as duas condições. Leia o maior dele.')
  await game.digita(1)
  expect(game.fala()).toBe('Esse é o menor do par. A pergunta pede o maior.')
  await game.digita(5)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A11 M1: prevê “Volta a 400”; 40 volta; 120, 520; nova barra; 100 volta; 130, 390', async () => {
  const item = momento(11, 1)
  const game = await mount(item)
  await preve(game, item, 'Volta a 400')
  for (let k = 0; k < 3; k++) await game.tap('Lugar de coluna nova')
  await game.digita(40)
  expect(game.fala()).toBe('40 é 10%, uma coluna só. 30% são três colunas.')
  await game.digita(120)
  expect(game.fala()).toBe('Isso: 30% de 400 é 120. Com o aumento, quanto ficou?')
  await game.digita(520)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(100)
  expect(game.fala()).toBe('Os 25% são do novo valor, 520, não de 400.')
  await game.digita(130)
  await game.digita(390)
  await revisa(game, item, 'diferente', 0, 1)
  await game.close()
})

test('A11 M2: prevê “Sim”; aumenta, nova barra, um quarto; 210 volta; 195; a revisão', async () => {
  const item = momento(11, 2)
  const game = await mount(item)
  await preve(game, item, 'Sim')
  for (let k = 0; k < 3; k++) await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(210)
  expect(game.fala()).toBe('Os 25% são do novo valor, não de 200. E as taxas não se juntam.')
  await game.digita(195)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A12 M1: prevê “Menos de 100 m”; a carta 4 volta; 3 cm; 7500; 750 volta; 75', async () => {
  const item = momento(12, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos de 100 m')
  await game.tap('Régua em centímetros')
  await game.tap('4')
  expect(game.fala()).toBe('O segmento termina antes do 4. Olhe na régua.')
  await game.tap('3')
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  await game.digita(7500)
  await game.digita(750)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(75)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A12 M2: prevê “Fica abaixo”; a carta 3 volta; 2 cm de 3500; 105 volta; 70', async () => {
  const item = momento(12, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica abaixo')
  await game.tap('Régua em centímetros')
  await game.tap('3')
  expect(game.fala()).toBe('O segmento termina antes do 3. Olhe na régua.')
  await game.tap('2')
  for (let k = 0; k < 2; k++) await game.tap('1 centímetro do mapa')
  await game.digita(105)
  expect(game.fala()).toBe('Esse segmento tem 3 cm? Confira a medida na régua.')
  await game.digita(70)
  await revisa(game, item, 'certa', 0, 1)
  await game.close()
})

test('A13 M1: prevê “Vai alcançar”; avança até 4; o empate; 11 e 10 voltam; 7, 4', async () => {
  const item = momento(13, 1)
  const game = await mount(item)
  await preve(game, item, 'Vai alcançar')
  for (let k = 0; k < 4; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 4: f dá 11 e g dá 11. Compare as duas saídas.')
  await game.tap('x = 4: f dá 11, g dá 11')
  expect(game.fala()).toBe(
    'As duas regras se encontram aqui. Confira pela regra: tire x dos dois lados.',
  )
  await game.digita(11)
  expect(game.fala()).toBe('11 é a saída. Aqui é o lado direito depois de tirar x dos dois lados.')
  await game.digita(7)
  expect(game.fala()).toBe('x + 3 = 7. Agora tire 3 dos dois lados: x = ?')
  await game.digita(10)
  expect(game.fala()).toBe('Tire 3 dos dois lados; não some.')
  await game.digita(4)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A13 M2: prevê “Depois”; avança até 6; o empate; 14 e 2 voltam; 6', async () => {
  const item = momento(13, 2)
  const game = await mount(item)
  await preve(game, item, 'Depois')
  for (let k = 0; k < 6; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 6: f dá 14 e g dá 14. Compare as duas saídas.')
  await game.tap('x = 6: f dá 14, g dá 14')
  expect(game.fala()).toBe(
    'As duas regras se encontram nessa coluna. Para qual x? Responda com a entrada.',
  )
  await game.digita(14)
  expect(game.fala()).toBe('14 é a saída das duas regras. A pergunta pede a entrada x.')
  await game.digita(2)
  expect(game.fala()).toBe('2 é a saída de f em x = 0. Leia o x da coluna do empate.')
  await game.digita(6)
  await revisa(game, item, 'certa', 0, 1)
  await game.close()
})

test('A14 M1: prevê “Menor”; anda até (20, 15); 35 volta; 625; 35 volta; 25', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, 'Menor')
  for (let k = 0; k < 4; k++) await game.tap('Para a direita 5')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 5')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 20 e 15. Some os quadrados: 400 + 225.')
  await game.digita(35)
  expect(game.fala()).toBe('20 + 15 soma os lados. Aqui some os quadrados dos lados.')
  await game.digita(625)
  await game.digita(35)
  expect(game.fala()).toBe('Pela malha são 35. AB é a reta, mais curta.')
  await game.digita(25)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A14 M2: prevê “Fica 3 vezes maior”; cada quadrado vale 15; 105 e 225 voltam; 75', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica 3 vezes maior')
  for (let k = 0; k < 4; k++) await game.tap('Para a direita 15')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 15')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 60 e 45. Quanto mede a reta AB?')
  await game.digita(105)
  expect(game.fala()).toBe('Pela malha são 105. AB é a reta.')
  await game.digita(225)
  expect(game.fala()).toBe('225 = 9 × 25 usa o fator da área. AB é um comprimento, como os lados.')
  await game.digita(75)
  await revisa(game, item, 'certa', 0, 1)
  await game.close()
})

test('A15 M1: prevê “4 cópias”; liga os lados; cobre com cópias; 12 e 36 voltam; 4, 24', async () => {
  const item = momento(15, 1)
  const game = await mount(item)
  await preve(game, item, '4 cópias')
  for (const [menor, maior] of [
    [3, 6],
    [4, 8],
    [5, 10],
  ] as const) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.')
  await game.tap('Cópia do menor')
  for (const espaco of [1, 4, 2, 3]) await game.tap(`Espaço ${espaco} do maior, vazio`)
  expect(game.fala()).toBe('As cópias cobrem o maior todo. Registre: a área ficou vezes quanto?')
  await game.digita(4)
  expect(game.fala()).toBe('Área × 4. Agora: 4 cópias de área 6 dão quanto?')
  await game.digita(12)
  expect(game.fala()).toBe(
    '12 = 6 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
  )
  await game.digita(36)
  expect(game.fala()).toBe('36 = 6 × 6 multiplica a área por ela mesma. Use o número de cópias.')
  await game.digita(24)
  await revisa(game, item, 'certa', 2, 1)
  await game.close()
})

test('A15 M2: prevê “Continua 4”; liga os lados; 24 volta; 48; a revisão', async () => {
  const item = momento(15, 2)
  const game = await mount(item)
  await preve(game, item, 'Continua 4')
  for (const [menor, maior] of [
    [6, 12],
    [5, 10],
    [5, 10],
  ] as const) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Razão 2 nos três lados. Qual é a área do maior?')
  await game.digita(24)
  expect(game.fala()).toBe('24 = 12 × 2 usa o fator do lado. Veja quantas cópias cabem no maior.')
  await game.digita(48)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A16 M1: prevê “Mais que 9”; o cateto recusado; 9 volta; 225; 9 e 14 voltam; 15', async () => {
  const item = momento(16, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 9')
  await game.tap('Lado: lado 8')
  expect(game.said.at(-1)).toBe(arqPitagorasFala.cateto)
  await game.tap('Lado: diagonal 17')
  expect(game.fala()).toBe(
    'A diagonal é a hipotenusa. Os quadrados: 289 e 64. Quanto sobra para o quadrado do outro lado?',
  )
  // `semAntecipar`: o pedido do lado não diz o quadrado antes de ele ser registrado.
  expect(game.container.textContent).toContain('que número vezes ele mesmo dá esse quadrado?')
  expect(game.container.textContent?.includes('225')).toBe(false)
  await game.digita(9)
  expect(game.fala()).toBe('Isso tira os lados. Aqui são os quadrados, não os lados.')
  await game.digita(225)
  expect(game.fala()).toBe(
    'O quadrado do outro lado tem área 225. Que número vezes ele mesmo dá 225?',
  )
  expect(game.container.textContent).toContain('que número vezes ele mesmo dá 225?')
  await game.digita(9)
  expect(game.fala()).toBe('9 = 17 − 8 tira os lados. 9 × 9 = 81, não 225.')
  await game.digita(14)
  expect(game.fala()).toBe('14 × 14 = 196: falta para 225.')
  await game.digita(15)
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('A16 M2: prevê “Maior que 20”; a diagonal 29; 9 e 35 voltam; 21; a revisão', async () => {
  const item = momento(16, 2)
  const game = await mount(item)
  await preve(game, item, 'Maior que 20')
  await game.tap('Lado: diagonal 29')
  expect(game.fala()).toBe('A diagonal 29 é a hipotenusa. Quanto mede o outro lado?')
  await game.digita(9)
  expect(game.fala()).toBe(
    '29 − 20 = 9 tira os lados. 9 × 9 = 81, e o quadrado do outro lado é 841 − 400.',
  )
  await game.digita(35)
  expect(game.fala()).toBe(
    '35 × 35 = 1225, perto de 841 + 400. A diagonal é a hipotenusa: tire, não some.',
  )
  await game.digita(21)
  expect(game.container.textContent).toContain('441')
  await revisa(game, item, 'certa', 0, 0)
  await game.close()
})

test('Sem `semAntecipar` (o protótipo, de onde o Visionário e o Realizador partem): as falas e a tela de antes', async () => {
  const prototipo = (aula: number, m: 1 | 2) => {
    const item = AULAS_ARQUITETO_BASE[aula]?.[m - 1]
    if (!item) throw new Error(`Protótipo ausente: ${aula} ${m}`)
    return item
  }
  const pitagoras = prototipo(16, 1)
  let game = await mount(pitagoras)
  await preve(game, pitagoras, 'Mais que 16')
  expect(game.container.textContent).toContain('que número vezes ele mesmo dá 576?')
  await game.close()
  const candidatos = prototipo(10, 2)
  game = await mount(candidatos)
  await preve(game, candidatos, 'Iguais')
  await game.tap('Par 4 e 4')
  expect(game.fala()).toBe('4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?')
  await game.close()
  const regras = prototipo(13, 1)
  game = await mount(regras)
  await preve(game, regras, 'Vai alcançar')
  for (let k = 0; k < 5; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 5: f dá 12 e g dá 12. Achou? Toque na coluna.')
  await game.tap('x = 5: f dá 12, g dá 12')
  expect(game.fala()).toBe(
    'Empate em x = 5: as duas dão 12. Confira pela regra: tire x dos dois lados.',
  )
  await game.close()
})
