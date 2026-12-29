import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K5_AULAS } from '@sistemazero/core/activity-games/explorador/k5-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = K5_AULAS[aula]?.[m - 1]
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
  /** Toca na tecla de nome exato (“1” não é “100 grupos…”). */
  const tecla = async (nome: string) =>
    press(
      buttons().find((element) => element.getAttribute('aria-label') === nome),
      `tecla ${nome}`,
    )
  /** Digita o número no teclado de toque e confirma. */
  const digita = async (n: number) => {
    for (const c of String(n)) await tecla(c)
    await tecla('Pronto')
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
  const el = (label: string) => container.querySelector<HTMLElement>(`[aria-label^="${label}"]`)
  const teclado = () => container.querySelector('[aria-label="Teclado de números"]')
  return {
    container,
    tap,
    tecla,
    digita,
    said,
    check,
    close,
    el,
    teclado,
    state: () => state,
    decided: () => decided,
  }
}

test('C21 M1: grandes primeiro; 7 × 160 + 5; 16 aponta o contador', async () => {
  const game = await mount(momento(21, 1))
  expect(game.teclado()).toBeNull()
  await game.tap('10 grupos de 7')
  expect(game.said.at(-1)).toBe('Ainda cabem 100 grupos de uma vez. Comece pelos maiores.')
  expect(game.state().play).toMatchObject({ tiradas: [] })
  await game.tap('100 grupos de 7')
  expect(game.said.at(-1)).toBe('100 grupos de 7 usam 700. Restam 425. Agora grupos menores.')
  for (let i = 0; i < 6; i++) await game.tap('10 grupos de 7')
  expect(game.decided()).toBe(1)
  await game.tap('1 grupo de 7')
  expect(game.said.at(-1)).toBe('5 é menos que 7: não cabe nem um grupo.')
  expect(await game.check()).toMatchObject({
    result: 'not_yet',
    feedback: 'Sobram 5. Agora o registro: quantos grupos de 7 ao todo?',
  })
  expect(game.teclado()).not.toBeNull()
  await game.digita(16)
  const errado = await game.check()
  expect(errado.feedback).toBe('Cada toque do meio são 10 grupos. Veja o contador de grupos.')
  expect(errado.marks).toEqual(expect.arrayContaining(['lacuna', 'lacuna-0']))
  expect(game.el('Lacuna dos grupos')?.classList).toContain('fg-wrong')
  await game.digita(160)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 160 grupos. E o que sobra? Digite o resto.',
  })
  await game.digita(5)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C21 M2: 950 ÷ 6 só com o resto; 158 são os grupos; 2 vence', async () => {
  const game = await mount(momento(21, 2))
  await game.tap('100 grupos de 6')
  await game.tap('1 grupo de 6')
  expect(game.said.at(-1)).toBe('Ainda cabem 10 grupos de uma vez. Comece pelos maiores.')
  for (let i = 0; i < 5; i++) await game.tap('10 grupos de 6')
  await game.tap('10 grupos de 6')
  expect(game.said.at(-1)).toBe('Só restam 50: 60 não cabe.')
  for (let i = 0; i < 8; i++) await game.tap('1 grupo de 6')
  expect(game.decided()).toBe(1)
  expect(game.state().play).toMatchObject({
    tiradas: [100, 10, 10, 10, 10, 10, 1, 1, 1, 1, 1, 1, 1, 1],
  })
  await game.digita(158)
  expect(await game.check()).toMatchObject({ feedback: '158 são os grupos. A pergunta é o resto.' })
  expect(game.el('Lacuna do resto')?.classList).toContain('fg-wrong')
  await game.digita(2)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C22 M1: 6 kg em gramas; pesos por toque (o que passa volta); 350', async () => {
  const game = await mount(momento(22, 1))
  // Os pesos só aparecem depois dos gramas.
  expect(game.el('Peso de 100 gramas')).toBeNull()
  // O fim da régua (o limite em gramas) também.
  expect(document.body.textContent).toContain('5900')
  expect(document.body.textContent).not.toContain('6000')
  await game.digita(600)
  expect(await game.check()).toMatchObject({
    feedback: '1 kg são 1000 g. 600 g não chega nem a 1 kg.',
  })
  expect(game.el('Lacuna dos gramas')?.classList).toContain('fg-wrong')
  await game.digita(6000)
  expect(await game.check()).toMatchObject({
    feedback: '6 kg são 6000 g: a linha vermelha. Ponha pesos até chegar nela.',
  })
  // Pôr é um toque no peso (a alternativa ao arrasto); tirar, um toque no peso da caixa.
  for (let i = 0; i < 3; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 100 gramas:')
  expect(game.said.at(-1)).toBe('Passou de 6000 g. O peso voltou.')
  expect(game.state().play).toMatchObject({ pesos: [100, 100, 100] })
  await game.tap('Peso de 100 gramas na caixa')
  expect(game.state().play).toMatchObject({ pesos: [100, 100] })
  await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 50 gramas:')
  expect(game.decided()).toBe(3)
  expect(await game.check()).toMatchObject({
    feedback: 'Chegou em 6000 g! Agora o registro: 6000 − 5650 é quanto?',
  })
  await game.digita(5644)
  expect(await game.check()).toMatchObject({ feedback: '6 está em quilos e 5650 em gramas.' })
  await game.digita(350)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C22 M2: 3 kg; 5 de 100 e 1 de 25; quanto cabia: 525', async () => {
  const game = await mount(momento(22, 2))
  await game.digita(3000)
  for (let i = 0; i < 5; i++) await game.tap('Peso de 100 gramas:')
  await game.tap('Peso de 25 gramas:')
  expect(await game.check()).toMatchObject({
    feedback: 'Chegou em 3000 g! Quantos gramas ainda cabiam?',
  })
  await game.digita(2997)
  expect(await game.check()).toMatchObject({ feedback: '3 está em quilos e 2475 em gramas.' })
  expect(game.el('Lacuna do que falta')?.classList).toContain('fg-wrong')
  await game.digita(525)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C23 M1: até as 10h (15), depois anda até o fim; 90 é o evento todo; 75', async () => {
  const game = await mount(momento(23, 1))
  await game.tap('Pedaço de 15 minutos', 2)
  expect(game.said.at(-1)).toBe('Ande um pedaço de cada vez.')
  await game.tap('+15 min')
  expect(game.said.at(-1)).toBe('Chegou às 10h! Registre: de 9h45 até 10h são quantos minutos?')
  await game.tap('+15 min')
  expect(game.said.at(-1)).toBe('Primeiro complete o registro com o teclado.')
  await game.digita(45)
  expect(await game.check()).toMatchObject({
    feedback: '45 é o minuto do começo. Conte de 9h45 até 10h.',
  })
  expect(game.el('Lacuna até as 10h')?.classList).toContain('fg-wrong')
  await game.digita(15)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 15 minutos até as 10h. Agora ande até o fim do evento.',
  })
  await game.tap('Pedaço de 15 minutos, já passou')
  expect(game.said.at(-1)).toBe('Esse pedaço já passou: 15 minutos.')
  for (let i = 0; i < 5; i++) await game.tap('+15 min')
  expect(game.state().play).toMatchObject({ andou: 6 })
  await game.digita(90)
  const todo = await game.check()
  expect(todo.feedback).toBe('90 é o evento todo.')
  expect(todo.marks).toEqual(expect.arrayContaining(['bloco-0', 'bloco-5']))
  await game.digita(75)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C23 M2: pelos pedaços (toque), sem o registro do meio; 10 é antes das 15h; 90', async () => {
  const game = await mount(momento(23, 2))
  await game.tap('Pedaço de 10 minutos', 0)
  expect(game.said.at(-1)).toBe('Chegou às 15h! Agora ande até o fim do filme.')
  for (let i = 1; i < 10; i++) await game.tap('Pedaço de 10 minutos', i)
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: '100 minutos: o filme acabou. Quanto passa das 15h? Use o teclado.',
  })
  await game.digita(10)
  const antes = await game.check()
  expect(antes.feedback).toBe('10 é antes das 15h.')
  expect(antes.marks).toEqual(expect.arrayContaining(['bloco-0']))
  expect(game.el('Lacuna depois das 15h')?.classList).toContain('fg-wrong')
  await game.digita(90)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C24 M1: 1 × 12 já na lista; repetido e girado recusados; meça e escolha 3 × 4', async () => {
  const game = await mount(momento(24, 1))
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Esse já está na lista.')
  await game.tap('Uma linha a menos')
  expect(game.said.at(-1)).toBe('Precisa de pelo menos 1 linha.')
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('2 linhas de 6.')
  await game.tap('Guardar')
  expect(await game.check()).toMatchObject({
    feedback: 'Guardou 2 × 6. Tem outro retângulo? Mude as linhas.',
  })
  for (let i = 0; i < 3; i++) await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Com 5 linhas sobram quadradinhos: não fecha retângulo.')
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Com 5 linhas sobram quadradinhos: não fecha retângulo.')
  await game.tap('Uma linha a mais')
  await game.tap('Guardar')
  expect(game.said.at(-1)).toBe('Esse já está na lista, só girou.')
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Com mais linhas, só gira os que já viu.')
  for (let i = 0; i < 3; i++) await game.tap('Uma linha a menos')
  await game.tap('Guardar')
  expect(game.decided()).toBe(2)
  expect(await game.check()).toMatchObject({
    feedback: 'Todos na lista! Agora meça o contorno de 2 × 6.',
  })
  await game.tap('1 por 12')
  expect(game.said.at(-1)).toBe('Antes, meça todos os contornos.')
  await game.digita(12)
  const area = await game.check()
  expect(area.feedback).toBe('12 são os quadradinhos de dentro. Some os 4 lados: 2 + 6 + 2 + 6.')
  expect(area.marks).toEqual(expect.arrayContaining(['linha-1', 'lacuna-0']))
  expect(game.el('Contorno de 2 × 6')?.classList).toContain('fg-wrong')
  await game.digita(16)
  expect(await game.check()).toMatchObject({ feedback: 'Isso: 16. Agora o contorno de 3 × 4.' })
  await game.digita(14)
  expect(await game.check()).toMatchObject({
    feedback: 'Todos medidos! Qual tem o menor contorno? Toque nele na lista.',
  })
  await game.tap('1 por 12')
  expect(await game.check()).toMatchObject({
    feedback: 'Compare os números do contorno: tem um menor.',
    marks: ['etapa-3', 'linha-0'],
  })
  await game.tap('3 por 4')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C24 M2: 24 quadradinhos, a lista toda; 4 × 6 tem o menor contorno', async () => {
  const game = await mount(momento(24, 2))
  await game.tap('Guardar')
  for (let i = 0; i < 3; i++) {
    await game.tap('Uma linha a mais')
    await game.tap('Guardar')
  }
  expect(game.state().play).toMatchObject({
    lista: [
      [1, 24],
      [2, 12],
      [3, 8],
      [4, 6],
    ],
  })
  await game.tap('Uma linha a mais')
  expect(game.said.at(-1)).toBe('Agora meça o contorno com o teclado.')
  await game.digita(25)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso é só a metade. Some os 4 lados: 1 + 24 + 1 + 24.',
  })
  for (const n of [50, 28, 22, 20]) await game.digita(n)
  await game.tap('4 por 6')
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C25 M1: lados vizinhos não; 6 diagonais, 7 triângulos, 7 × 180 = 1260', async () => {
  const game = await mount(momento(25, 1))
  await game.tap('Canto escolhido')
  expect(game.said.at(-1)).toBe('Esse é o canto escolhido. Toque noutro canto.')
  await game.tap('Canto 2')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  expect(game.container.querySelector('[data-lado-errado]')).not.toBeNull()
  await game.tap('Canto 3')
  expect(game.said.at(-1)).toBe('1 diagonal. Tem mais?')
  await game.tap('Canto 3')
  expect(game.said.at(-1)).toBe('Essa já está.')
  for (const c of [4, 5, 6, 7, 8]) await game.tap(`Canto ${c}`)
  expect(game.decided()).toBe(1)
  expect(game.container.querySelectorAll('[data-triangulo]')).toHaveLength(7)
  expect(await game.check()).toMatchObject({
    feedback: '6 diagonais! O polígono virou triângulos. Quantos triângulos?',
  })
  await game.digita(6)
  const tri = await game.check()
  expect(tri.feedback).toBe('6 são as diagonais. Conte os triângulos pintados.')
  expect(tri.marks).toEqual(expect.arrayContaining(['triangulos', 'lacuna-0']))
  expect(game.el('Lacuna dos triângulos')?.classList).toContain('fg-wrong')
  await game.digita(7)
  expect(await game.check()).toMatchObject({
    feedback: '7 triângulos. Cada um tem 180°. Quanto é 7 × 180?',
  })
  await game.digita(1620)
  expect(await game.check()).toMatchObject({
    feedback: '1620 usa os 9 lados. Use os 7 triângulos: 7 × 180.',
  })
  await game.digita(1260)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C25 M2: heptágono, 4 diagonais, só a soma; 1260 é para 9 lados; 900', async () => {
  const game = await mount(momento(25, 2))
  await game.tap('Canto 7')
  expect(game.said.at(-1)).toBe('Esse é um lado, não uma diagonal.')
  for (const c of [3, 4, 5, 6]) await game.tap(`Canto ${c}`)
  expect(await game.check()).toMatchObject({
    feedback: 'Pronto! Conte os triângulos. Qual é a soma dos ângulos?',
  })
  await game.tap('Canto 4')
  expect(game.said.at(-1)).toBe('As diagonais estão prontas. Agora use o teclado.')
  await game.digita(1260)
  expect(await game.check()).toMatchObject({ feedback: '1260 é para 9 lados.' })
  expect(game.el('Lacuna da soma dos ângulos')?.classList).toContain('fg-wrong')
  await game.digita(900)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
