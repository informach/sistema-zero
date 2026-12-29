import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { X4_AULAS } from '@sistemazero/core/activity-games/explorador/x4-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = X4_AULAS[aula]?.[m - 1]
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
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Toca no `nth` botão cujo nome começa com `label`. */
  const tap = async (label: string, nth = 0) =>
    press(
      buttons().filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))[
        nth
      ],
      `${label} (${nth})`,
    )
  /** Toca na carta (o nome é só o número). */
  const carta = async (n: number) =>
    press(
      buttons().find((element) => element.getAttribute('aria-label') === String(n)),
      `carta ${n}`,
    )
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    await act(async () => render())
    return result
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  return {
    container,
    tap,
    carta,
    said,
    check,
    close,
    el,
    state: () => state,
    decided: () => decided,
  }
}

test('E14 M1: tirar dos dois lados (com a balança inclinada no meio) e a carta 5', async () => {
  const game = await mount(momento(14, 1))
  // As algarismos do Explorador, nada de bolinhas.
  expect(game.container.querySelectorAll('[aria-label^="Cubinho do lado das peças"]')).toHaveLength(
    6,
  )
  await game.tap('Cubinho do lado das peças')
  expect(game.said.at(-1)).toBe('A balança inclinou. Tire o mesmo do outro lado.')
  await game.tap('Cubinho do lado das peças')
  expect(game.said.at(-1)).toBe('A balança inclinou. Agora tire do outro lado.')
  await game.tap('Cubinho tirado')
  expect(game.state().play).toMatchObject({ tirados: [0, 0] })
  await game.tap('Peça escondida')
  expect(game.said.at(-1)).toBe('As peças ficam na balança. Tire só os cubinhos.')
  for (let i = 0; i < 6; i++) {
    await game.tap('Cubinho do lado das peças')
    await game.tap('Cubinho do lado do 16')
  }
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['etapa-2'] })
  await game.carta(10)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-10'] })
  expect(game.el('10')?.classList).toContain('fg-wrong')
  await game.carta(5)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E14 M2: a lua espera a estrela; estrela 5 dá 10; 6 confere; lua 5 e lua 4', async () => {
  const game = await mount(momento(14, 2))
  await game.tap('Lua')
  expect(game.said.at(-1)).toBe('Comece pela estrela. Toque num cartão para levar.')
  await game.tap('Cartão 5')
  expect(await game.check()).toMatchObject({ feedback: '5 mais 5 dá 10, não 12.' })
  expect(game.container.textContent).toContain('dá 10')
  await game.tap('Cartão 6')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  // Um cartão na estrela vale para TODAS as estrelas.
  expect(game.container.querySelectorAll('[aria-label="Estrela, vale 6"]')).toHaveLength(3)
  expect(game.container.textContent).toContain('confere')
  await game.tap('Cartão 6')
  expect(game.state().play).toMatchObject({ lua: 6 })
  expect(await game.check()).toMatchObject({ feedback: '6 mais 6 dá 12, não 10.' })
  await game.tap('Cartão 4')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E15 M1: encher caixa por caixa, a sobra vai para a 7ª; 6 aponta a sobra; 7 vence', async () => {
  const game = await mount(momento(15, 1))
  await game.tap('Caixa 3')
  expect(game.state().play).toMatchObject({ caixas: [0, 0, 5, 0, 0, 0, 0, 0] })
  await game.tap('Caixa 3')
  expect(game.said.at(-1)).toBe('Essa caixa já está cheia: cabem só 5.')
  await game.tap('Peça solta')
  expect(game.state().play).toMatchObject({ caixas: [1, 0, 5, 0, 0, 0, 0, 0] })
  await game.tap('Caixa 2')
  expect(game.said.at(-1)).toBe('Termine de encher a caixa que você começou.')
  for (const k of [1, 2, 4, 5, 6]) await game.tap(`Caixa ${k}`)
  expect(game.said.at(-1)).toBe('Falta uma peça. Toque em outra caixa vazia.')
  await game.tap('Peça solta')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.carta(6)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-6', 'caixa-6'] })
  expect(game.el('Caixa 7')?.style.animation).toContain('fg-shake')
  await game.carta(7)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E15 M2: 17 em caixas de 3; sobram 2; a 6ª não fica cheia; 5 vence', async () => {
  const game = await mount(momento(15, 2))
  for (const k of [1, 2, 3, 4, 5]) await game.tap(`Caixa ${k}`)
  expect(game.said.at(-1)).toBe('Faltam 2 peças. Toque em outra caixa vazia.')
  await game.tap('Caixa 6')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.carta(6)
  expect(await game.check()).toMatchObject({
    feedback: 'A caixa com 2 peças ainda tem um lugar vazio. Conte só as cheias.',
  })
  await game.carta(5)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E16 M1: 6 kg são 6000 g; pesos até a linha (passar volta); 650 é do saco; 350', async () => {
  const game = await mount(momento(16, 1))
  expect(game.el('O ponteiro marca')?.getAttribute('aria-label')).toBe(
    'O ponteiro marca 5650 gramas',
  )
  await game.carta(600)
  expect(await game.check()).toMatchObject({ marks: ['carta-600'] })
  await game.carta(6000)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  expect(game.el('Limite')).not.toBeNull()
  for (let i = 0; i < 3; i++) await game.tap('Peso de 100 gramas: toque')
  await game.tap('Peso de 100 gramas: toque')
  expect(game.said.at(-1)).toBe('Passou de 6000 g. O peso voltou.')
  expect(game.state().play).toMatchObject({ pesos: [100, 100, 100] })
  await game.tap('Peso de 50 gramas: toque')
  expect(game.decided()).toBe(3)
  expect(await game.check()).toMatchObject({ marks: ['etapa-3'] })
  await game.carta(650)
  expect(await game.check()).toMatchObject({ marks: ['etapa-3', 'carta-650', 'saco'] })
  expect(game.el('Saco de 5650')?.classList).toContain('fg-wrong')
  await game.carta(350)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E16 M2: 2000; pôr e tirar um peso; 1700 já estava; 300', async () => {
  const game = await mount(momento(16, 2))
  await game.carta(2000)
  await game.tap('Peso de 50 gramas: toque')
  await game.tap('Peso de 50 gramas na caixa')
  expect(game.state().play).toMatchObject({ pesos: [] })
  for (const peso of [100, 100, 50, 50]) await game.tap(`Peso de ${peso} gramas: toque`)
  expect(await game.check()).toMatchObject({ marks: ['etapa-3'] })
  await game.carta(1700)
  expect(await game.check()).toMatchObject({
    feedback: '1700 já estava na caixa. Some só os pesos que você pôs.',
  })
  await game.carta(300)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E17 M1: andar de 15 em 15 (sem pular); a linha das 10h; 90 é o evento todo; 75', async () => {
  const game = await mount(momento(17, 1))
  await game.tap('Pedaço', 3)
  expect(game.said.at(-1)).toBe('Ande um pedaço de cada vez.')
  await game.tap('+15 min')
  expect(game.said.at(-1)).toBe('Até as 10h: 15 minutos.')
  await game.tap('Pedaço', 1)
  expect(game.said.at(-1)).toBe('30 minutos. Agora são 10h15.')
  for (let i = 0; i < 4; i++) await game.tap('+15 min')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.carta(90)
  expect((await game.check()).marks).toContain('bloco-5')
  expect(game.el('Pedaço')?.style.animation).toContain('fg-shake')
  await game.carta(75)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E17 M2: uma casa por toque até a festa; 10 conta a partida; 9', async () => {
  const game = await mount(momento(17, 2))
  await game.tap('Dia 6')
  expect(game.said.at(-1)).toBe('Ande uma casa por vez: um dia de cada vez.')
  await game.tap('Dia 4')
  expect(game.said.at(-1)).toBe('1 movimento.')
  for (let i = 0; i < 8; i++) await game.tap('+1 dia')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.carta(10)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-10', 'dia-3'] })
  expect(game.el('Dia 3')?.style.animation).toContain('fg-shake')
  await game.carta(9)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E18 M1: guardar 1×12, 2×6 e 3×4; o deitado só girou; 5 linhas sobram; o menor', async () => {
  const game = await mount(momento(18, 1))
  await game.tap('Guardar')
  expect(await game.check()).toMatchObject({
    feedback: 'Contorno 26. Tem outro retângulo? Mude as linhas.',
  })
  await game.tap('1 por 12')
  expect(await game.check()).toMatchObject({ feedback: 'Antes, confira todas as escolhas.' })
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('2 linhas de 6.')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Esse já está na lista, só girou.')
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Com 5 linhas sobram quadradinhos: não fecha retângulo.')
  expect(game.container.querySelectorAll('[data-sobra="1"]').length).toBeGreaterThan(0)
  await game.tap('Guardar')
  expect(game.state().play).toMatchObject({
    lista: [
      [1, 12],
      [2, 6],
      [3, 4],
    ],
  })
  await game.tap('2 por 6')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'linha-1'] })
  await game.tap('3 por 4')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E18 M2: 16 quadradinhos; 3 linhas sobram; 4×4 já está na lista; o menor é 4×4', async () => {
  const game = await mount(momento(18, 2))
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Com 3 linhas sobram quadradinhos: não fecha retângulo.')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Esse já está na lista.')
  await game.tap('4 por 4')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
