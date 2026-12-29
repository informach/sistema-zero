import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { faiscaGameDecides } from '@sistemazero/core/activity-games/decides'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K_REVISAO_PEDIDO } from '@sistemazero/core/activity-games/explorador/kit-aulas'
import {
  ARQ_FALA_TECLADO,
  arqCandidatosFala,
  arqPitagorasFala,
  arqRegrasFala,
  arqSemelhancaFala,
} from '@sistemazero/core/activity-games/explorador/q1'
import { Q1_AULAS } from '@sistemazero/core/activity-games/explorador/q1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = Q1_AULAS[aula]?.[m - 1]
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
 * `faiscaGameDecides` reconhece) guarda a jogada sem marcas e, num segundo momento (a conferência
 * do servidor), confere; as marcas voltam para a tela e passar trava o jogo.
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
  const confereSePendente = async () => {
    if (!pendente) return
    pendente = false
    await act(async () => {
      confere()
      render()
    })
  }
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
    await confereSePendente()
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
  /** Arrasta o botão com este nome por (dx, dy), com o dedo (eventos de ponteiro). */
  const arrasta = async (label: string, dx: number, dy: number) => {
    const alvo = buttons().find((element) => element.getAttribute('aria-label') === label)
    if (!alvo) throw new Error(`Botão ausente: ${label}`)
    const evento = (tipo: string, x: number, y: number) =>
      new PointerEvent(tipo, {
        pointerId: 3,
        pointerType: 'touch',
        button: 0,
        clientX: x,
        clientY: y,
        bubbles: true,
      })
    await act(async () => alvo.dispatchEvent(evento('pointerdown', 100, 100)))
    await act(async () => alvo.dispatchEvent(evento('pointermove', 100 + dx / 2, 100 + dy / 2)))
    await act(async () => alvo.dispatchEvent(evento('pointermove', 100 + dx, 100 + dy)))
    await act(async () => alvo.dispatchEvent(evento('pointerup', 100 + dx, 100 + dy)))
    await confereSePendente()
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
    arrasta,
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
 * Depois do brinquedo certo: a revisão abre (com a comparação da previsão). Uma linha certa treme
 * e o Zappy diz a fala dela; a linha errada fica riscada e aparecem os três cartões; a correção
 * errada fica marcada e o Zappy diz o porquê dela; a certa passa com a festa.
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
  // Uma linha certa: treme e o Zappy diz por que está certa.
  expect(linhaCerta).not.toBe(errada)
  await game.press(linha(linhaCerta), `linha ${linhaCerta}`)
  expect(game.fala()).toBe(solucao.revisao.falasLinhas[linhaCerta])
  expect(linha(linhaCerta)?.classList).toContain('fg-wrong')
  expect(cartao(0)).toBeUndefined()
  // A linha errada: fica riscada e aparecem os três cartões.
  await game.press(linha(errada), `linha ${errada}`)
  expect(game.fala()).toBe(revisao.pergunta)
  expect(linha(errada)?.innerHTML).toContain('line-through')
  expect(linha(errada)?.disabled).toBe(true)
  for (const indice of [0, 1, 2]) expect(cartao(indice)).toBeDefined()
  // A correção errada: o cartão fica marcado e o Zappy diz o porquê.
  expect(correcaoErrada).not.toBe(certo)
  await game.press(cartao(correcaoErrada), `cartão ${correcaoErrada}`)
  expect(game.fala()).toBe(solucao.revisao.falas[correcaoErrada])
  expect(game.passou()).toBe(false)
  expect(cartao(correcaoErrada)?.classList).toContain('fg-wrong')
  expect(cartao(correcaoErrada)?.getAttribute('aria-pressed')).toBe('true')
  // A certa passa, com a festa.
  await game.press(cartao(certo), 'cartão certo')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(certo)?.disabled).toBe(true)
}

test('A10 M1: prevê “Nenhum”; 4 e 3, 6 e 1 recusados; 5 e 2; 3, 7, 4, 21 voltam; 10', async () => {
  const item = momento(10, 1)
  const config = item.config as Parameters<typeof arqCandidatosFala.par>[0]
  const game = await mount(item)
  await preve(game, item, 'Nenhum')
  await game.tap('Par 4 e 3')
  expect(game.said.at(-1)).toBe('4 + 3 = 7, mas 4 − 3 = 1: diferença 1, não 3.')
  expect(game.el('Par 4 e 3, diferença 1')).not.toBeNull()
  await game.tap('Par 6 e 1')
  expect(game.said.at(-1)).toBe(arqCandidatosFala.par(config, 2))
  expect(game.state().play).toMatchObject({ testados: [0, 2] })
  expect(game.fala()).toBeUndefined()
  await game.tap('Par 5 e 2')
  expect(game.fala()).toBe('5 − 2 = 3: o ponto cai na linha. Volte ao enunciado: 5 + 2 = ?')
  expect(game.el('somam 7: falta conferir')).not.toBeNull()
  await game.tap('Par 7 e 0')
  expect(game.said.at(-1)).toBe(ARQ_FALA_TECLADO)
  await game.digita(3)
  expect(game.fala()).toBe('3 é a diferença. Aqui é a soma: o maior mais o menor.')
  expect(game.el('A soma do par')?.classList).toContain('fg-wrong')
  await game.digita(7)
  expect(game.fala()).toBe('Somam 7: confere. Agora a outra condição: 5 − 2 = ?')
  expect(game.el('somam 7: confere')).not.toBeNull()
  await game.digita(7)
  expect(game.fala()).toBe('7 é a soma. A diferença é o maior menos o menor.')
  await game.digita(3)
  expect(game.fala()).toBe(
    'As duas batem. Só esse par serve? Some as duas condições: o menor se cancela.',
  )
  expect(game.el('diferença 3: confere')).not.toBeNull()
  await game.digita(4)
  expect(game.fala()).toBe('7 − 3 = 4 tira a diferença: dá menor + menor. Aqui é maior + maior.')
  await game.digita(21)
  expect(game.fala()).toBe('Junte as condições somando, não multiplicando.')
  await game.digita(10)
  expect(game.container.textContent).toContain('maior = 10 ÷ 2 = 5')
  await revisa(game, item, 'diferente', 1, 0)
  await game.close()
})

test('A10 M2: prevê “Iguais”; 5 e 3 recusado; 4 e 4 confere as duas; 8 e 0 voltam; 4', async () => {
  const item = momento(10, 2)
  const game = await mount(item)
  await preve(game, item, 'Iguais')
  await game.tap('Par 5 e 3')
  expect(game.said.at(-1)).toBe('5 + 3 = 8, mas 5 − 3 = 2: diferença 2, não 0.')
  await game.tap('Par 4 e 4')
  expect(game.fala()).toBe('4 − 4 = 0 e 4 + 4 = 8: as duas batem. Qual é o maior?')
  expect(game.el('somam 8: confere')).not.toBeNull()
  expect(game.el('diferença 0: confere')).not.toBeNull()
  await game.digita(8)
  expect(game.fala()).toBe('8 é a soma dos dois. O maior é um número só.')
  await game.digita(0)
  expect(game.fala()).toBe('0 é a diferença. O maior é um dos números do par.')
  await game.digita(4)
  await revisa(game, item, 'certa', 0, 1)
  await game.close()
})

test('A13 M1: prevê “Nunca alcança”; avança x; colunas recusadas; empate em 5; 12 volta; 7, 5', async () => {
  const item = momento(13, 1)
  const config = item.config as Parameters<typeof arqRegrasFala.mais>[0]
  const game = await mount(item)
  await preve(game, item, 'Nunca alcança')
  await game.tap('x = 3, coluna vazia')
  expect(game.said.at(-1)).toBe(arqRegrasFala.vazia)
  await game.tap('x = 0: f dá 2, g dá 7')
  expect(game.said.at(-1)).toBe('Em x = 0, f dá 2 e g dá 7: saídas diferentes.')
  for (let k = 0; k < 3; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 3: f dá 8 e g dá 10. A distância é 2.')
  expect(game.state().play).toMatchObject({ x: 3, empate: false })
  await game.tap('Avançar x um passo')
  await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe(arqRegrasFala.mais(config, 5))
  await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 6: f dá 14 e g dá 13. Agora f passou de g.')
  await game.tap('x = 6: f dá 14, g dá 13')
  expect(game.said.at(-1)).toBe('Em x = 6, f dá 14 e g dá 13: saídas diferentes.')
  expect(game.fala()).toBeUndefined()
  await game.tap('x = 5: f dá 12, g dá 12')
  expect(game.fala()).toBe(
    'Empate em x = 5: as duas dão 12. Confira pela regra: tire x dos dois lados.',
  )
  await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe(ARQ_FALA_TECLADO)
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída. Aqui é o lado direito sem o x: x + 7 menos x.')
  expect(game.el('Sem o x')?.classList).toContain('fg-wrong')
  await game.digita(14)
  expect(game.fala()).toBe('Tire x dos dois lados, não some.')
  await game.digita(7)
  expect(game.fala()).toBe('x + 2 = 7. Agora tire 2 dos dois lados: x = ?')
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída. A pergunta pede a entrada x.')
  await game.digita(9)
  expect(game.fala()).toBe('Tire 2, não some: 7 menos 2.')
  await game.digita(5)
  await revisa(game, item, 'diferente', 2, 0)
  await game.close()
})

test('A13 M2: prevê “Antes”; a tabela acaba em 7; x = 2 recusado; empate em 4; 12 e 8 voltam', async () => {
  const item = momento(13, 2)
  const game = await mount(item)
  await preve(game, item, 'Antes')
  for (let k = 0; k < 4; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe('x = 4: f dá 12 e g dá 12. Achou? Toque na coluna.')
  for (let k = 0; k < 4; k++) await game.tap('Avançar x um passo')
  expect(game.said.at(-1)).toBe(arqRegrasFala.fim)
  expect(game.state().play).toMatchObject({ x: 7 })
  await game.tap('x = 2: f dá 8, g dá 10')
  expect(game.said.at(-1)).toBe('Em x = 2, f dá 8 e g dá 10: saídas diferentes.')
  await game.tap('x = 4: f dá 12, g dá 12')
  expect(game.fala()).toBe('As duas dão 12 nessa coluna. Para qual x? Responda com a entrada.')
  await game.digita(12)
  expect(game.fala()).toBe('12 é a saída das duas regras. A pergunta pede a entrada x.')
  await game.digita(8)
  expect(game.fala()).toBe('8 é a saída de g em x = 0. Leia o x da coluna do empate.')
  await game.digita(4)
  await revisa(game, item, 'certa', 1, 1)
  await game.close()
})

test('A15 M1: prevê “2 cópias”; 3 com 8 recusado; liga os lados; cobre (arrasto e toques); 4, 24', async () => {
  const item = momento(15, 1)
  const game = await mount(item)
  await preve(game, item, '2 cópias')
  await game.tap('Lado 3 do menor')
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.escolheu('menor'))
  await game.tap('Lado 8 do maior')
  expect(game.said.at(-1)).toBe('3 e 8 não correspondem: 8 não é o dobro de 3.')
  expect(game.el('Lado 3 do menor')?.classList).toContain('fg-wrong')
  // Começando pelo maior também liga.
  await game.tap('Lado 6 do maior')
  expect(game.said.at(-1)).toBe('Agora toque no lado correspondente do menor.')
  await game.tap('Lado 3 do menor')
  expect(game.said.at(-1)).toBe('Isso: 6 é o dobro de 3. Ligue os outros lados.')
  expect(game.el('Lado 3 do menor, ligado')?.textContent).toBe('3|')
  expect(game.el('Lado 6 do maior, ligado')?.textContent).toBe('6|')
  await game.tap('Lado 3 do menor, ligado')
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.usado)
  await game.tap('Lado 4 do menor')
  await game.tap('Lado 8 do maior')
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 10 do maior')
  expect(game.fala()).toBe('Cada lado do maior é o dobro. Agora cubra o maior com cópias do menor.')
  expect(game.el('Lado 10 do maior, ligado')?.textContent).toBe('10|||')
  // Arrastar a cópia para longe não cobre; até o espaço 1, cobre.
  await game.arrasta('Cópia do menor', -150, 0)
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.longe)
  // Mesmo entregue em outra tarefa, o clique do arrasto não seleciona a peça.
  const copia = game.el('Cópia do menor')
  if (!copia) throw new Error('Cópia ausente')
  await new Promise((resolve) => setTimeout(resolve, 0))
  await act(async () => copia.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })))
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.longe)
  expect(copia.getAttribute('aria-pressed')).toBe('false')
  // Se o navegador omitir o clique, o próximo gesto de ponteiro ainda seleciona.
  await game.arrasta('Cópia do menor', -150, 0)
  await act(async () => {
    for (const tipo of ['pointerdown', 'pointerup']) {
      copia.dispatchEvent(
        new PointerEvent(tipo, { pointerId: 3, pointerType: 'touch', button: 0, bubbles: true }),
      )
    }
    copia.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
  })
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.copia)
  expect(copia.getAttribute('aria-pressed')).toBe('true')
  await game.arrasta('Cópia do menor', 183, -43)
  expect(game.said.at(-1)).toBe('Isso. Cubra o resto do maior.')
  expect(game.el('Espaço 1 do maior, coberto')).not.toBeNull()
  await game.tap('Espaço 1 do maior, coberto')
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.coberto)
  // A ativação sem ponteiro (detail 0, como no teclado) também continua disponível.
  await game.tap('Cópia do menor')
  expect(game.said.at(-1)).toBe(arqSemelhancaFala.copia)
  await game.tap('Espaço 4 do maior, vazio')
  expect(game.said.at(-1)).toBe('A cópia gira para caber no meio. Cubra o resto.')
  await game.tap('Espaço 2 do maior, vazio')
  await game.tap('Espaço 3 do maior, vazio')
  expect(game.fala()).toBe('As cópias cobrem o maior todo. Registre: a área ficou vezes quanto?')
  expect(game.el('Cópia do menor')).toBeNull()
  await game.digita(2)
  expect(game.fala()).toBe('O lado é que dobrou. Conte as cópias que cobrem o maior.')
  await game.digita(8)
  expect(game.fala()).toBe('Conte só as cópias dentro do maior.')
  await game.digita(4)
  expect(game.fala()).toBe('Área × 4. Agora: 4 cópias de área 6 dão quanto?')
  await game.digita(12)
  expect(game.fala()).toBe('12 = 6 × 2 usa o fator do lado. São 4 cópias de 6.')
  await game.digita(10)
  expect(game.fala()).toBe('6 + 4 soma. São 4 cópias, cada uma de área 6.')
  await game.digita(36)
  expect(game.fala()).toBe('36 = 6 × 6. São 4 cópias de 6.')
  await game.digita(24)
  expect(game.container.textContent).toContain('maior: área 24')
  await revisa(game, item, 'diferente', 0, 1)
  await game.close()
})

test('A15 M2: prevê “Continua 4”; 5 com 12 recusado; liga; 24 mostra 2 cópias, 36 três; 48', async () => {
  const item = momento(15, 2)
  const game = await mount(item)
  const copias = () => game.container.querySelectorAll('path[data-espaco]').length
  await preve(game, item, 'Continua 4')
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 12 do maior')
  expect(game.said.at(-1)).toBe('5 e 12 não correspondem: 12 não é o dobro de 5.')
  // Os dois lados 5 vão com qualquer lado 10.
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 10 do maior', 1)
  expect(game.said.at(-1)).toBe('Isso: 10 é o dobro de 5. Ligue os outros lados.')
  await game.tap('Lado 10 do maior')
  await game.tap('Lado 5 do menor')
  await game.tap('Lado 6 do menor')
  await game.tap('Lado 12 do maior')
  expect(game.fala()).toBe('Razão 2 nos três lados. Qual é a área do maior?')
  expect(game.el('Cópia do menor')).toBeNull()
  expect(copias()).toBe(0)
  await game.digita(24)
  expect(game.fala()).toBe('24 = 12 × 2 usa o fator do lado. Veja: 2 cópias cobrem só metade.')
  expect(copias()).toBe(2)
  await game.digita(36)
  expect(game.fala()).toBe('36 = 12 × 3: três cópias ainda não cobrem o maior.')
  expect(copias()).toBe(3)
  await game.digita(48)
  expect(copias()).toBe(4)
  await revisa(game, item, 'certa', 1, 0)
  await game.close()
})

test('A16 M1: prevê “Menos que 16”; catetos recusados; 16 e 776 voltam; 576; 16, 20, 25, 36; 24', async () => {
  const item = momento(16, 1)
  const game = await mount(item)
  await preve(game, item, 'Menos que 16')
  await game.tap('Lado: lado 10')
  expect(game.said.at(-1)).toBe(arqPitagorasFala.cateto)
  expect(game.el('Lado: lado 10')?.classList).toContain('fg-wrong')
  await game.tap('Lado: outro lado')
  expect(game.said.at(-1)).toBe(arqPitagorasFala.cateto)
  await game.tap('Lado: diagonal 26')
  expect(game.fala()).toBe(
    'A diagonal é a hipotenusa. Os quadrados: 676 e 100. Quanto sobra para o quadrado do outro lado?',
  )
  expect(game.el('Lado: diagonal 26')).toBeNull()
  expect(game.container.textContent).toContain('676')
  await game.digita(16)
  expect(game.fala()).toBe('Isso tira os lados. Aqui são os quadrados: 676 − 100.')
  await game.digita(776)
  expect(game.fala()).toBe('Você somou. A hipotenusa tem o quadrado maior: tire 100 de 676.')
  for (const c of '5761') await game.tecla(c)
  expect(game.said.at(-1)).toBe('Cabem só 3 algarismos aqui.')
  await game.tecla('Pronto')
  expect(game.fala()).toBe(
    'O quadrado do outro lado tem área 576. Que número vezes ele mesmo dá 576?',
  )
  await game.digita(16)
  expect(game.fala()).toBe('16 = 26 − 10 tira os lados. 16 × 16 = 256, não 576.')
  await game.digita(20)
  expect(game.fala()).toBe('20 × 20 = 400: falta para 576.')
  await game.digita(25)
  expect(game.fala()).toBe('25 × 25 = 625: passou de 576.')
  await game.digita(36)
  expect(game.fala()).toBe('Um cateto é menor que a hipotenusa 26.')
  expect(game.el('O outro lado')?.classList).toContain('fg-wrong')
  await game.digita(24)
  await revisa(game, item, 'diferente', 0, 0)
  await game.close()
})

test('A16 M2: prevê “Dobra”; o lado 20 recusado; 32, 72, 40 e 55 voltam; 48', async () => {
  const item = momento(16, 2)
  const game = await mount(item)
  await preve(game, item, 'Dobra')
  await game.tap('Lado: lado 20')
  expect(game.said.at(-1)).toBe(arqPitagorasFala.cateto)
  await game.tap('Lado: diagonal 52')
  expect(game.fala()).toBe('A diagonal 52 é a hipotenusa. Quanto mede o outro lado?')
  await game.digita(32)
  expect(game.fala()).toBe(
    '52 − 20 = 32 tira os lados. 32 × 32 = 1024, e o quadrado do outro lado é 2704 − 400.',
  )
  await game.digita(72)
  expect(game.fala()).toBe('52 + 20 soma os lados. Um cateto é menor que a hipotenusa 52.')
  await game.digita(40)
  expect(game.fala()).toBe('40 × 40 = 1600, mas o quadrado do outro lado é 2704 − 400.')
  await game.digita(55)
  expect(game.fala()).toBe('Um cateto é menor que a hipotenusa 52.')
  await game.digita(48)
  expect(game.container.textContent).toContain('2304')
  await revisa(game, item, 'certa', 1, 2)
  await game.close()
})
