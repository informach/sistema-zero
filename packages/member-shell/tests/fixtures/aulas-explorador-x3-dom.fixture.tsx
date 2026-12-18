import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { X3_AULAS } from '@sistemazero/core/activity-games/explorador/x3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = X3_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: AulaFaiscaMomento) {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let disabled = false
  let decided = 0
  const said: string[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
      <FaiscaGameFields
        id="aula"
        config={item.config}
        state={state}
        disabled={disabled}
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
  const buttons = (label: string) =>
    [...container.querySelectorAll<HTMLButtonElement>('button')].filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )
  const tap = async (label: string, nth = 0) => {
    const found = buttons(label)[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela (e passar trava). */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    disabled = result.result === 'passed'
    await act(async () => render())
    return result
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const el = (selector: string) => container.querySelector(selector)
  return {
    container,
    tap,
    buttons,
    el,
    said,
    check,
    close,
    state: () => state,
    decided: () => decided,
  }
}

const ponto = (direita: number, acima: number) => `Ponto ${direita} à direita e ${acima} acima`

test('E10 M1: passo recusado, desfazer, 4 passos e outro caminho (o repetido treme)', async () => {
  const game = await mount(momento(10, 1))
  await game.tap(ponto(2, 0))
  expect(game.said.at(-1)).toBe('Um passo de cada vez: toque num ponto vizinho.')
  expect(game.el(`[aria-label^="${ponto(2, 0)}"]`)?.classList).toContain('fg-wrong')
  await game.tap(ponto(1, 0))
  expect(game.said.at(-1)).toBe('Isso. E o próximo passo?')
  await game.tap('Partida')
  expect(game.state().play).toMatchObject({ atual: '' })
  for (const label of [ponto(1, 0), ponto(1, 1), ponto(2, 1), 'Estrela']) await game.tap(label)
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  // Os algarismos grandes do Explorador, nas cartas.
  expect(game.el('[aria-label="4"]')?.textContent).toBe('4')
  await game.tap('5')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-5', 'numeros'] })
  expect(game.container.querySelectorAll('.fg-x3-pulsa')).toHaveLength(4)
  expect(game.el('[aria-label="5"]')?.classList).toContain('fg-wrong')
  await game.tap('4')
  expect(await game.check()).toMatchObject({ marks: ['etapa-3'] })
  for (const label of [ponto(1, 0), ponto(1, 1), ponto(2, 1), 'Estrela']) await game.tap(label)
  expect(await game.check()).toMatchObject({ marks: ['etapa-3', 'repetido', 'feito-0'] })
  expect(game.el('[aria-label="Caminho 1 guardado"]')?.classList).toContain('fg-wrong')
  for (const label of [ponto(1, 0), ponto(2, 0), ponto(2, 1), 'Estrela']) await game.tap(label)
  expect(game.state().play).toMatchObject({ feitos: ['RURU', 'RRUU'] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E10 M2: os seis caminhos vão para a galeria (o desfazer volta um passo)', async () => {
  const game = await mount(momento(10, 2))
  await game.tap(ponto(0, 1))
  await game.tap('Desfazer')
  expect(game.state().play).toMatchObject({ atual: '' })
  const caminhos = [
    [ponto(0, 1), ponto(0, 2), ponto(1, 2), 'Estrela'],
    [ponto(0, 1), ponto(1, 1), ponto(1, 2), 'Estrela'],
    [ponto(0, 1), ponto(1, 1), ponto(2, 1), 'Estrela'],
    [ponto(1, 0), ponto(1, 1), ponto(1, 2), 'Estrela'],
    [ponto(1, 0), ponto(1, 1), ponto(2, 1), 'Estrela'],
    [ponto(1, 0), ponto(2, 0), ponto(2, 1), 'Estrela'],
  ]
  for (const [k, caminho] of caminhos.entries()) {
    for (const label of caminho) await game.tap(label)
    const result = await game.check()
    expect(result.result).toBe(k === 5 ? 'passed' : 'not_yet')
  }
  expect(game.decided()).toBe(6)
  expect(game.container.querySelectorAll('[aria-label$="guardado"]')).toHaveLength(6)
  await game.close()
})

test('E11 M1: passou da borda (a peça treme), girar, cobrir e a área 12', async () => {
  const game = await mount(momento(11, 1))
  await game.tap('Peça azul')
  await game.tap('Quadradinho 1,')
  expect(game.said.at(-1)).toBe('Encaixou! E a próxima peça?')
  await game.tap('Peça laranja')
  await game.tap('Quadradinho 9,')
  expect(await game.check()).toMatchObject({
    feedback: 'Passou da borda. A peça precisa ficar dentro do retângulo.',
    marks: ['fora', 'casa-2-4'],
  })
  expect(game.el('[aria-label^="Peça laranja"]')?.classList).toContain('fg-wrong')
  await game.tap('Peça laranja')
  await game.tap('Peça laranja')
  expect(game.state().play).toMatchObject({ pecas: [{}, { casa: null, girada: true }, {}] })
  await game.tap('Quadradinho 10,')
  await game.tap('Peça amarela')
  await game.tap('Quadradinho 4,')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('14')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-14', 'contorno'] })
  expect(game.container.querySelectorAll('.fg-x3-pisca').length).toBeGreaterThan(0)
  await game.tap('7')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-7', 'linha'] })
  await game.tap('12')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E11 M2: o todo, tirar o pedaço com um toque e o que sobra', async () => {
  const game = await mount(momento(11, 2))
  await game.tap('O pedaço')
  expect(game.said.at(-1)).toBe('Primeiro conte o retângulo todo.')
  await game.tap('13')
  expect(await game.check()).toMatchObject({ marks: ['carta-13', 'linhas'] })
  await game.tap('42')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('O pedaço')
  expect(await game.check()).toMatchObject({ marks: ['etapa-3'] })
  await game.tap('42')
  expect(await game.check()).toMatchObject({ marks: ['etapa-3', 'carta-42', 'buraco'] })
  expect(game.el('[aria-label^="O pedaço"]')?.classList).toContain('fg-wrong')
  await game.tap('36')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  expect(game.decided()).toBe(5)
  await game.close()
})

test('E12 M1: fora das tracejadas treme e volta; as três peças novas completam a 14', async () => {
  const game = await mount(momento(12, 1))
  await game.tap('Casa vazia, coluna 10, linha 1')
  expect(await game.check()).toMatchObject({
    feedback: 'Chegam 3 de cada vez. Olhe as casas tracejadas.',
    marks: ['casa-9-0'],
  })
  expect(game.el('[aria-label="Casa com peça fora do lugar"]')?.classList).toContain('fg-wrong')
  await game.tap('Casa tracejada, coluna 8, linha 1')
  expect(game.state().play).toMatchObject({ postas: [[7, 0]] })
  expect(game.said.at(-1)).toBe('Isso! Chegou uma. E as outras?')
  await game.tap('Peça nova')
  await game.tap('Casa tracejada, coluna 9, linha 1')
  expect(game.said.at(-1)).toBe('Mais uma! Falta quanto?')
  expect(game.el('[aria-label^="Figura 4"]')?.getAttribute('aria-label')).toBe(
    'Figura 4: quantas peças?',
  )
  await game.tap('Casa tracejada, coluna 9, linha 2')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  expect(game.el('[aria-label^="Figura 4"]')?.getAttribute('aria-label')).toBe('Figura 4: 14 peças')
  await game.close()
})

test('E12 M2: 10 mostra os saltos; 9 abre o +3; nove saltos e a figura 10 tem 31', async () => {
  const game = await mount(momento(12, 2))
  await game.tap('Mais 3')
  expect(game.said.at(-1)).toBe('Primeiro responda: quantos saltos?')
  await game.tap('10')
  expect(await game.check()).toMatchObject({ marks: ['carta-10', 'saltos'] })
  await game.tap('9')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('Mais 3')
  expect(game.said.at(-1)).toBe('4 mais 3 é 7. Continue!')
  for (let i = 0; i < 7; i++) await game.tap('Mais 3')
  expect(game.decided()).toBe(2)
  expect(game.el('[aria-label^="Figura 9"]')?.getAttribute('aria-label')).toBe('Figura 9: 28')
  await game.tap('Mais 3')
  expect(game.decided()).toBe(3)
  expect(await game.check()).toMatchObject({ marks: ['etapa-3'] })
  expect(game.el('[aria-label^="Figura 10"]')?.getAttribute('aria-label')).toBe('Figura 10: ?')
  await game.tap('34')
  expect(await game.check()).toMatchObject({ marks: ['etapa-3', 'carta-34'] })
  await game.tap('31')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  expect(game.el('[aria-label^="Figura 10"]')?.getAttribute('aria-label')).toBe('Figura 10: 31')
  await game.close()
})

test('E13 M1: repetir cedo treme a caixa; uma em cada; a sexta garante 2', async () => {
  const game = await mount(momento(13, 1))
  await game.tap('Caixa 1')
  await game.tap('Caixa 1')
  expect(await game.check()).toMatchObject({
    feedback: 'Assim é fácil repetir. Tente espalhar.',
    marks: ['caixa-0', 'espalhar'],
  })
  expect(game.el('[aria-label^="Caixa 1"]')?.classList).toContain('fg-wrong')
  await game.tap('Peça')
  expect(game.said.at(-1)).toBe('Agora toque numa caixa.')
  await game.tap('Caixa 2')
  expect(game.el('[aria-label^="Caixa 1"]')?.getAttribute('aria-label')).toBe('Caixa 1, com 1')
  for (const caixa of ['Caixa 3', 'Caixa 4', 'Caixa 5']) await game.tap(caixa)
  expect(game.said.at(-1)).toBe('Uma em cada caixa. E esta?')
  expect(game.el('[aria-label="Peça"]')?.classList).toContain('fg-x3-brilha')
  await game.tap('Caixa 4')
  expect(await game.check()).toMatchObject({
    result: 'passed',
    feedback: 'Não tem como fugir: alguma caixa fica com 2.',
  })
  await game.close()
})

test('E13 M2: um toque por peça; a 4ª cedo é recusada; a 13ª garante 4 e o contador some', async () => {
  const game = await mount(momento(13, 2))
  for (const caixa of [1, 1, 1, 1]) await game.tap(`Caixa ${caixa}`)
  expect(await game.check()).toMatchObject({ marks: ['caixa-0', 'espalhar'] })
  for (const caixa of [2, 2, 2, 3, 3, 3, 4, 4, 4]) await game.tap(`Caixa ${caixa}`)
  expect(game.said.at(-1)).toBe('Todas com 3. E a próxima peça?')
  expect(game.el('[aria-label="postas: 12"]')).not.toBeNull()
  await game.tap('Caixa 3')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  expect(game.el('[aria-label^="postas"]')).toBeNull()
  expect(game.el('[aria-label^="Qual é o menor total"]')).not.toBeNull()
  await game.tap('16')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-16'] })
  await game.tap('12')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'carta-12'] })
  await game.tap('13')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
