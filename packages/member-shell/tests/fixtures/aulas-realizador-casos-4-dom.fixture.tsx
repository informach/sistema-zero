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
import { invParidadeFala, invRestosFala } from '@sistemazero/core/activity-games/explorador/n1'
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
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    fracao,
    espera,
    el,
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
  expect(game.fala()).toBe(K_SITUACAO_PEDIDO)
  const painel = () => game.el('Situação nova') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(s.contexto)
  expect(painel()?.textContent).toContain('Qual caminho usa a mesma matemática da aula?')
  expect(painel()?.textContent).toContain(
    certa
      ? `Sua previsão: ${prevista}. Deu certo!`
      : `Sua previsão: ${prevista}. Deu diferente: prever também é testar.`,
  )
  const metodo = (i: number) =>
    game
      .buttons(painel())
      .find(
        (botao) =>
          botao.textContent === s.metodos[i] || botao.textContent === `${s.metodos[i]}mesma ideia`,
      )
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
    expect(metodo(i)?.getAttribute('aria-pressed')).toBe('true')
    expect(razao(0)).toBeUndefined()
  }
  // O caminho certo: ganha o selo, e aparecem a pergunta e as 3 razões.
  await game.press(metodo(resposta.metodo), 'caminho certo')
  expect(game.fala()).toBe(resposta.falasMetodos[resposta.metodo])
  expect(game.passou()).toBe(false)
  expect(metodo(resposta.metodo)?.textContent).toBe(`${s.metodos[resposta.metodo]}mesma ideia`)
  expect(metodo(resposta.metodo)?.disabled).toBe(true)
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

/** Deixa o tempo passar dentro do `act` (a volta do ponteiro no relógio de restos). */
const espera = (ms: number) => act(async () => new Promise((fim) => setTimeout(fim, ms)))
/** Espera o ponteiro parar depois da fala `desde` (cada `act` deixa a volta andar um passo). */
async function ateParar(game: Jogo, desde: number) {
  const parou = () => game.said.slice(desde).some((fala) => fala?.startsWith('Parou!'))
  for (let k = 0; k < 80 && !parou(); k++) await espera(150)
}

// ── O módulo 4 do Realizador com o caso próprio (`rv4-casos.ts`, revisão de 22/12/2026) ────────

test('R19 M1: prevê “Certa pela regra”; a regra do círculo, o cartão; liso volta; o desenho listrado; a situação', async () => {
  const item = momento(19, 1)
  const game = await mount(item)
  await preve(game, item, 'Certa pela regra')
  await game.tap('A regra: todo círculo é listrado')
  expect(game.fala()).toBe('A regra: todo círculo é listrado. Agora toque no cartão.')
  await game.tap('O cartão')
  await game.tap('liso')
  expect(game.fala()).toBe('Liso contradiz a regra: ela vale para todo círculo, sem exceção.')
  await game.tap('listrado')
  await game.tap('Desenho listrado')
  await game.tap('Lacuna do registro')
  await situacao(game, item, 'Certa pela regra')
  await game.close()
})

test('R19 M2: prevê “Não precisa”; o triângulo listrado quebra; o quadrado liso abre a situação', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Não precisa')
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
  }
  await fazer('triângulo', 'listrado')
  expect(game.fala()).toBe('Quebra a regra: todo triângulo é liso.')
  await fazer('triângulo', 'liso')
  expect(game.fala()).toBe('Respeita a regra: é triângulo e liso.')
  await fazer('quadrado', 'liso')
  await situacao(game, item, 'Não precisa')
  await game.close()
})

test('R20 M1: prevê “Fica abaixo”; 650 na barra; 65 volta; 130, 780; nova barra; 130 volta; 195, 585; a situação', async () => {
  const item = momento(20, 1)
  const game = await mount(item)
  await preve(game, item, 'Fica abaixo')
  expect(game.container.textContent).toContain('100% = 650')
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  await game.digita(65)
  expect(game.fala()).toBe('65 é 10%, uma coluna só. 20% são duas colunas.')
  await game.digita(130)
  await game.digita(780)
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra', 2)
  await game.digita(130)
  expect(game.fala()).toBe('Esse é o aumento. Agora os 25% são do novo valor, a barra nova.')
  await game.digita(195)
  await game.digita(585)
  await situacao(game, item, 'Fica abaixo')
  await game.close()
})

test('R20 M2: prevê “Não passa”; três colunas, nova barra, um quarto; 378 volta; 351; a situação', async () => {
  const item = momento(20, 2)
  const game = await mount(item)
  await preve(game, item, 'Não passa')
  for (let k = 0; k < 3; k++) await game.tap('Lugar de coluna nova')
  await game.tap('Nova barra')
  await game.tap('Um quarto da barra')
  await game.digita(378)
  expect(game.fala()).toBe('Os 25% são do novo valor, a barra nova, não de 360.')
  await game.digita(351)
  await situacao(game, item, 'Não passa')
  await game.close()
})

test('R21 M1: prevê “Mais de 200 m”; a régua; 4 cm; 24000 cm; 2400 volta; 240; a situação', async () => {
  const item = momento(21, 1)
  const game = await mount(item)
  await preve(game, item, 'Mais de 200 m')
  await game.tap('Régua em centímetros')
  await game.tap('4')
  for (let k = 0; k < 4; k++) await game.tap('1 centímetro do mapa')
  await game.digita(24000)
  await game.digita(2400)
  expect(game.fala()).toBe('1 m tem 100 cm, não 10.')
  await game.digita(240)
  await situacao(game, item, 'Mais de 200 m')
  await game.close()
})

test('R21 M2: prevê “Quatro vezes menor”; 1 : 1500; 240 volta; 60; a situação', async () => {
  const item = momento(21, 2)
  const game = await mount(item)
  await preve(game, item, 'Quatro vezes menor')
  await game.tap('Régua em centímetros')
  await game.tap('4')
  for (let k = 0; k < 4; k++) await game.tap('1 centímetro do mapa')
  await game.digita(240)
  expect(game.fala()).toBe(
    'Essa é a distância da escala de antes. Confira quanto vale cada cm agora.',
  )
  await game.digita(60)
  await situacao(game, item, 'Quatro vezes menor')
  await game.close()
})

test('R22 M1: prevê “Sobra”; três grupos de 6; a sobra; 2 volta; 3 e 2; a situação', async () => {
  const item = momento(22, 1)
  const config = item.config as Parameters<typeof invRestosFala.grupo>[0]
  const game = await mount(item)
  await preve(game, item, 'Sobra')
  for (let k = 0; k < 3; k++) await game.tap('Mais um grupo de 6')
  // Com semAntecipar, a tela não diz quantos grupos nem quanto sobra antes do registro.
  expect(game.said.at(-1)).toBe('Ainda cabe outro? Tente mais um grupo de 6.')
  await game.tap('Mais um grupo de 6')
  expect(game.fala()).toBe(invRestosFala.sobra(config))
  expect(game.fala()).toBe(
    'Não cabe outro grupo de 6. Complete o registro: quantos grupos você fez?',
  )
  await game.digita(2)
  expect(game.fala()).toBe('Com 8 sobrando, ainda cabe um grupo de 6.')
  await game.digita(3)
  await game.digita(2)
  await situacao(game, item, 'Sobra')
  await game.close()
})

test('R22 M2: prevê “Sempre o mesmo”; 8 → 33; 9 volta; 14 → 57; resto sempre 3; a situação', async () => {
  const item = momento(22, 2)
  const game = await mount(item)
  await preve(game, item, 'Sempre o mesmo')
  let desde = game.said.length
  await game.tap('Cartão 8')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(33))
  await game.digita(9)
  expect(game.fala()).toBe(
    '9 é 4 × 2 + 1, mas o resto por 6 nunca passa de 5. Olhe onde o ponteiro parou.',
  )
  await game.digita(3)
  expect(game.fala()).toBe('Isso. Será sorte? Teste outro cartão.')
  desde = game.said.length
  await game.tap('Cartão 14')
  await ateParar(game, desde)
  expect(game.said.at(-1)).toBe(invRestosFala.parou(57))
  await game.digita(3)
  expect(game.fala()).toBe('De novo a mesma casa! Conclua: o resto é sempre quanto?')
  await game.digita(3)
  await situacao(game, item, 'Sempre o mesmo')
  await game.close()
}, 20_000)

test('R23 M1: prevê “Não pode”; junta 5, 11 e 13; 16 volta; 29, ímpar; outro trio; a situação', async () => {
  const item = momento(23, 1)
  const config = item.config as Parameters<typeof invParidadeFala.outroTrio>[0]
  const game = await mount(item)
  await preve(game, item, 'Não pode')
  await game.tap('Cartão 5')
  await game.tap('Cartão 11')
  await game.tap('Cartão 5 + 11 = 16')
  await game.tap('Cartão 13')
  // Com semAntecipar, a fala dos três juntos não diz a soma.
  expect(game.fala()).toBe('Os três juntos. Olhe a bolinha sozinha e complete a soma.')
  await game.digita(16)
  expect(game.fala()).toBe('16 é a soma de só dois cartões. Falta o terceiro.')
  await game.digita(29)
  await game.tap('ímpar')
  await game.tap('Teste outro trio')
  expect(game.said.at(-1)).toBe(invParidadeFala.outroTrio(config))
  await game.tap('ímpar')
  await situacao(game, item, 'Não pode')
  await game.close()
})

test('R23 M2: prevê “Não dá”; o tabuleiro 7×7 cabe ao lado do painel; três dominós; contar; 0 volta; sobra 1; a situação', async () => {
  const item = momento(23, 2)
  const game = await mount(item)
  await preve(game, item, 'Não dá')
  // A casa do 7×7 é menor: a última casa termina antes do painel (x 476).
  const ultima = game.el('Casa 49, livre')
  expect(ultima !== null).toBe(true)
  const fim =
    Number.parseFloat(ultima?.style.left ?? '') + Number.parseFloat(ultima?.style.width ?? '')
  expect(fim).toBeLessThan(476)
  await game.tap('Casa 1, livre')
  await game.tap('Casa 3, livre')
  await game.tap('Casa 5, livre')
  await game.tap('Contar as casas')
  expect(game.fala()).toBe(invParidadeFala.contar(7))
  await game.digita(0)
  expect(game.fala()).toBe('49 é ímpar: de 2 em 2, não fecha. Olhe a casa 49.')
  await game.digita(1)
  await situacao(game, item, 'Não dá')
  await game.close()
})

test('R24 M1: prevê “Depois”; 15, 30; 55 volta; 45; os toques de B; 375 volta; 75; a situação', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, 'Depois')
  await game.tap('Sino A: mais 15 segundos')
  await game.tap('Sino A: mais 15 segundos')
  await game.digita(55)
  expect(game.fala()).toBe('55 é 30 + 25, o passo de B. A toca a cada 15 s.')
  await game.digita(45)
  for (let k = 0; k < 2; k++) await game.tap('Sino A: mais 15 segundos')
  for (let k = 0; k < 3; k++) await game.tap('Apito B: mais 25 segundos')
  await game.digita(375)
  expect(game.fala()).toBe('15 × 25 também é um encontro, mas não o primeiro.')
  await game.digita(75)
  await situacao(game, item, 'Depois')
  await game.close()
})

test('R24 M2: prevê “Vem depois”; dois de A e dois de B; 32 volta; 48 volta; 96; a situação', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, 'Vem depois')
  await game.tap('Sino A: mais 24 segundos')
  await game.tap('Sino A: mais 24 segundos')
  await game.tap('Apito B: mais 32 segundos')
  await game.tap('Apito B: mais 32 segundos')
  await game.digita(32)
  expect(game.fala()).toBe('A toca aos 24, 48, 72: não toca aos 32.')
  await game.digita(48)
  expect(game.fala()).toBe('A toca aos 48, mas B não: confira os toques de B, de 32 em 32.')
  await game.digita(96)
  await situacao(game, item, 'Vem depois')
  await game.close()
})
