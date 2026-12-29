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
import { invParidadeFala, invRestosFala } from '@sistemazero/core/activity-games/explorador/n1'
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

/** Deixa o tempo passar dentro do `act` (a volta do ponteiro no relógio de restos). */
const espera = (ms: number) => act(async () => new Promise((fim) => setTimeout(fim, ms)))
/** Espera o ponteiro parar depois da fala `desde` (cada `act` deixa a volta andar um passo). */
async function ateParar(game: Jogo, desde: number) {
  const parou = () => game.said.slice(desde).some((fala) => fala?.startsWith('Parou!'))
  for (let k = 0; k < 80 && !parou(); k++) await espera(150)
}

test('A05 M1: prevê “Pede 10”; 4 + 4; mais uma; 8 volta; 9; a revisão', async () => {
  const item = momento(5, 1)
  const game = await mount(item)
  await preve(game, item, 'Pede 10')
  for (let k = 0; k < 4; k++) await game.tap('Caixa 1')
  for (let k = 0; k < 4; k++) await game.tap('Caixa 2')
  expect(game.fala()).toBe('4 em cada: é o pior caso. Quantas peças você pôs? Complete o registro.')
  await game.digita(8)
  expect(game.fala()).toBe('Pior caso montado e ainda nenhuma caixa com 5. Ponha mais uma.')
  await game.tap('Caixa 1')
  await game.digita(8)
  expect(game.fala()).toBe('Com 8 dá para não ter 5. Conte a peça a mais.')
  await game.digita(9)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: é isso que a pergunta pede.',
    0,
    '10 dá 5 em cada uma. Basta uma caixa com 5: antes disso já garante.',
  )
  await game.close()
})

test('A05 M2: prevê “4 a mais”; 12 no pior caso; a 13ª; 12 volta; 13; a revisão', async () => {
  const item = momento(5, 2)
  const game = await mount(item)
  await preve(game, item, '4 a mais')
  for (let k = 0; k < 4; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3']) await game.tap(caixa)
  expect(game.fala()).toBe('Todas com 4: é o pior caso. E a próxima peça?')
  await game.tap('Caixa 2')
  await game.digita(12)
  expect(game.fala()).toBe('Com 12 todas ficam com 4.')
  await game.digita(13)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: com 4 em cada, ainda não há 5 juntas.',
    0,
    'Testar mais não basta: 4, 4 e 4 já mostra que 12 não garante.',
  )
  await game.close()
})

test('A06 M1: prevê “Antes”; 18, 36; 54; os toques de B e o 4º de A; 432 volta; 72; a revisão', async () => {
  const item = momento(6, 1)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  await game.tap('Sino A: mais 18 segundos')
  await game.tap('Sino A: mais 18 segundos')
  await game.digita(60)
  expect(game.fala()).toBe('60 é 36 + 24, o passo de B. A toca a cada 18 s.')
  await game.digita(54)
  for (let k = 0; k < 3; k++) await game.tap('Apito B: mais 24 segundos')
  await game.tap('Sino A: mais 18 segundos')
  await game.digita(432)
  expect(game.fala()).toBe('18 × 24 também é um encontro, mas não o primeiro.')
  await game.digita(72)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: são os múltiplos de 18.',
    1,
    'Aos 6 s nenhum sinal toca. 6 divide os dois; o encontro é múltiplo.',
  )
  await game.close()
})

test('A06 M2: prevê “Antes”; dois de A e dois de B; 490 volta; 70; a revisão', async () => {
  const item = momento(6, 2)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  await game.tap('Sino A: mais 14 segundos')
  await game.tap('Sino A: mais 14 segundos')
  await game.tap('Apito B: mais 35 segundos')
  await game.tap('Apito B: mais 35 segundos')
  await game.digita(490)
  expect(game.fala()).toBe('Também é encontro, mas antes já tocaram juntos.')
  await game.digita(70)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são os dados do problema.',
    0,
    'Ser o maior não basta: A toca aos 14, 28, 42. Não toca aos 35.',
  )
  await game.close()
})

test('A07 M1: prevê “2 ou menos”; quatro grupos de 4; a sobra; 3 volta; 4 e 3; a revisão', async () => {
  const item = momento(7, 1)
  const config = item.config as Parameters<typeof invRestosFala.grupo>[0]
  const game = await mount(item)
  await preve(game, item, '2 ou menos')
  for (let k = 0; k < 4; k++) await game.tap('Mais um grupo de 4')
  // Com semAntecipar, a tela não diz quantos grupos nem quanto sobra antes do registro.
  expect(game.said.at(-1)).toBe('Ainda cabe outro? Tente mais um grupo de 4.')
  await game.tap('Mais um grupo de 4')
  expect(game.fala()).toBe(invRestosFala.sobra(config))
  expect(game.fala()).toBe(
    'Não cabe outro grupo de 4. Complete o registro: quantos grupos você fez?',
  )
  await game.digita(3)
  expect(game.fala()).toBe('Com 7 sobrando, ainda cabe um grupo de 4.')
  await game.digita(4)
  await game.digita(5)
  expect(game.fala()).toBe('O resto é sempre menor que 4. Com 5 soltas, ainda cabe um grupo.')
  await game.digita(3)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: dividir por 4 é fazer grupos de 4.',
    0,
    'Com 7 sobrando ainda cabe um grupo de 4. O resto é menor que 4.',
  )
  await game.close()
})

test('A07 M2: prevê “Sempre o mesmo”; 10 → 25; 3 volta; 17 → 39; 8 volta; resto sempre 4; a revisão', async () => {
  const item = momento(7, 2)
  const game = await mount(item)
  await preve(game, item, 'Sempre o mesmo')
  let desde = game.said.length
  await game.tap('Cartão 10')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(25))
  await game.digita(3)
  expect(game.fala()).toBe('3 são as voltas completas. O resto é onde o ponteiro parou.')
  await game.digita(4)
  expect(game.fala()).toBe('Isso. Será sorte? Teste outro cartão.')
  desde = game.said.length
  await game.tap('Cartão 17')
  expect(game.fala()).toBe('17 × 2 + 5 = 39. Veja as 39 peças dando voltas no relógio de 7.')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(39))
  await game.digita(4)
  expect(game.fala()).toBe('De novo a mesma casa! Conclua: o resto é sempre quanto?')
  await game.digita(8)
  expect(game.fala()).toBe('O resto por 7 vai de 0 a 6.')
  await game.digita(4)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: é o dado do problema.',
    0,
    'Dois testes não provam para todos. A conta com o resto prova.',
  )
  await game.close()
}, 20_000)

test('A08 M1: prevê “Não dá”; junta 7, 9 e 11; 16 volta; 27, ímpar; outro trio; a revisão', async () => {
  const item = momento(8, 1)
  const config = item.config as Parameters<typeof invParidadeFala.outroTrio>[0]
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  await game.tap('Cartão 7')
  await game.tap('Cartão 9')
  await game.tap('Cartão 7 + 9 = 16')
  await game.tap('Cartão 11')
  // Com semAntecipar, o cartão dos três juntos esconde a soma até o registro certo e o par ou
  // ímpar até a escolha.
  expect(game.fala()).toBe('Os três juntos. Olhe a bolinha sozinha e complete a soma.')
  expect(game.exato('Cartão 7 + 9 + 11 = ?')).not.toBeNull()
  expect(game.exato('Cartão 7 + 9 + 11 = 27')).toBeNull()
  expect(game.exato('Cartão 7 + 9 + 11 = ?')?.textContent).not.toContain('ímpar')
  await game.digita(16)
  expect(game.fala()).toBe('16 é a soma de só dois cartões. Falta o terceiro.')
  await game.digita(27)
  expect(game.exato('Cartão 7 + 9 + 11 = 27')).not.toBeNull()
  expect(game.exato('Cartão 7 + 9 + 11 = 27')?.textContent).not.toContain('ímpar')
  await game.tap('ímpar')
  expect(game.exato('Cartão 7 + 9 + 11 = 27')?.textContent).toContain('ímpar')
  await game.tap('Teste outro trio')
  expect(game.said.at(-1)).toBe(invParidadeFala.outroTrio(config))
  await game.tap('ímpar')
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: é isso que faz o número ser ímpar.',
    0,
    'Um teste não prova para todos. A bolinha sozinha explica.',
  )
  await game.close()
})

test('A08 M2: prevê “Dá”; três dominós no 3×3; contar; 0 volta; sobra 1; a revisão', async () => {
  const item = momento(8, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá')
  await game.tap('Casa 1, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 3, livre')
  await game.tap('Girar o dominó')
  await game.tap('Casa 7, livre')
  await game.tap('Contar as casas')
  await game.digita(0)
  expect(game.fala()).toBe('9 é ímpar: de 2 em 2, não fecha. Olhe a casa 9.')
  await game.digita(1)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: 3 × 3 = 9.',
    1,
    'Não conseguir não prova. A conta das casas prova.',
  )
  await game.close()
})

test('A09 M1: prevê “Não passa”; tira o pedaço; 38 volta; 16, 8; devolve; 8 volta; 19; a revisão', async () => {
  const item = momento(9, 1)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  await game.tap('Pedaço da diferença, 11, na barra do maior')
  await game.digita(38)
  expect(game.fala()).toBe('Tire o pedaço: 27 menos 11, não mais.')
  await game.digita(16)
  await game.digita(8)
  await game.tap('Devolver o pedaço')
  await game.digita(8)
  expect(game.fala()).toBe('Esse é o menor. O maior tem o pedaço 11 a mais.')
  await game.digita(19)
  await revisa(
    game,
    item,
    'diferente',
    0,
    'Esta está certa: a diferença 11 é o pedaço a mais do maior.',
    0,
    'Tirar o pedaço é menos, não mais: 27 − 11.',
  )
  await game.close()
})

test('A09 M2: prevê “Passa”; tira o pedaço; 44 volta; 22; a revisão', async () => {
  const item = momento(9, 2)
  const game = await mount(item)
  await preve(game, item, 'Passa')
  await game.tap('Tirar a diferença')
  await game.digita(44)
  expect(game.fala()).toBe('44 é 35 + 9: essa conta pega o maior duas vezes.')
  await game.digita(22)
  await revisa(
    game,
    item,
    'certa',
    0,
    'Esta está certa: são as duas condições, x + y = 35 e x − y = 9.',
    0,
    'Só com diferença 0. Aqui a diferença é 9: os dois não são iguais.',
  )
  await game.close()
})
