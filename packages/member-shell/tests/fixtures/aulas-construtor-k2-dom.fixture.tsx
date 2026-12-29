import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K2_AULAS } from '@sistemazero/core/activity-games/explorador/k2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = K2_AULAS[aula]?.[m - 1]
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
  /** Toca no botão com este nome (exato, se houver; senão o que começa com ele). */
  const tap = async (label: string, nth = 0) => {
    const exatos = buttons().filter((element) => element.getAttribute('aria-label') === label)
    const found = (
      exatos.length
        ? exatos
        : buttons().filter((element) =>
            (element.getAttribute('aria-label') ?? '').startsWith(label),
          )
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled) throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Digita o número no teclado de toque (“1”…“9”, “0”) e aperta “Pronto”. */
  const digita = async (n: number) => {
    for (const c of String(n)) await tap(c)
    await tap('Pronto')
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
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const teclado = () => container.querySelector('[aria-label="Teclado de números"]')
  /** Espera o tempo real (os timers da tela). */
  const espera = async (ms: number) => {
    await act(async () => {
      await new Promise((ok) => setTimeout(ok, ms))
    })
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  return {
    container,
    tap,
    digita,
    has,
    el,
    teclado,
    said,
    check,
    close,
    espera,
    state: () => state,
    decided: () => decided,
  }
}

test('C06 M1: 24 numa camada mostra a vista de cima; 12; de frente; 16 separa as camadas; 24 passa', async () => {
  const game = await mount(momento(6, 1))
  expect(game.teclado()).not.toBeNull()
  // O registro não diz as camadas nem a camada antes da hora.
  expect(game.container.textContent).toContain('__ camadas de __')
  await game.tap('de cima')
  expect(game.said.at(-1)).toBe('De cima: uma camada. Conte os quadradinhos dela.')
  await game.digita(24)
  expect(game.decided()).toBe(1)
  const errado = await game.check()
  expect(errado).toMatchObject({
    feedback: 'Isso é o bloco todo. Uma camada é o que se vê de cima.',
  })
  expect(errado.marks).toEqual(expect.arrayContaining(['lacuna-0', 'vista-cima', 'realce']))
  expect(game.el('de cima')?.getAttribute('aria-pressed')).toBe('true')
  await game.digita(12)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso! Uma camada tem 12. Quantas camadas há? Veja de frente.',
    marks: ['etapa-2'],
  })
  expect(game.teclado()).toBeNull()
  await game.tap('de frente')
  expect(game.said.at(-1)).toBe('São 2 camadas iguais. Complete: 2 camadas de 12 é quanto?')
  expect(game.container.textContent).toContain('2 camadas de 12')
  expect(game.teclado()).not.toBeNull()
  await game.digita(16)
  const faces = await game.check()
  expect(faces).toMatchObject({
    feedback: 'Você contou só as faces que aparecem. Tem cubinho escondido.',
  })
  expect(faces.marks).toEqual(expect.arrayContaining(['lacuna-1', 'vista-camadas']))
  await game.digita(24)
  expect(game.state().play).toMatchObject({ registro: [12, 24] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C06 M2: a borda recusa; girar; 4 peças e completar; 24 pisca; 12 passa', async () => {
  const game = await mount(momento(6, 2))
  await game.tap('Casa 1, 6')
  expect(game.said.at(-1)).toBe('Não cabe aqui: passou da borda. Tente girar.')
  await game.tap('Girar a peça')
  await game.tap('Casa 1, 6')
  await game.tap('Girar a peça')
  await game.tap('Casa 1, 1')
  await game.tap('Casa 1, 2')
  expect(game.said.at(-1)).toBe('Ficaria em cima de outra peça.')
  await game.tap('Casa 1, 3')
  await game.tap('Casa 2, 1')
  expect(game.state().play).toMatchObject({ pecas: { length: 4 } })
  expect(game.said.at(-1)).toBe('Muito bem. Continue, ou toque em completar.')
  expect(game.decided()).toBe(0)
  await game.tap('Completar o resto')
  expect(game.said.at(-1)).toBe('Tudo coberto, sem buraco! Quantos dominós você usou?')
  expect(game.state().play).toMatchObject({ pecas: { length: 12 } })
  await game.digita(24)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: '24 são os quadradinhos. Cada dominó cobre 2.' })
  expect(errado.marks).toContain('pisca')
  await game.digita(12)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C07 M1: 12 passos; 12 voltas volta; 3 e 0; a seta da direita volta; para cima passa', async () => {
  const game = await mount(momento(7, 1))
  for (let k = 0; k < 4; k++) await game.tap('Mais 1 quarto')
  expect(game.said.at(-1)).toBe('Quatro quartos: voltou ao começo. Agora pode usar +1 volta.')
  await game.tap('Mais 1 volta')
  await game.tap('Roda. Toque para girar um quarto de volta')
  await game.tap('Mais 1 quarto')
  await game.tap('Mais 1 quarto')
  await game.tap('Mais 1 quarto')
  expect(game.state().play).toMatchObject({ passos: 12 })
  expect(game.said.at(-1)).toBe('12 passos! Complete o registro: quantas voltas inteiras?')
  await game.tap('Mais 1 quarto')
  expect(game.said.at(-1)).toBe('Primeiro complete o número com o teclado.')
  await game.digita(12)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: '12 são os passos. Cada 4 passos fazem uma volta.' })
  expect(errado.marks).toContain('lacuna-0')
  await game.digita(3)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso, 3 voltas. E quantos quartos sobram depois delas?',
  })
  await game.digita(0)
  expect(await game.check()).toMatchObject({
    feedback: 'Sobram 0 quartos. Para onde a seta aponta?',
  })
  await game.tap('Para a direita')
  expect(await game.check()).toMatchObject({
    feedback: 'Para a direita seria 1 quarto a mais. Sobraram 0.',
  })
  expect(game.el('Para a direita')?.classList).toContain('fg-wrong')
  await game.tap('Para cima')
  expect(game.state().play).toMatchObject({ registro: [3, 0], direcao: 0 })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C07 M2: +1 volta que passaria é recusado; 14 passos; 3 volta; 2 passa', async () => {
  const game = await mount(momento(7, 2))
  for (let k = 0; k < 3; k++) await game.tap('Mais 1 volta')
  await game.tap('Mais 1 volta')
  expect(game.said.at(-1)).toBe('Passaria de 14 passos. Use +1 quarto.')
  await game.tap('Mais 1 quarto')
  await game.tap('Mais 1 quarto')
  expect(game.state().play).toMatchObject({ passos: 14 })
  await game.digita(3)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: '3 são as voltas inteiras. A pergunta é o que sobra.' })
  await game.digita(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C08 M1: primeiro a área toda; 12 acende as linhas; 35; tocar no pedaço tira; 35 de novo treme o buraco; 29 passa', async () => {
  const game = await mount(momento(8, 1))
  // A área toda só aparece na conta de tirar depois de registrada.
  expect(game.container.textContent).toContain('__ − 6 =')
  expect(game.container.textContent).not.toContain('35')
  await game.tap('O pedaço de 3 por 2')
  expect(game.said.at(-1)).toBe('Primeiro a área toda: complete 5 × 7 no registro.')
  expect(game.state().play).toMatchObject({ tirou: false })
  await game.digita(12)
  const linhas = await game.check()
  expect(linhas).toMatchObject({
    feedback: '5 mais 7 não conta os quadradinhos. São 5 linhas de 7.',
  })
  expect(linhas.marks).toContain('linhas')
  await game.digita(35)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso, 35! Agora tire o pedaço: arraste para fora ou toque nele.',
  })
  // Tocar no pedaço: a alternativa ao arrastar.
  await game.tap('O pedaço de 3 por 2')
  expect(game.state().play).toMatchObject({ tirou: true })
  expect(game.said.at(-1)).toBe('O pedaço saiu: ficou o buraco. Quantos quadradinhos sobram?')
  await game.tap('Fora do retângulo')
  expect(game.said.at(-1)).toBe('O pedaço já está fora.')
  await game.digita(35)
  const antes = await game.check()
  expect(antes).toMatchObject({ feedback: '35 era antes de tirar.' })
  expect(antes.marks).toEqual(expect.arrayContaining(['lacuna-1', 'buraco']))
  await game.digita(29)
  expect(game.state().play).toMatchObject({ registro: [35, 29] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C08 M2: tocar em “fora” tira; 26 acende o contorno; 36 passa', async () => {
  const game = await mount(momento(8, 2))
  expect(game.teclado()).toBeNull()
  await game.tap('Fora do retângulo')
  expect(game.said.at(-1)).toBe('O pedaço saiu. Quantos quadradinhos sobram?')
  expect(game.teclado()).not.toBeNull()
  await game.digita(26)
  const contorno = await game.check()
  expect(contorno).toMatchObject({ feedback: '26 é o contorno. A área conta os quadradinhos.' })
  expect(contorno.marks).toContain('contorno')
  await game.digita(36)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C09 M1: o símbolo enche a linha; o proibido é recusado; 9 volta; 10; 10 de novo pisca o X; 9 passa', async () => {
  const game = await mount(momento(9, 1))
  await game.tap('Símbolo estrela: testar cada moldura')
  expect(game.said.at(-1)).toBe('Estrela com cada moldura. Agora outro símbolo.')
  await game.tap('Par proibido: lua no triângulo')
  expect(game.said.at(-1)).toBe('Esse par é proibido. Ele não entra.')
  await game.tap('lua no círculo')
  expect(game.said.at(-1)).toBe('Lua no círculo.')
  await game.tap('lua no círculo')
  expect(game.said.at(-1)).toBe('Esse par já está na tabela.')
  expect(game.teclado()).toBeNull()
  await game.tap('Símbolo lua: testar cada moldura')
  expect(game.said.at(-1)).toBe(
    'Tabela pronta. Registro: quantos pares há ao todo, contando o proibido?',
  )
  expect(game.state().play).toMatchObject({ casas: { length: 9 } })
  expect(game.container.textContent).toContain('2 × 5 =')
  // O total só aparece na conta de tirar o proibido depois de registrado.
  expect(game.container.textContent).toContain('__ − 1 =')
  expect(game.container.textContent).not.toContain('10 − 1 =')
  await game.digita(9)
  const errado = await game.check()
  expect(errado).toMatchObject({
    feedback: '9 deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
  })
  expect(errado.marks).toContain('contas-todas')
  await game.digita(10)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso, 10 pares ao todo. Agora tire o proibido: 10 − 1.',
  })
  await game.digita(10)
  const proibido = await game.check()
  expect(proibido).toMatchObject({ feedback: '10 conta o proibido também. Tire ele.' })
  expect(proibido.marks).toContain('proibido')
  await game.digita(9)
  expect(game.state().play).toMatchObject({ registro: [10, 9] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C09 M2: quatro símbolos enchem a tabela; 8 mostra as contas; 15 passa', async () => {
  const game = await mount(momento(9, 2))
  for (const s of ['estrela', 'lua', 'coração', 'gota'])
    await game.tap(`Símbolo ${s}: testar cada moldura`)
  expect(game.said.at(-1)).toBe('Tabela pronta. Quantos pares podem ser feitos?')
  expect(game.state().play).toMatchObject({ casas: { length: 15 } })
  await game.digita(8)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: '4 mais 4 conta as peças, não os pares.' })
  expect(errado.marks).toContain('contas')
  await game.digita(15)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C10 M1: um caminho tocando vizinhos; depois as somas; 5 pisca as entradas; 4, 6 e 10 passa', async () => {
  const game = await mount(momento(10, 1))
  await game.tap('Ponto (1, 1)')
  expect(game.said.at(-1)).toBe('Um passo de cada vez: toque num ponto vizinho.')
  await game.tap('Ponto (1, 0)')
  await game.tap('Partida (0, 0)')
  expect(game.state().play).toMatchObject({ caminho: '' })
  for (const p of ['Ponto (1, 0)', 'Ponto (2, 0)', 'Ponto (3, 0)', 'Ponto (3, 1)'])
    await game.tap(p)
  await game.tap('Ponto (2, 1)')
  expect(game.said.at(-1)).toBe('Esse passo volta. Só vale para a direita ou para cima.')
  // Tocar no ponto de antes desfaz o último passo.
  await game.tap('Ponto (3, 0)')
  expect(game.state().play).toMatchObject({ caminho: 'RRR' })
  await game.tap('Ponto (3, 1)')
  await game.tap('Estrela (3, 2)')
  expect(game.state().play).toMatchObject({ caminho: 'RRRUU' })
  expect(game.said.at(-1)).toBe(
    'Chegou! 5 passos: 3 para a direita e 2 para cima. Mas há outros caminhos.',
  )
  expect(game.decided()).toBe(0)
  await game.espera(2800)
  expect(game.said.at(-1)).toBe(
    'Quantos caminhos ao todo? Some as entradas. Toque num ponto vazio.',
  )
  await game.tap('Estrela (3, 2)')
  expect(game.said.at(-1)).toBe(
    'Falta número numa entrada: a de baixo ou a da esquerda. Comece por ela.',
  )
  await game.tap('Ponto (2, 1)')
  expect(game.said.at(-1)).toBe('Esse já tem número.')
  await game.tap('Ponto (3, 1)')
  expect(game.teclado()).not.toBeNull()
  await game.digita(5)
  const errado = await game.check()
  expect(errado).toMatchObject({ feedback: 'Some as duas entradas: a de baixo e a da esquerda.' })
  expect(errado.marks).toEqual(expect.arrayContaining(['lacuna-0', 'entradas']))
  expect(game.teclado()).not.toBeNull()
  await game.digita(4)
  expect(await game.check()).toMatchObject({ feedback: 'Isso! Toque noutro ponto vazio.' })
  await game.tap('Ponto (2, 2)')
  await game.digita(6)
  expect(await game.check()).toMatchObject({ feedback: 'Isso! Agora a estrela.' })
  await game.tap('Estrela (3, 2)')
  await game.digita(10)
  expect(game.state().play).toMatchObject({ registro: [4, 6, 10] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
}, 15_000)

test('C10 M2: a linha 1 soma com toques; a linha de cima pelo teclado; 6 na estrela volta; 15 passa', async () => {
  const game = await mount(momento(10, 2))
  await game.tap('Ponto (2, 1)')
  expect(game.said.at(-1)).toBe(
    'Falta número numa entrada: a de baixo ou a da esquerda. Comece por ela.',
  )
  await game.tap('Ponto (1, 1)')
  expect(game.said.at(-1)).toBe('1 + 1 = 2.')
  await game.tap('Ponto (2, 1)')
  expect(game.said.at(-1)).toBe('1 + 2 = 3.')
  await game.tap('Ponto (3, 1)')
  await game.tap('Ponto (4, 1)')
  expect(game.said.at(-1)).toBe('1 + 4 = 5. Linha 1 pronta! Agora a linha de cima, pelo teclado.')
  expect(game.state().play).toMatchObject({ tocados: [0, 1, 2, 3] })
  expect(game.decided()).toBe(0)
  for (const [p, v] of [
    ['Ponto (1, 2)', 3],
    ['Ponto (2, 2)', 6],
    ['Ponto (3, 2)', 10],
  ] as const) {
    await game.tap(p)
    await game.digita(v)
    await game.check()
  }
  await game.tap('Estrela (4, 2)')
  await game.digita(6)
  expect(await game.check()).toMatchObject({
    feedback: '6 é só para 2 e 2. Continue somando até a estrela.',
  })
  await game.digita(15)
  expect(game.state().play).toMatchObject({ registro: [3, 6, 10, 15] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
