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
import {
  visFuncionalFala,
  visRetaFala,
  visTrigFala,
} from '@sistemazero/core/activity-games/explorador/w2'
import { W2_AULAS } from '@sistemazero/core/activity-games/explorador/w2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = W2_AULAS[aula]?.[m - 1]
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
type Cfg = Parameters<typeof visTrigFala.comeco>[0] &
  Parameters<typeof visFuncionalFala.comeco>[0] &
  Parameters<typeof visRetaFala.comeco>[0]
const cfg = (item: AulaFaiscaMomento) => item.config as unknown as Cfg

/**
 * Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelo texto dos
 * botões da previsão e da fronteira). Como o palco: o que decide (`onDecide`, ou uma mudança que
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
  /** Arrasta o botão cujo nome começa assim por (dx, dy), com o dedo (eventos de ponteiro). */
  const arrasta = async (label: string, dx: number, dy: number) => {
    const alvo = buttons().find((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )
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
  /** Espera o tempo da tela (a escolha recusada treme e limpa). */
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
    tecla,
    digita,
    arrasta,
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
  expect(game.fala()).toBeUndefined()
}

/**
 * Depois do brinquedo certo: a fronteira abre (com a comparação da previsão). Um caso que não
 * testa treme e o Zappy diz a fala dele; o caso certo ganha o selo “testa!” e aparecem a pergunta
 * e os três cartões de condição; a condição errada treme e o Zappy diz o porquê dela; a certa
 * passa com a festa.
 */
async function fronteira(
  game: Jogo,
  item: AulaFaiscaMomento,
  previu: 'certa' | 'diferente',
  casoErrado: number,
  condicaoErrada: number,
) {
  const { fronteira: f } = item.config as unknown as Passo
  const solucao = item.solution as unknown as PassoSolucao
  const { caso, certa } = solucao.fronteira
  expect(game.passou()).toBe(false)
  expect(game.fala()).toBe(K_FRONTEIRA_PEDIDO)
  const painel = () => game.el('Isso vale sempre?') ?? undefined
  expect(painel()).toBeDefined()
  expect(painel()?.textContent).toContain(f.afirmacao)
  expect(painel()?.textContent).toContain(
    previu === 'certa' ? 'Deu certo!' : 'Deu diferente: prever também é testar.',
  )
  const botaoCaso = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => (botao.textContent ?? '').startsWith(f.casos[indice] ?? '-'))
  const cartao = (indice: number) =>
    game
      .buttons(painel())
      .find((botao) => botao.textContent === `${'ABC'[indice]}${f.condicoes[indice]}`)
  expect(cartao(0)).toBeUndefined()
  // Um caso que não testa: treme e o Zappy diz por quê.
  expect(casoErrado).not.toBe(caso)
  await game.press(botaoCaso(casoErrado), `caso ${casoErrado}`)
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[casoErrado])
  expect(botaoCaso(casoErrado)?.classList).toContain('fg-wrong')
  expect(cartao(0)).toBeUndefined()
  expect(game.passou()).toBe(false)
  // O caso certo: o Zappy diz por que a afirmação cai; aparecem a pergunta e as condições.
  await game.press(botaoCaso(caso), 'caso certo')
  expect(game.fala()).toBe(solucao.fronteira.falasCasos[caso])
  expect(botaoCaso(caso)?.textContent).toContain('testa!')
  expect(painel()?.textContent).toContain(f.pergunta)
  for (const indice of [0, 1, 2]) expect(cartao(indice)).toBeDefined()
  // A condição errada: o cartão treme e o Zappy diz o porquê.
  expect(condicaoErrada).not.toBe(certa)
  await game.press(cartao(condicaoErrada), `condição ${condicaoErrada}`)
  expect(game.fala()).toBe(solucao.fronteira.falas[condicaoErrada])
  expect(game.passou()).toBe(false)
  expect(cartao(condicaoErrada)?.classList).toContain('fg-wrong')
  // A certa passa, com a festa.
  await game.press(cartao(certa), 'condição certa')
  expect(game.passou()).toBe(true)
  expect(game.fala()).toBe(solucao.explanation)
  expect(cartao(certa)?.disabled).toBe(true)
}

test('V19 M1: prevê “Mais”; 35, 18, 22, 30 voltam; 25; etiquetas recusadas; 15/25; 3/5', async () => {
  const item = momento(19, 1)
  const config = cfg(item)
  const game = await mount(item)
  await preve(game, item, 'Mais que 1/2')
  expect(game.el('Etiqueta do lado: hipotenusa')?.textContent).toBe('?')
  await game.tap('Etiqueta do lado: cateto 15')
  expect(game.said.at(-1)).toBe(visTrigFala.antes)
  await game.digita(35)
  expect(game.fala()).toBe('15 + 20 soma os lados: 35 × 35 = 1225, não 625.')
  expect(game.el('A hipotenusa')?.classList).toContain('fg-wrong')
  await game.digita(18)
  expect(game.fala()).toBe(
    'A hipotenusa fica de frente para o ângulo reto: é o maior lado, maior que 20.',
  )
  await game.digita(22)
  expect(game.fala()).toBe('22 × 22 = 484: falta para 625.')
  await game.digita(30)
  expect(game.fala()).toBe('30 × 30 = 900: passou de 625.')
  await game.digita(25)
  expect(game.fala()).toBe(visTrigFala.hipotenusa(config))
  expect(game.el('Etiqueta do lado: hipotenusa')?.textContent).toBe('25')
  // Toque-toque: o 20 e o 25 em cima, o 15 embaixo: a tela recusa (o lugar treme).
  await game.tap('Etiqueta do lado: cateto 20')
  expect(game.said.at(-1)).toBe(visTrigFala.escolheu)
  await game.tap('Em cima da fração')
  expect(game.said.at(-1)).toBe(
    'O 20 encosta no ângulo θ: é o adjacente. O oposto fica de frente para θ.',
  )
  expect(game.el('Em cima da fração')?.classList).toContain('fg-wrong')
  await game.tap('Etiqueta do lado: hipotenusa')
  await game.tap('Em cima da fração')
  expect(game.said.at(-1)).toBe(
    '25 é a hipotenusa: ela vai embaixo. Em cima, o lado de frente para θ.',
  )
  await game.tap('Etiqueta do lado: cateto 15')
  await game.tap('Embaixo da fração')
  expect(game.said.at(-1)).toBe(
    'O seno divide pela hipotenusa, o lado de frente para o ângulo reto.',
  )
  expect(game.state().play).toMatchObject({ num: null, den: null })
  await game.tap('Em cima da fração, vazio')
  expect(game.said.at(-1)).toBe(visTrigFala.semEtiqueta('num'))
  await game.tap('Etiqueta do lado: cateto 15')
  await game.tap('Em cima da fração, vazio')
  expect(game.said.at(-1)).toBe('Isso: o 15 fica de frente para θ. E embaixo?')
  expect(game.el('Em cima da fração, 15')).not.toBeNull()
  // Arrastar: o 20 para baixo é recusado; a hipotenusa longe volta; para baixo, monta 15/25.
  await game.arrasta('Etiqueta do lado: cateto 20', 390, -117)
  expect(game.said.at(-1)).toBe(
    'O seno divide pela hipotenusa, o lado de frente para o ângulo reto.',
  )
  const antes = game.said.length
  await game.arrasta('Etiqueta do lado: hipotenusa', -200, 100)
  expect(game.said.length).toBe(antes)
  expect(game.state().play).toMatchObject({ den: null })
  await game.arrasta('Etiqueta do lado: hipotenusa', 358, 88)
  expect(game.fala()).toBe(
    'sen θ = 15/25. Simplifique: divida em cima e embaixo pelo mesmo número.',
  )
  expect(game.el('Embaixo da fração, 25')).not.toBeNull()
  await game.digita(5)
  expect(game.fala()).toBe('Em cima fica o oposto: é o 15 que você divide.')
  await game.digita(1)
  expect(game.fala()).toBe('Que número divide 15 e 25 ao mesmo tempo? Divida o 15 por ele.')
  await game.digita(3)
  expect(game.fala()).toBe('15 ÷ 5 = 3. E embaixo?')
  await game.digita(4)
  expect(game.fala()).toBe('4 = 20 ÷ 5 viria do adjacente. Embaixo fica a hipotenusa 25.')
  await game.digita(2)
  expect(game.fala()).toBe('Divida o 25 pelo mesmo número que dividiu o 15.')
  await game.digita(5)
  await fronteira(game, item, 'certa', 1, 0)
  await game.close()
})

test('V19 M2: prevê “Dá 32”; 8, 7, 16, 2 voltam; altura 4; 32, 64, 12 voltam; 16', async () => {
  const item = momento(19, 2)
  const game = await mount(item)
  await preve(game, item, 'Dá 32')
  expect(game.el('Etiqueta do lado')).toBeNull()
  expect(game.container.textContent).toContain('sen 30° = 1/2')
  await game.digita(8)
  expect(game.fala()).toBe(
    '8 é o lado inclinado: a hipotenusa do triângulo pequeno. A altura fica de frente para o 30°.',
  )
  await game.digita(7)
  expect(game.fala()).toBe(
    'Perto de 6,9 é o pedaço deitado, encostado no 30°: o adjacente. A altura é o oposto.',
  )
  await game.digita(16)
  expect(game.fala()).toBe('A altura é cateto do triângulo pequeno: menor que a hipotenusa 8.')
  await game.digita(2)
  expect(game.fala()).toBe('No triângulo pequeno: sen 30° = altura ÷ 8.')
  await game.digita(4)
  expect(game.fala()).toBe('Altura 4. Agora a área do triângulo, com base 8.')
  await game.digita(32)
  expect(game.fala()).toBe('8 × 4 = 32 é o retângulo. O triângulo é metade dele.')
  expect(game.el('A área')?.classList).toContain('fg-wrong')
  await game.digita(64)
  expect(game.fala()).toBe('8 × 8 usa o lado inclinado como altura. A altura é a medida em pé: 4.')
  await game.digita(12)
  expect(game.fala()).toBe('8 + 4 soma. A área do triângulo é base × altura ÷ 2.')
  await game.digita(16)
  await fronteira(game, item, 'diferente', 0, 1)
  await game.close()
})

/** Toca o cartão `x` e o lugar x, depois o cartão `y` e o lugar y. */
async function escolhe(game: Jogo, x: number, y: number) {
  await game.tap(`Cartão de entrada ${x}`)
  await game.tap('Entrada x')
  await game.tap(`Cartão de entrada ${y}`)
  await game.tap('Entrada y')
}

test('V24 M1: prevê “11”; o zero; escolhas recusadas; f(2), f(3), f(5) com os erros do teclado', async () => {
  const item = momento(24, 1)
  const game = await mount(item)
  await preve(game, item, '6 + 5 = 11')
  expect(game.el('f(5) = ?, o alvo')).not.toBeNull()
  expect(game.el('f(1) = 6')).not.toBeNull()
  // x = y = 0: revela só f(0) = 0.
  await game.tap('Cartão de entrada 0')
  expect(game.said.at(-1)).toBe(visFuncionalFala.escolheu)
  await game.tap('Entrada x, vazia')
  expect(game.said.at(-1)).toBe('x = 0. E o y?')
  await game.tap('Cartão de entrada 0')
  await game.tap('Entrada y, vazia')
  expect(game.said.at(-1)).toBe(
    'x = y = 0: f(0) = f(0) + f(0), logo f(0) = 0. É verdade, mas não aproxima de f(5).',
  )
  expect(game.el('f(0) = 0')).not.toBeNull()
  expect(game.container.textContent).toContain('f(0 + 0) → f(0) = 0')
  // O zero de novo só repete; enquanto treme, os cartões esperam; depois x e y limpam.
  await escolhe(game, 0, 1)
  expect(game.said.at(-1)).toBe('f(0 + 1) = f(0) + f(1) só repete f(1): nada novo.')
  expect(game.el('Entrada x, 0')?.classList).toContain('fg-wrong')
  const n = game.said.length
  await game.tap('Cartão de entrada 3')
  expect(game.said.length).toBe(n)
  await game.espera(1300)
  expect(game.el('Entrada x, vazia')).not.toBeNull()
  await escolhe(game, 2, 1)
  expect(game.said.at(-1)).toBe(
    'f(2) ainda é ?: essa escolha não revela nada. Use entradas que a tabela já tem.',
  )
  await game.espera(1300)
  await escolhe(game, 3, 3)
  expect(game.said.at(-1)).toBe('f(6) fica fora da tabela: ela vai até f(5).')
  await game.espera(1300)
  expect(game.fala()).toBeUndefined()
  // Arrastar: x = 1, y = 1 revela f(2) e abre “f(2) = 6 + 6 = ☐☐”.
  await game.arrasta('Cartão de entrada 1', -46, -162)
  expect(game.said.at(-1)).toBe('x = 1. E o y?')
  await game.arrasta('Cartão de entrada 1', 122, -162)
  expect(game.said.at(-1)).toBe('Essa revela f(2). Some as saídas: quanto dá?')
  expect(game.container.textContent).toContain('f(2) = 6 + 6 =')
  await game.tap('Cartão de entrada 3')
  expect(game.said.at(-1)).toBe(visFuncionalFala.teclado)
  await game.digita(8)
  expect(game.fala()).toBe('f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).')
  expect(game.el('O valor de f(2)')?.classList).toContain('fg-wrong')
  await game.digita(36)
  expect(game.fala()).toBe('A regra soma f(1) e f(1), não multiplica.')
  await game.digita(2)
  expect(game.fala()).toBe('2 é a entrada x + y. O que se pede é a saída f(2).')
  await game.digita(13)
  expect(game.fala()).toBe('Confira a soma: 6 + 6.')
  await game.digita(12)
  expect(game.fala()).toBe('f(2) = 12 entrou na tabela. Que escolha chega mais perto de f(5)?')
  expect(game.el('f(2) = 12')).not.toBeNull()
  expect(game.container.textContent).toContain('f(1 + 1) = 12')
  await escolhe(game, 1, 1)
  expect(game.said.at(-1)).toBe('f(2) já está na tabela: nada novo.')
  await game.espera(1300)
  await escolhe(game, 2, 1)
  await game.digita(18)
  expect(game.fala()).toBe('f(3) = 18 entrou na tabela. Que escolha chega mais perto de f(5)?')
  await escolhe(game, 3, 2)
  expect(game.container.textContent).toContain('f(5) = 18 + 12 =')
  await game.digita(11)
  expect(game.fala()).toBe('f(1) + 5 soma a entrada à saída. A regra soma saídas: f(3) + f(2).')
  await game.digita(30)
  expect(game.el('f(5) = 30, o alvo')).not.toBeNull()
  await fronteira(game, item, 'diferente', 0, 0)
  await game.close()
}, 20_000)

test('V24 M2: prevê “28”; f(3) desconhecido; sem a soma no registro; f(2) = 14; f(4) = 28', async () => {
  const item = momento(24, 2)
  const game = await mount(item)
  await preve(game, item, '4 × 7 = 28')
  expect(game.el('f(4) = ?, o alvo')).not.toBeNull()
  expect(game.el('f(1) = 7')).not.toBeNull()
  await escolhe(game, 1, 3)
  expect(game.said.at(-1)).toBe(
    'f(3) ainda é ?: essa escolha não revela nada. Use entradas que a tabela já tem.',
  )
  await game.espera(1300)
  await escolhe(game, 1, 1)
  expect(game.said.at(-1)).toBe('Quanto vale f(2)?')
  expect(game.container.textContent).toContain('f(2) =')
  expect(game.container.textContent).not.toContain('7 + 7')
  await game.digita(9)
  expect(game.fala()).toBe('f(1) + 2 soma a entrada à saída. A regra soma saídas: f(1) + f(1).')
  await game.digita(15)
  expect(game.fala()).toBe('Some as saídas f(1) e f(1) da tabela.')
  await game.digita(14)
  expect(game.fala()).toBe('f(2) = 14 entrou na tabela. Que escolha chega mais perto de f(4)?')
  await game.arrasta('Cartão de entrada 2', -146, -162)
  await game.arrasta('Cartão de entrada 2', 22, -162)
  expect(game.said.at(-1)).toBe('Quanto vale f(4)?')
  await game.digita(28)
  await fronteira(game, item, 'certa', 1, 1)
  await game.close()
}, 20_000)

test('V25 M1: prevê “t = 36”; 3, 5 voltam; 6t = 36; 36, 30, 5 voltam; t = 6; P pelo controle', async () => {
  const item = momento(25, 1)
  const game = await mount(item)
  await preve(game, item, 't = 36')
  expect(game.el('Controle de t')).toBeNull()
  await game.tap('Ponto P')
  expect(game.said.at(-1)).toBe(visRetaFala.toque(false))
  await game.arrasta('Ponto P', 60, -100)
  expect(game.state().play).toMatchObject({ t: 0 })
  await game.digita(3)
  expect(game.fala()).toBe('Só 3t olha o z. Junte os três: t + 2t + 3t.')
  expect(game.el('Quantos t ao todo')?.classList).toContain('fg-wrong')
  await game.digita(5)
  expect(game.fala()).toBe('Junte os termos: t, 2t e 3t são quantos t ao todo?')
  await game.digita(6)
  expect(game.fala()).toBe('6t = 36. Quanto vale t?')
  await game.digita(36)
  expect(game.fala()).toBe('36 é o lado direito. A reta dá t + 2t + 3t = 6t = 36: t é bem menor.')
  await game.digita(30)
  expect(game.fala()).toBe('36 − 6 tira. 6t quer dizer 6 vezes t.')
  await game.digita(5)
  expect(game.fala()).toBe('Com t = 5: 5 + 10 + 15 = 30, não 36.')
  await game.digita(6)
  expect(game.fala()).toBe('t = 6. Confira no desenho: leve P até t = 6 com o +.')
  expect(game.el('Controle de t')).not.toBeNull()
  expect(game.el('Teclado de números')).toBeNull()
  await game.tap('Diminuir t')
  expect(game.said.at(-1)).toBe('Neste desenho, t vai de 0 a 11.')
  await game.tap('Aumentar t')
  await game.tap('Aumentar t')
  expect(game.said.at(-1)).toBe('x + y + z = 12: ainda falta para 36.')
  expect(game.el('Mostrador de P')?.textContent).toBe('P = (2, 4, 6)x + y + z = 2 + 4 + 6 = 12')
  // Arrastar P além do plano avisa que passou.
  await game.arrasta('Ponto P', 58, -104)
  expect(game.said.at(-1)).toBe('42 passou de 36: P já atravessou o plano. Volte.')
  expect(game.state().play).toMatchObject({ t: 7 })
  expect(game.passou()).toBe(false)
  // O clique que o navegador manda logo depois de um arraste não conta: espera um instante.
  await game.espera(10)
  await game.tap('Ponto P')
  expect(game.said.at(-1)).toBe(visRetaFala.toque(true))
  await game.tap('Diminuir t')
  expect(game.el('Mostrador de P')?.textContent).toContain('P = (6, 12, 18)')
  await fronteira(game, item, 'diferente', 0, 0)
  await game.close()
})

test('V25 M2: prevê “Menor que 6”; 24, 8, 12, 3 voltam; t = 4; arrastar P até o plano', async () => {
  const item = momento(25, 2)
  const game = await mount(item)
  await preve(game, item, 'Menor que 6')
  expect(game.container.textContent).toContain('x + y + z = 24')
  expect(game.container.textContent).not.toContain('t + 2t + 3t = 24')
  await game.digita(24)
  expect(game.fala()).toBe('24 é o lado direito. A reta dá t + 2t + 3t = 6t = 24: t é bem menor.')
  await game.digita(8)
  expect(game.fala()).toBe('3t = 24 olha só o z. A soma toda é t + 2t + 3t.')
  await game.digita(12)
  expect(game.fala()).toBe('2t = 24 olha só o y. A soma toda é t + 2t + 3t.')
  await game.digita(3)
  expect(game.fala()).toBe('Com t = 3: 3 + 6 + 9 = 18, não 24.')
  await game.digita(4)
  expect(game.fala()).toBe('t = 4. Confira no desenho: leve P até t = 4 com o +.')
  await game.arrasta('Ponto P', 46, -83)
  expect(game.el('Mostrador de P')?.textContent).toContain('P = (4, 8, 12)')
  await fronteira(game, item, 'certa', 0, 0)
  await game.close()
})
