import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { X2_AULAS } from '@sistemazero/core/activity-games/explorador/x2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = X2_AULAS[aula]?.[m - 1]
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
  return {
    container,
    tap,
    buttons,
    said,
    check,
    close,
    state: () => state,
    decided: () => decided,
  }
}

test('E05 M1: prever antes de medir; 8 acende os centímetros; 3 e a fita no zero', async () => {
  const game = await mount(momento(5, 1))
  // As cartas mostram algarismos (o Explorador lê números).
  expect(game.buttons('3')[0]?.textContent).toBe('3')
  await game.tap('Fita do 5 ao 8')
  expect(game.said.at(-1)).toBe('Primeiro diga: quanto mede a fita?')
  expect(game.state().play).toMatchObject({ fita: 5 })
  await game.tap('8')
  expect(await game.check()).toMatchObject({ marks: ['carta-8', 'vaos'] })
  // Os centímetros da fita acendem contando 1, 2, 3.
  expect(game.container.textContent).toContain('123')
  await game.tap('3')
  expect(await game.check()).toMatchObject({
    marks: ['etapa-2'],
    feedback: 'Acertou! Toque na fita rosa para levar até o zero.',
  })
  expect(game.container.textContent).toContain('Toque na fita rosa')
  await game.tap('Fita do 5 ao 8. Toque ou arraste até o zero.')
  expect(game.state().play).toMatchObject({ fita: 0, resposta: 3 })
  expect(game.decided()).toBe(3)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E05 M2: trocar cada metro por 100 cm; 431 treme os metros; 35 passa', async () => {
  const game = await mount(momento(5, 2))
  await game.tap('Um metro')
  expect(game.said.at(-1)).toBe('100 centímetros.')
  await game.tap('100 centímetros')
  expect(game.said.at(-1)).toBe('Esse já virou 100 cm.')
  for (let k = 0; k < 3; k++) await game.tap('Um metro')
  expect(game.said.at(-1)).toBe('A de cima tem 400 cm. Quantos centímetros a de baixo tem a mais?')
  expect(game.container.textContent).toContain('400 cm')
  expect(game.decided()).toBe(0)
  await game.tap('431')
  expect(await game.check()).toMatchObject({ marks: ['carta-431', 'metros'] })
  await game.tap('31')
  expect(await game.check()).toMatchObject({ marks: ['carta-31', 'marcos'] })
  expect(game.container.textContent).toContain('435')
  await game.tap('35')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E06 M1: o passo que afasta é recusado; desfazer; 6 passos', async () => {
  const game = await mount(momento(6, 1))
  await game.tap('Desfazer')
  expect(game.said.at(-1)).toBe('Ela ainda está na partida.')
  await game.tap('Um passo para cima')
  await game.tap('Um passo para cima')
  await game.tap('Um passo para cima')
  expect(game.said.at(-1)).toBe('Esse passo afasta da estrela.')
  expect(game.state().play).toMatchObject({ passos: ['cima', 'cima'] })
  await game.tap('Desfazer')
  expect(game.said.at(-1)).toBe('Voltou um passo.')
  for (let k = 0; k < 4; k++) await game.tap('Um passo para a direita')
  await game.tap('Um passo para cima')
  expect(game.said.at(-1)).toBe('Chegou! Quantos passos ela deu?')
  await game.tap('4')
  expect(await game.check()).toMatchObject({
    feedback: '4 é só para a direita. Conte os para cima também.',
    marks: ['carta-4', 'cima'],
  })
  await game.tap('6')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E06 M2: a direita da tela mostra a mão dele; de frente é a esquerda; de costas, a direita', async () => {
  const game = await mount(momento(6, 2))
  expect(game.container.querySelector('[alt="Dedé, de frente para nós"]')).not.toBeNull()
  await game.tap('Seta para a direita da tela')
  expect(await game.check()).toMatchObject({ marks: ['seta-dir', 'mao'] })
  expect(game.container.textContent).toContain('direita dele')
  await game.tap('Seta para a esquerda da tela')
  expect(await game.check()).toMatchObject({ result: 'not_yet', marks: ['etapa-2'] })
  expect(game.container.querySelector('[alt="Dedé, de costas para nós"]')).not.toBeNull()
  await game.tap('Seta para a esquerda da tela')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2', 'seta-esq', 'mao'] })
  await game.tap('Seta para a direita da tela')
  expect(game.state().play).toMatchObject({ setas: ['esq', 'dir'] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E07 M1: a linha toda, o par repetido, a tabela cheia e 15', async () => {
  const game = await mount(momento(7, 1))
  await game.tap('estrela no círculo')
  expect(game.said.at(-1)).toBe('Estrela no círculo.')
  await game.tap('estrela no círculo')
  expect(game.said.at(-1)).toBe('Esse par já está na tabela.')
  await game.tap('Símbolo estrela')
  expect(game.said.at(-1)).toBe('Estrela com cada moldura. Agora outro símbolo.')
  await game.tap('Símbolo estrela')
  expect(game.said.at(-1)).toBe('Essa linha já está completa.')
  for (const s of ['lua', 'coração', 'gota', 'raio']) await game.tap(`Símbolo ${s}`)
  expect(game.said.at(-1)).toBe('A tabela está cheia. Quantos pares diferentes?')
  await game.tap('8')
  expect(await game.check()).toMatchObject({ marks: ['carta-8', 'contas'] })
  await game.tap('15')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E07 M2: o par proibido é recusado; 16 pisca o cadeado; 15 passa', async () => {
  const game = await mount(momento(7, 2))
  await game.tap('Par proibido')
  expect(game.said.at(-1)).toBe('Esse par é proibido.')
  for (const s of ['estrela', 'lua', 'coração', 'gota']) await game.tap(`Símbolo ${s}`)
  expect(game.said.at(-1)).toBe('Pronto, só o proibido ficou fora. Quantos pares podem ser feitos?')
  expect(game.state().play).toMatchObject({ resposta: null })
  await game.tap('16')
  expect(await game.check()).toMatchObject({ marks: ['carta-16', 'proibido'] })
  await game.tap('15')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E08 M1: tocar em cada barra junta no total (escondido); 8 faltou uma; 11', async () => {
  const game = await mount(momento(8, 1))
  await game.tap('Barra da maçã')
  expect(game.said.at(-1)).toBe('Maçã: 5. Agora outra barra.')
  await game.tap('Barra da maçã')
  expect(game.said.at(-1)).toBe('Essa barra já foi somada.')
  await game.tap('Barra da banana')
  await game.tap('Barra da uva')
  expect(game.said.at(-1)).toBe('Juntou as três barras. Qual é o total?')
  // O total fica escondido até a resposta: a conta termina em “?”.
  expect(game.container.textContent).toContain('total5 + 3 + 3 =?')
  await game.tap('8')
  expect(await game.check()).toMatchObject({ marks: ['carta-8', 'total'] })
  await game.tap('11')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E08 M2: prever a barra, +1 duas vezes na banana e o total 13', async () => {
  const game = await mount(momento(8, 2))
  await game.tap('Barra da maçã')
  expect(await game.check()).toMatchObject({
    feedback: 'As maçãs não mudaram: chegaram bananas.',
    marks: ['barra-0'],
  })
  await game.tap('Barra da banana')
  expect(await game.check()).toMatchObject({ marks: ['etapa-2'] })
  await game.tap('Mais uma maçã')
  expect(game.said.at(-1)).toBe('Chegaram bananas. A linha da maçã não muda.')
  await game.tap('Mais uma banana')
  expect(game.said.at(-1)).toBe(
    'A barra da banana cresceu. As outras não mexeram. Falta uma banana.',
  )
  await game.tap('Mais uma banana')
  expect(game.said.at(-1)).toBe(
    'A banana foi para 5. As outras barras não mexeram. E o total agora?',
  )
  await game.tap('15')
  expect(await game.check()).toMatchObject({ feedback: 'Chegaram 2, não 4.' })
  await game.tap('13')
  expect(game.decided()).toBe(4)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E09 M1: tirar inclina; o lado que subiu não perde; um grande e três pequenas', async () => {
  const game = await mount(momento(9, 1))
  await game.tap('Peça amarela, prato da direita')
  expect(game.said.at(-1)).toBe('A balança inclinou. Tire uma roxa do prato que desceu.')
  expect(game.container.textContent).toContain('inclinada')
  await game.tap('Peça amarela, prato da direita')
  expect(game.said.at(-1)).toBe('Esse lado já subiu. Tire do outro lado.')
  await game.tap('Peça roxa, prato da esquerda')
  await game.tap('Peça amarela, prato da direita')
  await game.tap('Peça amarela, prato da direita')
  expect(game.said.at(-1)).toBe(
    'Reta de novo! Conte as amarelas que ficaram no prato. Quanto vale uma peça roxa?',
  )
  expect(game.state().play).toMatchObject({ fora: [2, 0, 3, 4] })
  await game.tap('6')
  expect(await game.check()).toMatchObject({ marks: ['carta-6', 'direita'] })
  await game.tap('3')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('E09 M2: a caixa fica; tirar o mesmo dos dois lados; cada caixa vale 4', async () => {
  const game = await mount(momento(9, 2))
  await game.tap('Caixa, prato da esquerda')
  expect(game.said.at(-1)).toBe('A caixa fica: queremos saber quanto ela vale.')
  for (let k = 0; k < 4; k++) {
    await game.tap('Peça amarela, prato da esquerda')
    await game.tap('Peça amarela, prato da direita')
  }
  expect(game.said.at(-1)).toBe(
    'Divida as amarelas que ficaram em dois grupos iguais. Quanto vale cada caixa?',
  )
  await game.tap('8')
  expect(await game.check()).toMatchObject({
    feedback: '8 é para as duas caixas juntas.',
    marks: ['carta-8', 'direita'],
  })
  await game.tap('4')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
