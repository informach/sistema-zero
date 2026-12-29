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
import { WR2_AULAS } from '@sistemazero/core/activity-games/explorador/wr2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = WR2_AULAS[aula]?.[m - 1]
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
  fronteira: Readonly<{ caso: number; falasCasos: readonly string[]; certa: number }>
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
    espera,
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
 * Depois do brinquedo certo: a fronteira abre (a afirmação, os 3 casos e a comparação com a
 * previsão). Um caso que não testa treme e o Zappy diz a fala dele; o caso que testa ganha o selo,
 * o Zappy diz por que a afirmação cai e aparecem a pergunta e os 3 cartões de condição; a condição
 * errada fica marcada e o Zappy diz o porquê dela; a certa passa com a festa.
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
  expect(game.fala()).toBe(K_FRONTEIRA_PEDIDO)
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
  expect(caso(errado)?.disabled).toBe(true)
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

test('V14 M1: prevê “5, um por lado”; 2 diagonais; 3; 900 volta; 540; a fronteira', async () => {
  const item = momento(14, 1)
  const game = await mount(item)
  await preve(game, item, '5, um por lado')
  await game.tap('Canto 3')
  await game.tap('Canto 4')
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(3)
  await game.digita(3)
  await game.digita(900)
  expect(game.fala()).toBe('5 × 180 conta um triângulo por lado; de um canto saem 3.')
  await game.digita(540)
  await testa(
    game,
    item,
    'diferente',
    [1, 'Do canto amarelo, as 2 diagonais ficam dentro. Este caso só confirma.'],
    [0, 'A seta tem 4 lados, par, e a diagonal sai para fora.'],
  )
  await game.close()
})

test('V14 M2: prevê “Mais 180°”; o hexágono; 1080 volta; 720; a fronteira', async () => {
  const item = momento(14, 2)
  const game = await mount(item)
  await preve(game, item, 'Mais 180°')
  for (const c of [5, 3, 4]) await game.tap(`Canto ${c}`)
  await game.digita(1080)
  expect(game.fala()).toBe('6 × 180 conta um por lado. De um canto saem 4 triângulos.')
  await game.digita(720)
  await testa(
    game,
    item,
    'certa',
    [2, 'O pentágono tem 5 lados: nem testa a afirmação sobre o hexágono.'],
    [0, 'O L soma 720° e tem cantos de 90° e de 270°.'],
  )
  await game.close()
})

test('V15 M1: prevê “2 cópias”; liga os lados; cobre com toques; 2 e 12 voltam; 4, 24', async () => {
  const item = momento(15, 1)
  const game = await mount(item)
  await preve(game, item, '2 cópias')
  for (const [menor, maior] of [
    [3, 6],
    [4, 8],
    [5, 10],
  ]) {
    await game.tap(`Lado ${menor} do menor`)
    await game.tap(`Lado ${maior} do maior`)
  }
  expect(game.fala()).toBe('Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.')
  // Tocar a cópia e o espaço, ou só o espaço.
  await game.tap('Cópia do menor')
  await game.tap('Espaço 1 do maior, vazio')
  for (const espaco of [2, 3, 4]) await game.tap(`Espaço ${espaco} do maior, vazio`)
  expect(game.fala()).toBe('As cópias cobrem o maior todo. Registre: a área ficou vezes quanto?')
  await game.digita(2)
  expect(game.fala()).toBe('O lado é que dobrou. Conte as cópias que cobrem o maior.')
  await game.digita(4)
  await game.digita(12)
  expect(game.fala()).toBe('12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.')
  await game.digita(24)
  await testa(
    game,
    item,
    'diferente',
    [1, 'O perímetro soma os lados: 12 vira 24, dobra. Também só confirma.'],
    [0, 'O 3-4-5 é triângulo, e a área foi de 6 a 24, não 12.'],
  )
  await game.close()
})

test('V15 M2: prevê “Continua 4”; liga os lados; 24 volta; 48; a fronteira', async () => {
  const item = momento(15, 2)
  const game = await mount(item)
  await preve(game, item, 'Continua 4')
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 10 do maior')
  await game.tap('Lado 10 do maior')
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 6 do menor')
  await game.tap('Lado 12 do maior')
  expect(game.fala()).toBe('Razão 2 nos três lados. Qual é a área do maior?')
  await game.digita(24)
  expect(game.fala()).toBe('24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.')
  await game.digita(48)
  await testa(
    game,
    item,
    'certa',
    [2, 'Todos os lados dobram: 12 vira 48, 4 vezes. Também só confirma.'],
    [0, '2 × 3 virou 4 × 3, é retângulo, e a área só dobrou: 12.'],
  )
  await game.close()
})

test('V16 M1: prevê “Exatamente 16”; a hipotenusa; 16 volta; 576; 36 volta; 24', async () => {
  const item = momento(16, 1)
  const game = await mount(item)
  await preve(game, item, 'Exatamente 16')
  await game.tap('Lado: diagonal 26')
  await game.digita(16)
  expect(game.fala()).toBe('Isso tira os lados. Aqui são os quadrados: 676 − 100.')
  await game.digita(576)
  await game.digita(36)
  expect(game.fala()).toBe('Um cateto é menor que a hipotenusa 26.')
  await game.digita(24)
  await testa(
    game,
    item,
    'diferente',
    [1, 'Com 1, 2 e 5 nem dá triângulo: 1 + 2 é menos que 5. Nem testa.'],
    [1, '5, 5 e 5 são inteiros, e 25 + 25 = 50, não 25.'],
  )
  await game.close()
})

test('V16 M2: prevê “Dobra”; a hipotenusa 52; 32 volta; 48; a fronteira', async () => {
  const item = momento(16, 2)
  const game = await mount(item)
  await preve(game, item, 'Dobra')
  await game.tap('Lado: diagonal 52')
  await game.digita(32)
  expect(game.fala()).toBe(
    '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.',
  )
  await game.digita(48)
  await testa(
    game,
    item,
    'certa',
    [2, 'Aqui nenhum lado falta: nem testa a afirmação.'],
    [0, '15 e 20 são inteiros, e tirar dá √175, não 25.'],
  )
  await game.close()
})

test('V17 M1: prevê “Igual”; anda até B; 28 volta; 400 e 20; a fronteira', async () => {
  const item = momento(17, 1)
  const game = await mount(item)
  await preve(game, item, 'Igual')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 4')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 4')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 12 e 16. Some os quadrados: 144 + 256.')
  await game.digita(28)
  expect(game.fala()).toBe('12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.')
  await game.digita(400)
  await game.digita(20)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Os lados ainda medem 12 e 16: AB = 20, menos que 28. Só confirma.'],
    [0, '(12, 0) está a 12 de A, e a reta empata com o caminho.'],
  )
  await game.close()
})

test('V17 M2: prevê “Dobra”; cada quadrado vale 8; 56 volta; 40; a fronteira', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'Dobra')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 8')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 8')
  await game.digita(56)
  expect(game.fala()).toBe('Pela malha são 56. AB é a reta.')
  await game.digita(40)
  await testa(
    game,
    item,
    'certa',
    [2, 'Aqui AB = 20, e não 40: este caso nem testa a afirmação.'],
    [0, '(32, 24) tem x e y positivos e também dá AB = 40.'],
  )
  await game.close()
})

test('V18 M1: prevê “2 vezes”; duas camadas; 60; três despejos; 30 volta; 20; a fronteira', async () => {
  const item = momento(18, 1)
  const game = await mount(item)
  await preve(game, item, '2 vezes')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.digita(60)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  await game.digita(30)
  expect(game.fala()).toBe('30 é a área da base.')
  await game.digita(20)
  await testa(
    game,
    item,
    'diferente',
    [2, 'A afirmação fala da base 30: este caso nem testa a afirmação.'],
    [1, 'A de altura 1 tem base 30 e dá 10, e não 20.'],
  )
  await game.close()
})

test('V18 M2: prevê “Passa”; base 48; 16 volta; 32; a fronteira', async () => {
  const item = momento(18, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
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
    [1, '48 × 2 ÷ 3 = 32, mais que 20. Este caso só confirma.'],
    [0, '48 passa de 40, mas com altura 1 dá 16, menos que 20.'],
  )
  await game.close()
})

test('V21 M1: prevê “Diz”; a regra, o cartão; liso volta; o desenho listrado; a fronteira', async () => {
  const item = momento(21, 1)
  const game = await mount(item)
  await preve(game, item, 'Diz')
  await game.tap('A regra: todo triângulo é listrado')
  await game.tap('O cartão')
  await game.tap('liso')
  expect(game.fala()).toBe('Liso não pode: a regra vale para todo triângulo.')
  await game.tap('listrado')
  await game.tap('Desenho listrado')
  await game.tap('Lacuna do registro')
  await testa(
    game,
    item,
    'diferente',
    [1, 'É triângulo: a afirmação fala dos outros. Este caso nem testa.'],
    [1, 'Essa é a regra de agora, e o círculo listrado a respeita.'],
  )
  await game.close()
})

test('V21 M2: prevê “Não precisa”; os cartões; o contraexemplo abre a fronteira; plano “Concluir”', async () => {
  const item = momento(21, 2)
  const game = await mount(item)
  await preve(game, item, 'Não precisa')
  expect(game.container.textContent).toContain('Concluir')
  expect(game.container.textContent).not.toContain('Revisar')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('triângulo', 'liso')
  expect(game.fala()).toBe('Quebra a regra: todo triângulo é listrado.')
  await fazer('triângulo', 'listrado')
  await fazer('quadrado', 'listrado')
  expect(game.has('Sim')).toBe(false)
  expect(game.has('Não')).toBe(false)
  await testa(
    game,
    item,
    'certa',
    [2, 'A regra falha e "nenhum é listrado" vale. Também só confirma.'],
    [0, 'Com 1 liso e 1 listrado há triângulos, e "nenhum" não nega a regra.'],
  )
  await game.close()
})

test('V22 M1: prevê “Dá”; 4 jogadas; 2 volta; sobra 1 e 1; a fronteira', async () => {
  const item = momento(22, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (const jogada of ['Põe 2 peças', 'Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  await game.digita(2)
  expect(game.fala()).toBe('2 são os pares. A sobra é a peça sem par.')
  await game.digita(1)
  await game.digita(1)
  await testa(
    game,
    item,
    'diferente',
    [2, 'O 9 é ímpar: este caso nem testa a afirmação.'],
    [1, '6 é mais que 4, e de 6 se chega a 12: 6, 8, 10, 12.'],
  )
  await game.close()
})

test('V22 M2: prevê “Não dá”; 3 passes; 27 volta; 12 e 13; a fronteira', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  await game.digita(27)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 3 mais 9.')
  await game.digita(12)
  await game.digita(13)
  await testa(
    game,
    item,
    'certa',
    [1, '(3, 9) vira (2, 10): soma 12 de novo. Também só confirma.'],
    [0, 'a + 2 e b − 1 mexe nos dois, e a soma vira 13.'],
  )
  await game.close()
})

test('V23 M1: os dois montes primeiro; prevê “Dá”; 3 passes; 27 e 40 voltam; 12 e 13; a fronteira', async () => {
  const item = momento(23, 1)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  for (let k = 0; k < 3; k++) await game.tap('Passa 1 de b para a')
  expect(game.fala()).toBe(
    'O a passou por 5, mas o b estava em 7, não em 8. Some a 1ª dupla: 3 + 9.',
  )
  await game.digita(27)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 3 mais 9.')
  await game.digita(12)
  await game.digita(40)
  expect(game.fala()).toBe('Aqui é somar, não multiplicar: 5 mais 8.')
  await game.digita(13)
  await testa(
    game,
    item,
    'diferente',
    [1, '(3, 9), (4, 8), (5, 7): chegou em 2 jogadas. Este caso só confirma.'],
    [1, '(2, 10) tem os dois positivos, e a teria de descer de 3 para 2.'],
  )
  await game.close()
})

test('V23 M2: o monte de 5 depois; prevê “Não dá”; 4 jogadas; só “a sobra ☐ fica”: 0 e 3 voltam; 1; a fronteira', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  for (const jogada of ['Põe 2 peças', 'Tira 2 peças', 'Põe 2 peças', 'Põe 2 peças'])
    await game.tap(jogada)
  // O desenho já mostra a 1ª sobra: uma lacuna só, e o Zappy pergunta pela sobra que fica.
  expect(game.fala()).toBe('Todos ímpares, e 12 é par! Com +2 ou −2, que sobra fica no monte?')
  expect(game.container.textContent).toContain('2 pares e a sobra')
  expect(game.el('Lacuna da sobra que fica')).not.toBeNull()
  expect(
    game.buttons().filter((b) => (b.getAttribute('aria-label') ?? '').startsWith('Lacuna da')),
  ).toHaveLength(1)
  await game.digita(0)
  expect(game.fala()).toBe('+2 ou −2 põe ou tira um par inteiro: a peça sem par não sai.')
  await game.digita(3)
  expect(game.fala()).toBe('Os 2 que entram formam um par novo: a sobra não muda.')
  await game.digita(1)
  expect(game.state().play).toMatchObject({ registro: [1] })
  await testa(
    game,
    item,
    'certa',
    [2, 'Não chega mesmo: 12 é par, e o jogo só tem ímpares. Só confirma.'],
    [0, 'O alvo 51 pede 23 jogadas de +2: 20 testes ainda não chegam lá.'],
  )
  await game.close()
})
