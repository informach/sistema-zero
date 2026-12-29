import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { A2_AULAS } from '@sistemazero/core/activity-games/explorador/a2-aulas'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { A2_PACE } from '../../src/components/activity-library/games/explorador/a2-comum'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

// As animações (pulos, giro, contagem) andam rápido no teste.
A2_PACE.passo = 2
A2_PACE.giro = 2
A2_PACE.conta = 2
A2_PACE.volta = 2
A2_PACE.aviso = 2

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = A2_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let decided = 0
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={false}
        marks={marks}
        onChange={(next) => {
          state = next
          marks = new Set()
          render()
        }}
        onDecide={(next) => {
          decided++
          state = next
          marks = new Set()
          render()
        }}
        onSay={(text) => said.push(text)}
      />,
    )
  await act(async () => render())
  const tap = async (label: string, nth = 0) => {
    const found = [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const wait = async (ms = 40) =>
    act(async () => {
      await new Promise((resolve) => setTimeout(resolve, ms))
    })
  /** O palco devolve a conferência: as marcas aparecem até a próxima mudança. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.result === 'not_yet' ? (result.marks ?? []) : [])
    await act(async () => render())
    return result
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    wait,
    check,
    close,
    said,
    play: () => state.play as Record<string, unknown>,
    decided: () => decided,
    count: (selector: string) => container.querySelectorAll(selector).length,
  }
}

test('A05 M1: contar os três lados, girar e responder; 4 pede contar de novo, 3 passa', async () => {
  const game = await mount(momento(5, 1))
  await game.tap('Triângulo')
  expect(game.said.at(-1)).toBe('Toque nas bordas retas do triângulo.')
  await game.tap('Lado 1')
  await game.tap('Lado 1')
  expect(game.said.at(-1)).toBe('Esse lado já foi contado. Procure outro.')
  await game.tap('Lado 2')
  await game.tap('Lado 3')
  expect(game.said.slice(-2)).toEqual(['Dois!', 'Três lados! Agora gire o triângulo.'])
  expect(game.play()).toMatchObject({ lados: [0, 1, 2], giro: 0 })
  await game.tap('Lado 1')
  expect(game.said.at(-1)).toBe('Agora gire o triângulo.')
  await game.tap('Girar o triângulo')
  expect(game.play()).toMatchObject({ lados: [], giro: 1 })
  await game.wait()
  expect(game.said.at(-1)).toBe('A ponta virou para outro lado. Ainda tem quantos lados?')
  // As cartas em bolinhas (a carta 4 tem quatro).
  expect(game.count('button[aria-label="4"] span.rounded-full')).toBe(4)
  await game.tap('4')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ feedback: 'Conte de novo tocando nos lados.' })
  expect(game.count('.fg-wrong')).toBe(1)
  expect(game.count('path.fg-a2-acende')).toBe(3)
  // Contar de novo apaga a carta.
  await game.tap('Lado 3')
  expect(game.play()).toMatchObject({ lados: [2], resposta: null })
  await game.tap('3')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A05 M2: o losango conta quatro lados, o círculo não tem lado reto; os três triângulos passam', async () => {
  const game = await mount(momento(5, 2))
  await game.tap('Quadrado girado')
  expect(game.play()).toMatchObject({ achados: [1] })
  expect(await game.check()).toMatchObject({ feedback: 'Esse tem quatro lados.' })
  expect(game.count('button[aria-label="Quadrado girado"]')).toBe(1)
  await game.wait()
  expect(game.said.slice(-5)).toEqual([
    '1',
    '2',
    '3',
    '4',
    'Quatro lados não é triângulo. Procure os de três.',
  ])
  await game.tap('Triângulo de ponta para cima')
  expect(game.play()).toMatchObject({ achados: [0] })
  expect(game.said.at(-1)).toBe('Isso! Três lados: triângulo.')
  await game.tap('Triângulo de ponta para cima')
  expect(game.said.at(-1)).toBe('Esse você já achou. Procure outro.')
  await game.tap('Círculo')
  expect(await game.check()).toMatchObject({ feedback: 'Esse não tem lado reto.' })
  expect(game.count('.fg-wrong')).toBe(1)
  await game.tap('Triângulo deitado')
  expect(game.play()).toMatchObject({ achados: [0, 4] })
  expect(game.said.at(-1)).toBe('Mais um! Falta um.')
  await game.tap('Triângulo de ponta para baixo')
  expect(game.play()).toMatchObject({ achados: [0, 4, 5] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A06 M1: a pedra do começo não é passo; 2ª explica, 3ª passa (só tocando)', async () => {
  const game = await mount(momento(6, 1))
  await game.tap('Debinha')
  expect(game.said.at(-1)).toBe('Arraste a Debinha, ou toque na pedra onde ela chega.')
  await game.tap('Primeira pedra')
  expect(game.said.at(-1)).toBe('Essa é a pedra do começo. Aqui ela ainda não deu nenhum passo.')
  expect(game.play()).toMatchObject({ pedra: null })
  await game.tap('Segunda pedra')
  await game.wait()
  expect(game.said).toContain('Um passo!')
  expect(game.play()).toMatchObject({ pedra: 1 })
  expect(await game.check()).toMatchObject({
    feedback: 'Daqui ela deu só um passo. A pedra do começo não é passo.',
  })
  // A pedra treme e a bandeirinha do começo também.
  expect(game.count('.fg-wrong')).toBe(2)
  await game.tap('Terceira pedra')
  await game.wait()
  expect(game.said.filter((fala) => fala === 'Dois passos!')).toHaveLength(1)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A06: na prancha encolhida, a Debinha cai na pedra em que o dedo soltou', async () => {
  const game = await mount(momento(6, 1))
  const debinha = game.container.querySelector<HTMLButtonElement>('button[aria-label^="Debinha"]')
  const caixa = debinha?.parentElement
  if (!debinha || !caixa) throw new Error('Debinha ausente')
  // A prancha de 1152 aparece na tela com 576: metade do tamanho.
  Object.defineProperty(debinha, 'offsetParent', { value: caixa })
  Object.defineProperty(caixa, 'offsetWidth', { value: 1152 })
  caixa.getBoundingClientRect = () => new DOMRect(0, 0, 576, 276)
  const dedo = (tipo: string, x: number) =>
    act(async () => {
      debinha.dispatchEvent(
        new PointerEvent(tipo, { bubbles: true, button: 0, pointerId: 1, clientX: x, clientY: 0 }),
      )
    })
  // Duas pedras são 352 no desenho e 176 na tela.
  await dedo('pointerdown', 0)
  await dedo('pointermove', 176)
  await dedo('pointerup', 176)
  await game.wait()
  expect(game.play()).toMatchObject({ pedra: 2 })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A06 M2: sete pedras, cinco passos; a sétima já são seis, a sexta passa', async () => {
  const game = await mount(momento(6, 2))
  expect(game.count('button[aria-label$="pedra"], button[aria-label*="pedra,"]')).toBe(7)
  await game.tap('Sétima pedra')
  await game.wait()
  expect(await game.check()).toMatchObject({
    feedback: 'Aqui já são seis passos. Era para avançar cinco.',
  })
  await game.tap('Sexta pedra')
  await game.wait()
  expect(game.play()).toMatchObject({ pedra: 5 })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A07 M1: tocar a peça e a casa; uma em cima da outra fica vermelha; lado a lado passa', async () => {
  const game = await mount(momento(7, 1))
  await game.tap('Casa coluna 2, linha 2')
  expect(game.said.at(-1)).toBe('Primeiro toque numa peça.')
  await game.tap('Peça laranja')
  expect(game.said.at(-1)).toBe('Toque de novo para girar. Ou toque no lugar onde ela vai.')
  await game.tap('Casa coluna 2, linha 2')
  await game.tap('Peça azul')
  await game.tap('Casa coluna 2, linha 2')
  expect(await game.check()).toMatchObject({
    feedback: 'Uma ficou em cima da outra. Olhe o vermelho.',
  })
  expect(game.count('span.fg-a2-acende')).toBe(2)
  expect(game.count('.fg-wrong')).toBe(2)
  await game.tap('Casa coluna 3, linha 2')
  expect(game.play()).toMatchObject({
    pecas: [
      { casa: [1, 1], girada: false },
      { casa: [2, 1], girada: false },
    ],
  })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A07 M2: deitada na última coluna sai da borda; girar a terceira cobre tudo', async () => {
  const game = await mount(momento(7, 2))
  await game.tap('Peça laranja')
  await game.tap('Casa coluna 2, linha 2')
  await game.tap('Peça azul')
  await game.tap('Casa coluna 2, linha 3')
  await game.tap('Peça rosa')
  await game.tap('Casa coluna 5, linha 2')
  expect(await game.check()).toMatchObject({
    feedback: 'Saiu da borda. Cubra só o lugar tracejado.',
  })
  // Devolver pela bandeja e trazer de novo, depois girar no lugar.
  await game.tap('Bandeja das peças')
  expect(game.play()).toMatchObject({ pecas: [{}, {}, { casa: null }] })
  await game.tap('Casa coluna 4, linha 2')
  await game.tap('Peça rosa')
  expect(game.play()).toMatchObject({ pecas: [{}, {}, { casa: [3, 1], girada: true }] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A08 M1: encostar as duas fitas (tocando), a de 4 parecia maior, a de 6 passa', async () => {
  const game = await mount(momento(8, 1))
  await game.tap('Segunda fita')
  expect(game.play()).toMatchObject({ onde: [10, 0] })
  expect(game.said.at(-1)).toBe('Essa encostou. Agora a outra.')
  await game.tap('Segunda fita')
  expect(game.said.at(-1)).toBe('Essa já está na linha. Encoste a outra.')
  await game.tap('Primeira fita')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'As duas começam na linha. Agora toque na fita mais comprida.',
    marks: ['etapa-2'],
  })
  expect(game.count('.fg-a2-brilha')).toBe(2)
  await game.tap('Segunda fita')
  expect(game.play()).toMatchObject({ escolha: 1 })
  expect(await game.check()).toMatchObject({
    feedback: 'Essa acaba antes. Ela parecia maior porque começava mais à frente.',
  })
  // O contorno de onde ela começava e a linha vermelha.
  expect(game.container.innerHTML).toContain('4px dashed #cf3f36')
  await game.tap('Primeira fita')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('A08 M2: medir com blocos (montinho e fita), o bloco a mais volta; 7 é a fita toda, 2 passa', async () => {
  const game = await mount(momento(8, 2))
  await game.tap('Montinho de blocos')
  expect(game.said.at(-1)).toBe('Agora toque na fita que vai ganhar o bloco.')
  await game.tap('Primeira fita')
  expect(game.play()).toMatchObject({ blocos: [1, 0] })
  for (let i = 0; i < 4; i++) await game.tap('Primeira fita')
  await game.wait()
  expect(game.said.at(-1)).toBe('A fita está medida: cinco blocos. Agora meça a outra.')
  await game.tap('Primeira fita')
  expect(game.said.at(-1)).toBe('Passou da ponta da fita. Esse bloco volta.')
  expect(game.play()).toMatchObject({ blocos: [5, 0] })
  expect(game.count('[data-a2-sobra]')).toBe(1)
  for (let i = 0; i < 7; i++) await game.tap('Segunda fita')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Cinco e sete. Quantos blocos a segunda fita tem a mais?',
  })
  expect(game.count('[aria-label="5 blocos"], [aria-label="7 blocos"]')).toBe(2)
  await game.tap('7')
  expect(await game.check()).toMatchObject({
    feedback: 'Sete é a fita toda. Quanto ela tem a mais? Olhe depois da linha vermelha.',
  })
  // Os dois blocos que passam da primeira fita brilham.
  expect(game.count('span.fg-a2-brilha')).toBe(2)
  await game.tap('2')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
