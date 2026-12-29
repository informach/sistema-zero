import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { K3_AULAS } from '@sistemazero/core/activity-games/explorador/k3-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = K3_AULAS[aula]?.[m - 1]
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
    state: () => state,
    decided: () => decided,
  }
}

test('C11 M1: a barra no lugar errado volta com o porquê; em ordem, 2, 4, 9; a do meio é 4', async () => {
  const game = await mount(momento(11, 1))
  expect(game.container.textContent).not.toMatch(/em ordem:\s*2,.*?, 9/)
  expect(game.teclado()).toBeNull()
  await game.tap('Lugar: meio')
  expect(game.said.at(-1)).toBe('Toque numa barra primeiro. Depois toque no lugar.')
  await game.tap('Barra 9')
  expect(game.said.at(-1)).toBe('Barra 9. Agora toque no lugar dela.')
  await game.tap('Lugar: meio')
  expect(game.decided()).toBe(1)
  const recusada = await game.check()
  expect(recusada.feedback).toBe('Essa é maior que a do lado. Ela vai mais para a direita.')
  expect(recusada.marks).toContain('barra-0')
  expect(game.el('Barra 9')?.classList).toContain('fg-wrong')
  // Tocar na barra e depois no lugar: a alternativa ao arrastar.
  await game.tap('Barra 9')
  await game.tap('Lugar: maior')
  expect(game.said.at(-1)).toBe('Isso. E as outras?')
  expect(game.state().play).toMatchObject({ lugar: [2, 1, 0], recusada: null })
  await game.tap('Barra 2')
  expect(game.container.textContent).not.toMatch(/em ordem:\s*2,.*?, 9/)
  await game.tap('Lugar: menor')
  expect(game.container.textContent).toMatch(/em ordem:\s*2,.*?, 9/)
  expect(await game.check()).toMatchObject({
    feedback: 'Em ordem! Complete o registro: 2, quanto, 9?',
  })
  expect(game.teclado()).not.toBeNull()
  await game.digita(5)
  expect(await game.check()).toMatchObject({
    feedback: 'Olhe as barras em ordem: qual fica entre o 2 e o 9?',
  })
  await game.digita(4)
  expect(await game.check()).toMatchObject({ feedback: 'Isso: 2, 4, 9. E qual é a do meio?' })
  await game.digita(5)
  expect(await game.check()).toMatchObject({
    feedback: '5 é a média, a conta dividida. A mediana é a do meio, em ordem.',
  })
  await game.digita(4)
  expect(game.state().play).toMatchObject({ registro: [4, 4] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C11 M2: o do meio fora de ordem pede ordem; 7 é a média; em ordem, 6 passa', async () => {
  const game = await mount(momento(11, 2))
  expect(game.teclado()).not.toBeNull()
  await game.digita(4)
  const desordem = await game.check()
  expect(desordem.feedback).toBe('4 está no meio da fila de antes. Primeiro ponha em ordem.')
  expect(desordem.marks).toContain('desordem')
  await game.tap('Barra 11')
  await game.tap('Lugar: maior')
  expect(game.said.at(-1)).toBe('Trocou. Está em ordem?')
  await game.tap('Barra 4')
  await game.tap('Lugar: menor')
  expect(await game.check()).toMatchObject({
    feedback: 'Em ordem! Qual é a mediana? Use o teclado.',
  })
  await game.digita(7)
  expect(await game.check()).toMatchObject({
    feedback: '7 é a média, a conta dividida. A mediana é a do meio, em ordem.',
  })
  await game.digita(6)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C12 M1: a regra, o cartão; liso e “não dá” voltam com o porquê; o desenho listrado passa', async () => {
  const game = await mount(momento(12, 1))
  expect(game.teclado()).toBeNull()
  await game.tap('O cartão')
  expect(game.said.at(-1)).toBe('Primeiro leia a regra: toque na placa.')
  await game.tap('A regra: todo triângulo é listrado')
  expect(await game.check()).toMatchObject({
    feedback: 'A regra: todo triângulo é listrado. Agora toque no cartão.',
  })
  await game.tap('O cartão')
  expect(await game.check()).toMatchObject({
    feedback: 'O cartão é um triângulo. Como ele é por dentro?',
  })
  await game.tap('liso')
  const liso = await game.check()
  expect(liso.feedback).toBe('Liso não pode: a regra vale para todo triângulo.')
  expect(liso.marks).toContain('conclusao-liso')
  await game.tap('não dá para saber')
  expect(await game.check()).toMatchObject({
    feedback: 'Dá para saber, sim. A regra garante: todo triângulo é listrado.',
  })
  await game.tap('listrado')
  expect(await game.check()).toMatchObject({
    feedback: 'Isso! Agora complete o registro: leve o desenho certo para a lacuna.',
  })
  await game.tap('Lacuna do registro')
  expect(game.said.at(-1)).toBe('Toque num desenho e depois aqui na lacuna.')
  // Tocar no desenho e depois na lacuna: a alternativa ao arrastar.
  await game.tap('Desenho liso')
  expect(game.said.at(-1)).toBe('Agora toque na lacuna do registro.')
  await game.tap('Lacuna do registro')
  expect(await game.check()).toMatchObject({
    feedback: 'Liso não pode: o cartão é triângulo, e todo triângulo é listrado.',
  })
  await game.tap('Desenho listrado')
  await game.tap('Lacuna do registro')
  expect(game.state().play).toMatchObject({ conclusao: 'listrado', desenho: 'listrado' })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C12 M2: os cartões entram na tabela com o porquê; o contraexemplo; “Sim” volta; “Não” passa', async () => {
  const game = await mount(momento(12, 2))
  const fazer = async (forma: string, pintura: string) => {
    await game.tap(forma)
    await game.tap(pintura)
    await game.tap('Fazer cartão')
    return game.check()
  }
  await game.tap('Fazer cartão')
  expect(game.said.at(-1)).toBe('Escolha uma forma primeiro.')
  expect(await fazer('triângulo', 'listrado')).toMatchObject({
    feedback: 'Respeita a regra: é triângulo e listrado.',
    marks: ['etapa-2', 'cartao-0'],
  })
  await game.tap('triângulo')
  await game.tap('listrado')
  await game.tap('Fazer cartão')
  expect(game.said.at(-1)).toBe('Esse cartão já está na tabela. Tente outro.')
  expect(await fazer('quadrado', 'liso')).toMatchObject({
    feedback: 'Respeita a regra: ela só fala de triângulos.',
  })
  expect(await fazer('triângulo', 'liso')).toMatchObject({
    feedback: 'Quebra a regra: todo triângulo é listrado. Teste outras formas listradas.',
  })
  expect(game.has('Sim')).toBe(false)
  expect(await fazer('círculo', 'listrado')).toMatchObject({
    feedback: 'Respeita a regra, é listrado e não é triângulo. Precisa ser triângulo?',
  })
  await game.tap('Sim')
  const sim = await game.check()
  expect(sim.feedback).toBe('Olhe a tabela: tem um listrado que não é triângulo.')
  expect(sim.marks).toContain('contraexemplo')
  await game.tap('Não')
  expect(game.state().play).toMatchObject({ resposta: 'nao' })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C13 M1: duas colunas novas; 20 volta; 40 e 240; nova barra; um quarto; 50 volta; 60 e 180', async () => {
  const game = await mount(momento(13, 1))
  await game.tap('Coluna da barra, 10%')
  expect(game.said.at(-1)).toBe(
    'Essas 10 colunas já são os 100%. Aumente com as colunas novas, à direita.',
  )
  await game.tap('Lugar de coluna nova')
  expect(game.said.at(-1)).toBe('Uma coluna nova é 10%. E para 20%?')
  expect(game.decided()).toBe(0)
  await game.tap('Lugar de coluna nova')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Duas colunas novas: 20%. Quanto é 20% de 200? Use o teclado.',
  })
  expect(game.container.textContent).toContain('20% de 200 =')
  await game.digita(20)
  expect(await game.check()).toMatchObject({
    feedback: '20 é 10%, uma coluna só. 20% são duas colunas.',
  })
  await game.digita(40)
  expect(await game.check()).toMatchObject({ feedback: 'Isso: 20% de 200 é 40. Agora 200 + 40.' })
  expect(game.container.textContent).toContain('200 + 40 =')
  await game.digita(240)
  expect(await game.check()).toMatchObject({
    feedback: '200 aumentou para 240. A base mudou: toque em Nova barra.',
  })
  expect(game.teclado()).toBeNull()
  await game.tap('Nova barra')
  expect(await game.check()).toMatchObject({
    feedback: 'Agora 100% são 240. Tire 25%, um quarto: toque num quarto da barra.',
  })
  expect(game.container.textContent).toContain('100% = 240')
  await game.tap('Um quarto da barra')
  expect(await game.check()).toMatchObject({
    feedback: 'Você tirou um quarto. Quanto é 25% de 240?',
  })
  expect(game.has('Quarto tirado')).toBe(true)
  await game.digita(50)
  expect(await game.check()).toMatchObject({ feedback: 'Os 25% são do novo valor, 240.' })
  await game.digita(60)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: um quarto de 240 é 60. Agora 240 − 60.',
  })
  expect(game.container.textContent).toContain('240 − 60 =')
  await game.digita(180)
  expect(game.state().play).toMatchObject({ registro: [40, 240, 60, 180] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C13 M2: aumenta, nova barra, tira um quarto; 480 e 380 voltam; 360 passa', async () => {
  const game = await mount(momento(13, 2))
  await game.tap('Lugar de coluna nova')
  await game.tap('Lugar de coluna nova')
  expect(await game.check()).toMatchObject({
    feedback: 'Duas colunas: 20% a mais. Agora a base mudou: toque em Nova barra.',
  })
  await game.tap('Nova barra')
  expect(await game.check()).toMatchObject({
    feedback: 'A barra nova é o novo valor. Tire 25%, um quarto: toque num quarto.',
  })
  await game.tap('Um quarto da barra', 2)
  expect(await game.check()).toMatchObject({
    feedback: 'Agora digite o resultado: quanto ficou?',
  })
  expect(game.state().play).toMatchObject({ tirado: 2 })
  await game.tap('Um quarto da barra')
  expect(game.said.at(-1)).toBe('25% é um quarto só. Já foi.')
  await game.digita(480)
  expect(await game.check()).toMatchObject({
    feedback: 'Esse é depois do aumento. Falta tirar 25%.',
  })
  await game.digita(380)
  expect(await game.check()).toMatchObject({
    feedback: 'Os 25% são do novo valor, 480, não de 400.',
  })
  await game.digita(360)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C14 M1: a régua encaixa; a carta 4 volta; 3 cm; cada cm vale 2000; 6000 cm; 6000 m volta; 60 passa', async () => {
  const game = await mount(momento(14, 1))
  await game.tap('1 centímetro do mapa')
  expect(game.said.at(-1)).toBe('Primeiro meça com a régua.')
  // Tocar na régua: a alternativa ao arrastar.
  await game.tap('Régua em centímetros')
  expect(await game.check()).toMatchObject({
    feedback: 'O 0 está no começo. Quanto mede o segmento no mapa?',
  })
  await game.tap('Régua em centímetros')
  expect(game.said.at(-1)).toBe('A régua mostra de 0 até onde vai o segmento.')
  await game.tap('4')
  const carta = await game.check()
  expect(carta.feedback).toBe('O segmento termina antes do 4. Olhe na régua.')
  expect(carta.marks).toContain('carta-4')
  await game.tap('3')
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 3 cm. Cada cm do mapa vale 2000 cm de verdade. Toque em cada cm.',
  })
  await game.tap('1 centímetro do mapa')
  expect(game.said.at(-1)).toBe('2000 cm de verdade. Toque no próximo cm.')
  await game.tap('1 centímetro do mapa')
  expect(game.said.at(-1)).toBe('4000 cm de verdade. Toque no próximo cm.')
  await game.tap('1 centímetro do mapa')
  expect(await game.check()).toMatchObject({
    feedback: 'Três cm: complete o registro. 3 × 2000 é igual a quanto?',
  })
  expect(game.has('De verdade: 6000 cm')).toBe(true)
  expect(game.container.textContent).toContain('3 × 2000 =')
  await game.digita(600)
  expect(await game.check()).toMatchObject({
    feedback: 'Olhe o contador: três cm de 2000 cm cada.',
  })
  await game.digita(6000)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 6000 cm. Agora passe para metros: 100 cm = 1 m.',
  })
  expect(game.container.textContent).toContain('6000 cm =')
  expect(game.container.textContent).toContain('100 cm = 1 m')
  await game.digita(6000)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso está em centímetros. A pergunta pede metros.',
  })
  await game.digita(60)
  expect(game.state().play).toMatchObject({ registro: [6000, 60] })
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C14 M2: 1 : 4000; mede, conta os cm; 1200 volta; 120 passa', async () => {
  const game = await mount(momento(14, 2))
  await game.tap('Régua em centímetros')
  await game.check()
  await game.tap('2')
  expect(await game.check()).toMatchObject({
    feedback: 'O segmento passa do 2. Olhe na régua onde ele termina.',
  })
  await game.tap('3')
  await game.check()
  for (let k = 0; k < 3; k++) await game.tap('1 centímetro do mapa')
  expect(await game.check()).toMatchObject({
    feedback: 'Agora passe para metros: 100 cm = 1 m. Quantos metros?',
  })
  expect(game.container.textContent).toContain('3 cm no mapa =')
  await game.digita(1200)
  expect(await game.check()).toMatchObject({ feedback: '1 m tem 100 cm, não 10.' })
  await game.digita(120)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C15 M1: a 4ª cedo volta com “Espalhe”; 3 + 3 = 6; mais uma; 6 volta; 7 passa', async () => {
  const game = await mount(momento(15, 1))
  // Tocar na peça e depois na caixa: a alternativa ao arrastar.
  await game.tap('Peça')
  expect(game.said.at(-1)).toBe('Agora toque numa caixa.')
  await game.tap('Caixa 1')
  expect(game.said.at(-1)).toBe('Isso. Continue: sem deixar 4 numa caixa.')
  await game.tap('Caixa 1')
  await game.tap('Caixa 1')
  expect(game.decided()).toBe(0)
  await game.tap('Caixa 1')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Com 4 numa caixa ficou fácil. Espalhe.',
    marks: ['caixa-0', 'espalhar'],
  })
  expect(game.el('Caixa 1')?.classList).toContain('fg-wrong')
  for (let k = 0; k < 3; k++) await game.tap('Caixa 2')
  expect(game.state().play.mechanic === 'aula_con_caixas' && game.state().play).toMatchObject({
    postas: [{ caixa: 0 }, { caixa: 0 }, { caixa: 0 }, { caixa: 1 }, { caixa: 1 }, { caixa: 1 }],
  })
  expect(await game.check()).toMatchObject({
    feedback: '3 em cada: é o pior caso. Complete o registro: 3 + 3 é quanto?',
  })
  expect(game.container.textContent).toContain('3 + 3 =')
  await game.tap('Caixa 1')
  expect(game.said.at(-1)).toBe('Primeiro complete o registro com o teclado.')
  await game.digita(5)
  expect(await game.check()).toMatchObject({ feedback: 'Conte as peças nas duas caixas: 3 e 3.' })
  await game.digita(6)
  expect(await game.check()).toMatchObject({
    feedback: '6 peças e ainda nenhuma caixa com 4. Ponha mais uma.',
  })
  expect(game.teclado()).toBeNull()
  await game.tap('Caixa 1')
  expect(await game.check()).toMatchObject({
    feedback: 'Mais uma fez 4 numa caixa! Complete: 6 + 1 é quanto?',
  })
  expect(game.container.textContent).toContain('6 + 1 =')
  await game.digita(6)
  expect(await game.check()).toMatchObject({
    feedback: 'Com 6 dá para não ter 4. Conte a peça a mais.',
  })
  await game.digita(7)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('C15 M2: 4 caixas; o pior caso com 12; a 13ª garante; 12 volta; 13 passa', async () => {
  const game = await mount(momento(15, 2))
  for (let k = 0; k < 3; k++)
    for (const caixa of ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4']) await game.tap(caixa)
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Todas com 3: é o pior caso. E a próxima peça?',
  })
  await game.tap('Caixa 3')
  expect(await game.check()).toMatchObject({
    feedback: 'Com mais uma, uma caixa ficou com 4! Quantas peças garantem 4?',
  })
  expect(game.has('Peça')).toBe(false)
  expect(game.container.textContent).toContain('Quantas peças garantem 4?')
  await game.digita(12)
  expect(await game.check()).toMatchObject({ feedback: 'Com 12 todas ficam com 3.' })
  await game.digita(16)
  expect(await game.check()).toMatchObject({
    feedback: '16 é 4 em todas. Basta uma caixa com 4.',
  })
  await game.digita(13)
  expect(await game.check()).toMatchObject({ result: 'passed' })
  await game.close()
})
