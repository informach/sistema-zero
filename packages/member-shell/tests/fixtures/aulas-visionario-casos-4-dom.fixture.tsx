import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import {
  AULAS_VISIONARIO,
  AULAS_VISIONARIO_BASE,
} from '@sistemazero/core/activity-games/aulas-visionario'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_FRONTEIRA_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import { arqPitagorasFala } from '@sistemazero/core/activity-games/explorador/q1'
import { visTrigFala } from '@sistemazero/core/activity-games/explorador/w2'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

/** O momento como o curso o usa: o catálogo do Visionário, com o caso próprio do módulo 4. */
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
 * `faiscaGameDecides` reconhece) guarda a jogada e o servidor confere; as marcas voltam para a
 * tela e passar trava o jogo.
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
  /** Espera o tempo da tela (a animação do prisma que vira caixa). */
  const espera = async (ms: number) =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms))
    })
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    espera,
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
 * Depois do brinquedo certo: a fronteira abre (com a comparação da previsão). Um caso que não
 * testa treme e diz a fala dele; o caso certo ganha o selo “testa!” e aparecem a pergunta e os
 * três cartões de condição; a condição errada fica marcada e diz o porquê; a certa passa com a
 * festa.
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
  const caso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').replace(/testa!$/, '') === fronteira.casos[indice])
  const condicao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${fronteira.condicoes[indice]}`)
  expect(condicao(0)).toBeUndefined()
  // Um caso que não testa: treme, e diz a fala dele.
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
  // Uma condição errada: fica marcada, e diz o porquê dela.
  const [errada, falaErrada] = condicaoErrada
  expect(errada).not.toBe(certa)
  await game.press(condicao(errada), `condição ${errada}`)
  expect(game.fala()).toBe(falaErrada)
  expect(game.passou()).toBe(false)
  expect(condicao(errada)?.classList).toContain('fg-wrong')
  // A certa passa com a festa.
  await game.press(condicao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(condicao(certa)?.disabled).toBe(true)
}

test('V16 M1: prevê “Mais que 25”; o cateto recusado; 25 volta; 1225; 25 e 30 voltam; 35', async () => {
  const item = momento(16, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que 25')
  await game.tap('Lado: lado 12')
  expect(game.said.at(-1)).toBe(arqPitagorasFala.cateto)
  await game.tap('Lado: diagonal 37')
  expect(game.fala()).toBe(
    'A diagonal é a hipotenusa. Os quadrados: 1369 e 144. Quanto sobra para o quadrado do outro lado?',
  )
  // `semAntecipar`: o pedido do lado não diz o quadrado antes de ele ser registrado.
  expect(game.container.textContent).toContain('que número vezes ele mesmo dá esse quadrado?')
  expect(game.container.textContent?.includes('1225')).toBe(false)
  await game.digita(25)
  expect(game.fala()).toBe('Isso tira os lados. Aqui são os quadrados, não os lados.')
  await game.digita(1225)
  expect(game.container.textContent).toContain('que número vezes ele mesmo dá 1225?')
  await game.digita(25)
  expect(game.fala()).toBe('25 = 37 − 12 tira os lados. 25 × 25 = 625, não 1225.')
  await game.digita(30)
  expect(game.fala()).toBe('30 × 30 = 900: falta para 1225.')
  await game.digita(35)
  await testa(
    game,
    item,
    'certa',
    [1, 'Com 2, 3 e 9 nem dá triângulo: 2 + 3 é menos que 9. Nem testa.'],
    [2, '6, 7 e 8 são diferentes, e 36 + 49 = 85, não 64.'],
  )
  await game.close()
})

test('V16 M2: prevê “Menos que 5”; a hipotenusa 61; 1 e 60 voltam; 11; a fronteira', async () => {
  const item = momento(16, 2)
  const game = await mount(item)
  await preve(game, item, 'Menos que 5')
  await game.tap('Lado: diagonal 61')
  expect(game.fala()).toBe('A diagonal 61 é a hipotenusa. Quanto mede o outro lado?')
  await game.digita(1)
  expect(game.fala()).toBe(
    '61 − 60 = 1 tira os lados. 1 × 1 = 1, e o quadrado do outro lado é 3721 − 3600.',
  )
  await game.digita(60)
  expect(game.fala()).toBe('60 é o lado que já está no retângulo. Falta o outro lado.')
  await game.digita(11)
  await testa(
    game,
    item,
    'diferente',
    [0, '√(3721 − 3600) = √121 = 11. Este caso só confirma.'],
    [1, '11 e 60 são inteiros, e tirar dá √3479, não 61.'],
  )
  await game.close()
})

test('V17 M1: prevê “Mais perto de 36”; anda até (36, 27); 63 volta; 2025; 36 volta; 45', async () => {
  const item = momento(17, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais perto de 36')
  for (let k = 0; k < 4; k++) await game.tap('Para a direita 9')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 9')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 36 e 27. Some os quadrados: 1296 + 729.')
  await game.digita(63)
  expect(game.fala()).toBe('36 + 27 soma os lados. Aqui some os quadrados dos lados.')
  await game.digita(2025)
  expect(game.fala()).toBe('Isso: AB × AB = 2025. Que número vezes ele mesmo dá 2025?')
  await game.digita(36)
  expect(game.fala()).toBe('36 é só o lado de baixo. AB é a reta, mais longa que cada lado.')
  await game.digita(45)
  await testa(
    game,
    item,
    'certa',
    [0, 'B = A: a afirmação fala de B fora de A. Nem testa.'],
    [1, 'Em (36, 0), AB = 36 é inteiro e empata.'],
  )
  await game.close()
})

test('V17 M2: prevê “Fica igual”; cada quadrado vale 12; 84 e 80 voltam; 60; a fronteira', async () => {
  const item = momento(17, 2)
  const game = await mount(item)
  await preve(game, item, 'Fica igual')
  for (let k = 0; k < 4; k++) await game.tap('Para a direita 12')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 12')
  expect(game.fala()).toBe('Chegou em B! Os lados medem 48 e 36. Quanto mede a reta AB?')
  await game.digita(84)
  expect(game.fala()).toBe('Pela malha são 84. AB é a reta.')
  await game.digita(80)
  expect(game.fala()).toBe(
    '80 = 45 × 16 ÷ 9 usa o fator da área. AB é um comprimento, como os lados.',
  )
  await game.digita(60)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Aqui AB = 45, e não 60: este caso nem testa a afirmação.'],
    [0, '60 é inteiro, e (36, 48) também dá AB = 60.'],
  )
  await game.close()
})

test('V18 M1: prevê “Mais que uma camada”; duas camadas; 65 volta; 126; três despejos; 21 volta; 42', async () => {
  const item = momento(18, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais que uma camada')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  expect(game.fala()).toBe('Duas camadas de 63. Complete o registro: 63 × 2 = ?')
  await game.digita(65)
  expect(game.fala()).toBe('63 + 2 soma. O prisma tem 2 camadas iguais de 63.')
  await game.digita(126)
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  expect(game.fala()).toBe('Três pirâmides encheram o prisma! Complete: 126 ÷ 3 = ?')
  await game.digita(21)
  expect(game.fala()).toBe(
    '21 = 63 ÷ 3 usa só a base. A pirâmide é um terço do prisma inteiro, com as 2 camadas.',
  )
  await game.digita(42)
  await testa(
    game,
    item,
    'diferente',
    [1, 'A afirmação fala da base 63: este caso nem testa a afirmação.'],
    [1, 'A de altura 1 também pode ter a ponta no centro, e dá 21.'],
  )
  await game.close()
})

test('V18 M2: prevê “Não fica abaixo”; base 27; 9 volta; 18; a fronteira', async () => {
  const item = momento(18, 2)
  const game = await mount(item)
  await preve(game, item, 'Não fica abaixo')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  expect(game.fala()).toBe('Três pirâmides encheram o prisma. Qual é o volume da pirâmide?')
  await game.digita(9)
  expect(game.fala()).toBe('9 = 27 ÷ 3 usa só a base. O prisma tem 2 camadas.')
  await game.digita(18)
  await testa(
    game,
    item,
    'diferente',
    [0, '27 × 2 ÷ 3 = 18, menos que 42. Este caso só confirma.'],
    [2, '45 fica abaixo de 50, e com altura 3 dá 45, mais que 42.'],
  )
  await game.close()
})

test('V19 M1: prevê “Mais perto de 1”; 56 e 30 voltam; 40; a fração por toques; 8 volta; 4/5', async () => {
  const item = momento(19, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais perto de 1')
  await game.tap('Etiqueta do lado: cateto 32')
  expect(game.said.at(-1)).toBe(visTrigFala.antes)
  await game.digita(56)
  expect(game.fala()).toBe('32 + 24 soma os lados: 56 × 56 = 3136, não 1600.')
  await game.digita(30)
  expect(game.fala()).toBe(
    'A hipotenusa fica de frente para o ângulo reto: é o maior lado, maior que 32.',
  )
  await game.digita(40)
  expect(game.fala()).toBe(visTrigFala.hipotenusa(item.config as never))
  // O 24 em cima é recusado; o 32 em cima e a hipotenusa embaixo montam a fração.
  await game.tap('Etiqueta do lado: cateto 24')
  await game.tap('Em cima da fração')
  expect(game.said.at(-1)).toBe(
    'O 24 encosta no ângulo θ: é o adjacente. O oposto fica de frente para θ.',
  )
  await game.tap('Etiqueta do lado: cateto 32')
  await game.tap('Em cima da fração, vazio')
  expect(game.said.at(-1)).toBe('Isso: o 32 fica de frente para θ. E embaixo?')
  await game.tap('Etiqueta do lado: hipotenusa')
  await game.tap('Embaixo da fração, vazio')
  expect(game.fala()).toBe(
    'sen θ = 32/40. Simplifique: divida em cima e embaixo pelo mesmo número.',
  )
  await game.digita(8)
  expect(game.fala()).toBe(
    '8 vem de dividir por um número pequeno demais. Use o maior número que divide 32 e 40.',
  )
  await game.digita(4)
  expect(game.fala()).toBe('32 ÷ 8 = 4. E embaixo?')
  await game.digita(3)
  expect(game.fala()).toBe('3 = 24 ÷ 8 viria do adjacente. Embaixo fica a hipotenusa 40.')
  await game.digita(5)
  await testa(
    game,
    item,
    'certa',
    [2, 'Hipotenusa 17: 8/17 não é 4/5. Este caso nem testa a afirmação.'],
    [1, '8 e 6 são pares e também dão sen θ = 4/5.'],
  )
  await game.close()
})

test('V19 M2: prevê “Dá 98”; 14 e 12 voltam; altura 7; 98 e 21 voltam; 49', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá 98')
  expect(game.container.textContent).toContain('sen 30° = 1/2')
  await game.digita(14)
  expect(game.fala()).toBe(
    '14 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
  )
  await game.digita(12)
  expect(game.fala()).toBe(
    'Perto de 12,1 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
  )
  await game.digita(7)
  expect(game.fala()).toBe('Altura 7. Agora a área do triângulo, com base 14.')
  await game.digita(98)
  expect(game.fala()).toBe('14 × 7 = 98 é o retângulo. O triângulo é metade dele.')
  await game.digita(21)
  expect(game.fala()).toBe('14 + 7 soma. A área do triângulo é base × altura ÷ 2.')
  await game.digita(49)
  await testa(
    game,
    item,
    'diferente',
    [2, 'Aqui muda um lado, e não o ângulo: nem testa a afirmação.'],
    [0, '30° e 150° são múltiplos de 30°, e os dois dão área 49.'],
  )
  await game.close()
})

test('Sem `semAntecipar` (o protótipo, de onde o Realizador parte): a tela de antes', async () => {
  const prototipo = AULAS_VISIONARIO_BASE[16]?.[0]
  if (!prototipo) throw new Error('Protótipo ausente: 16 1')
  const game = await mount(prototipo)
  await preve(game, prototipo, 'Mais que 16')
  expect(game.container.textContent).toContain('que número vezes ele mesmo dá 576?')
  await game.close()
})
