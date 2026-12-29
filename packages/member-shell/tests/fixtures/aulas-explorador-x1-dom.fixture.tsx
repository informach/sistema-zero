import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { X1_AULAS } from '@sistemazero/core/activity-games/explorador/x1-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = X1_AULAS[aula]?.[m - 1]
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
  /** Toca no botão com este nome (exato, se houver; senão o que começa com ele). */
  const tap = async (label: string, nth = 0) => {
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('button')]
    const exatos = buttons.filter((element) => element.getAttribute('aria-label') === label)
    const found = (
      exatos.length
        ? exatos
        : buttons.filter((element) => (element.getAttribute('aria-label') ?? '').startsWith(label))
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** O palco recebe a conferência: as marcas do servidor voltam para a tela. */
  const check = async () => {
    const result = evaluateFaiscaGame(item.config, item.solution, state)
    marks = new Set(result.marks ?? [])
    await act(async () => render())
    return result
  }
  const has = (label: string) =>
    [...container.querySelectorAll('[aria-label]')].some((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    has,
    said,
    check,
    close,
    state: () => state,
    decided: () => decided,
  }
}

test('E01 M1: o 2 nas centenas volta (a casa treme); 5, 3 e 2 formam 532', async () => {
  const game = await mount(momento(1, 1))
  // Explorador: as cartas são algarismos, sem bolinhas.
  expect(game.container.querySelector('[aria-label="Cartão 5"]')?.textContent).toBe('5')
  await game.tap('Casa das centenas')
  expect(game.said.at(-1)).toBe('Centenas. Cada placa vale cem. Escolha um cartão.')
  await game.tap('Cartão 2')
  expect(game.said.at(-1)).toBe('Agora toque numa casa.')
  await game.tap('Casa das centenas')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Na casa das centenas vai quantas há: conte as placas.',
    marks: ['casa-0', 'volta-0'],
  })
  expect(game.container.querySelector('[aria-label^="Casa das centenas"]')?.classList).toContain(
    'fg-wrong',
  )
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  expect(game.state().play).toMatchObject({ casas: [1, null, null] })
  expect(game.said.at(-1)).toBe('Isso. E o próximo cartão?')
  await game.tap('Cartão 3')
  await game.tap('Casa das dezenas')
  expect(game.container.textContent).toContain('5 3 _')
  await game.tap('Cartão 2')
  await game.tap('Casa das unidades')
  expect(game.decided()).toBe(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E01 M2: zero na frente volta; 504 explica a dezena e o 5 fica; 540 passa', async () => {
  const game = await mount(momento(1, 2))
  await game.tap('Cartão 0')
  await game.tap('Casa das centenas')
  expect(await game.check()).toMatchObject({ marks: ['casa-0', 'volta-0'] })
  await game.tap('Cartão 5')
  await game.tap('Casa das centenas')
  await game.tap('Cartão 0')
  await game.tap('Casa das dezenas')
  expect(game.said.at(-1)).toBe('E os outros cartões?')
  await game.tap('Cartão 4')
  await game.tap('Casa das unidades')
  expect(await game.check()).toMatchObject({
    feedback: '504 não é o maior. A dezena vale mais que a unidade: qual cartão rende mais nela?',
    marks: ['treme', 'volta-1', 'volta-2'],
  })
  // Os cartões tremem nas casas antes de voltar.
  expect(game.container.querySelector('[aria-label="Cartão 4"]')?.classList).toContain('fg-wrong')
  await game.tap('Cartão 4')
  await game.tap('Casa das dezenas')
  expect(game.state().play).toMatchObject({ casas: [2, 0, null] })
  await game.tap('Cartão 0')
  await game.tap('Casa das unidades')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E02 M1: +3, +3 e o toque no sapo chegam ao 14; 17 numera os saltos; 14 passa', async () => {
  const game = await mount(momento(2, 1))
  await game.tap('Pular mais 3')
  expect(game.said.at(-1)).toBe('Mais 3: chegou no 8. É o 2º número.')
  await game.tap('Pular mais 3')
  await game.tap('Sapo no 11')
  expect(game.state().play).toMatchObject({ chegadas: [8, 11, 14] })
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['etapa-2'] })
  expect(game.has('Pular mais')).toBe(false)
  await game.tap('17')
  expect(await game.check()).toMatchObject({
    feedback: '17 é um pulo a mais. Conte os arcos do 1º ao 4º número.',
    marks: ['etapa-2', 'saltos', 'carta-17'],
  })
  // As etiquetas “+3” viram 1º, 2º, 3º.
  expect(game.container.textContent).not.toContain('+3')
  await game.tap('14')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E02 M2: o 4 é de outro bloco; o bloco de 3 abre as figuras; quadrado passa', async () => {
  const game = await mount(momento(2, 2))
  expect(game.has('estrela')).toBe(false)
  await game.tap('Posição 4')
  expect(await game.check()).toMatchObject({
    feedback: 'A estrela voltou: aqui o bloco recomeça. Toque nos primeiros.',
    marks: ['fila-3'],
  })
  await game.tap('Posição 1')
  expect(game.state().play).toMatchObject({ marcados: [0] })
  expect(game.said.at(-1)).toBe('Isso. E o que mais faz parte do bloco?')
  await game.tap('Posição 2')
  await game.tap('Posição 3')
  expect(await game.check()).toMatchObject({
    feedback: 'Isso, esse é o bloco. Qual figura fica no lugar 30?',
    marks: ['etapa-2'],
  })
  await game.tap('círculo')
  expect(await game.check()).toMatchObject({
    feedback: 'O círculo fica no meio do bloco: 2, 5, 8... O 30 não está nessa conta.',
  })
  await game.tap('quadrado')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E03 M1: as vistas; 7 conta a camada de cima; 10, e depois 14 separa as camadas; 20 passa', async () => {
  const game = await mount(momento(3, 1))
  await game.tap('de cima')
  expect(game.said.at(-1)).toBe('De cima: 5 por 2.')
  await game.tap('o bloco')
  await game.tap('7')
  expect(await game.check()).toMatchObject({ marks: ['vista-cima', 'contar', 'carta-7'] })
  // A vista de cima volta e a camada é contada de 1 a 10.
  expect(game.container.querySelector('[aria-label="de cima"]')?.getAttribute('aria-pressed')).toBe(
    'true',
  )
  expect(game.container.textContent).toContain('12345678910')
  await game.tap('10')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  expect(game.container.textContent).toContain('o bloco todo?')
  await game.tap('14')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'vista-camadas', 'carta-14'] })
  await game.tap('20')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E03 M2: de frente, contar a coluna do meio; 6 marca a mais alta; 15 passa', async () => {
  const game = await mount(momento(3, 2))
  await game.tap('de frente')
  await game.tap('Coluna 2')
  expect(game.said.at(-1)).toBe('Essa coluna tem 5 cubinhos.')
  await game.tap('6')
  expect(await game.check()).toMatchObject({ marks: ['vista-frente', 'coluna-2', 'carta-6'] })
  expect(game.container.querySelector('[aria-label^="Coluna 3"]')?.classList).toContain('fg-wrong')
  await game.tap('15')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E04 M1: o 5 vai para o trilho; a 4 passa do 8; a 3 completa', async () => {
  const game = await mount(momento(4, 1))
  expect(game.has('Barra 3')).toBe(false)
  await game.tap('Barra 5')
  expect(game.state().play).toMatchObject({ encaixou: true, escolha: null })
  expect(game.said.at(-1)).toBe('O 5 encaixou no começo. Que barra completa até o 8?')
  await game.tap('Barra 4')
  expect(await game.check()).toMatchObject({
    feedback: 'Passou do fim do trilho.',
    marks: ['etapa-2', 'passou', 'peca-4'],
  })
  expect(game.has('Barra 4, no trilho')).toBe(true)
  await game.tap('Barra 3')
  expect(game.decided()).toBe(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E04 M2: as respostas só aparecem depois de tirar o 4; escolher 4 passa', async () => {
  const game = await mount(momento(4, 2))
  const respostas = () =>
    [...game.container.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'))
  for (const n of ['3', '4', '5']) expect(respostas()).not.toContain(n)
  expect(await game.check()).toMatchObject({ feedback: 'Tire as 4 unidades.', marks: ['etapa-1'] })
  await game.tap('4 unidades. Toque ou arraste para fora.')
  expect(respostas()).toEqual(expect.arrayContaining(['3', '4', '5']))
  expect(game.state().play).toMatchObject({ encaixou: true, escolha: null })
  expect(game.said.at(-1)).toBe('Tirou o 4. Quanto vale cada peça igual?')
  await game.tap('3')
  expect(await game.check()).toMatchObject({
    feedback: 'Duas peças de 3 deixam espaço vazio.',
    marks: ['etapa-2', 'buraco', 'carta-3'],
  })
  await game.tap('4')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
