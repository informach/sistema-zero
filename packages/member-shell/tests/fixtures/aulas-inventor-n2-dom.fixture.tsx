import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import type { AulaFaiscaMomento } from '@sistemazero/core/activity-games/explorador/aulas-tipos'
import { N2_AULAS } from '@sistemazero/core/activity-games/explorador/n2-aulas'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function momento(aula: number, m: 1 | 2): AulaFaiscaMomento {
  const item = N2_AULAS[aula]?.[m - 1]
  if (!item) throw new Error(`Momento ausente: ${aula} ${m}`)
  return item
}
const explanation = (item: AulaFaiscaMomento) =>
  (item.solution as { explanation: string }).explanation

/** Monta o momento num DOM isolado e joga só com toques (pelos `aria-label` e pelos textos). */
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
  const clica = async (found: HTMLButtonElement | undefined, nome: string) => {
    if (!found) throw new Error(`Botão ausente: ${nome}`)
    if (found.disabled) throw new Error(`Botão desligado: ${nome}`)
    await act(async () => found.click())
  }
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
    await clica(found, `${label} (${nth})`)
  }
  /** Toca no botão pelo texto que a criança lê (a previsão, os cartões do “Por quê?”). */
  const tapText = async (texto: string) =>
    clica(
      buttons().find((element) => element.textContent?.trim() === texto) ??
        buttons().find((element) => element.textContent?.includes(texto)),
      texto,
    )
  const porTexto = (texto: string) =>
    buttons().find((element) => element.textContent?.includes(texto))
  /** Digita o número no teclado de toque (“1”…“9”, “0”) e aperta “Pronto”. */
  const digita = async (n: number) => {
    for (const c of String(n)) await tap(c)
    await tap('Pronto')
  }
  /** Uma fração: em cima, “Pronto”; embaixo, “Pronto”. */
  const fracao = async (n: number, d: number) => {
    await digita(n)
    await digita(d)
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
    tapText,
    porTexto,
    digita,
    fracao,
    has,
    el,
    teclado,
    said,
    check,
    espera,
    close,
    state: () => state,
    play: () => state.play as Record<string, unknown>,
    decided: () => decided,
  }
}
type Jogo = Awaited<ReturnType<typeof mount>>

/** O “Por quê?”: um cartão errado (fica marcado e o Zappy diz o porquê) e o certo passa. */
async function porque(
  game: Jogo,
  item: AulaFaiscaMomento,
  errado: string,
  certo: string,
  fala: string,
) {
  await game.tapText(errado)
  const result = await game.check()
  expect(result).toMatchObject({ result: 'not_yet', feedback: fala })
  expect(game.porTexto(errado)?.classList).toContain('fg-wrong')
  expect(game.porTexto(errado)?.getAttribute('aria-pressed')).toBe('true')
  await game.tapText(certo)
  expect(await game.check()).toMatchObject({ result: 'passed', feedback: explanation(item) })
}

test('I10 M1: a previsão; passar de 12; o par trocado volta para A; 28 acende a malha; 400; 19; 20; o porquê', async () => {
  const item = momento(10, 1)
  const game = await mount(item)
  expect(game.container.textContent).toContain(
    'São 12 para o lado e 16 para cima. O caminho reto de A a B é menor que 28?',
  )
  expect(await game.check()).toMatchObject({ marks: ['previsao'] })
  await game.tapText('Igual')
  expect(game.play()).toMatchObject({ previsao: 1 })
  expect(game.has('Sua previsão: Igual')).toBe(true)
  await game.tap('Para a direita 4')
  expect(game.said.at(-1)).toBe('O ponto está em (4, 0).')
  expect(game.decided()).toBe(0)
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 4')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({ feedback: 'Passou: x de B é 12. Use desfazer.' })
  await game.tap('Desfazer o último passo')
  expect(game.said.at(-1)).toBe('Voltou para (12, 0).')
  await game.tap('Para a direita 4')
  for (let k = 0; k < 3; k++) await game.tap('Para cima 4')
  expect(game.play()).toMatchObject({ caminho: 'xxxxyyy' })
  const trocou = await game.check()
  expect(trocou).toMatchObject({
    feedback: 'O par é (x, y): primeiro 12 para a direita, depois 16 para cima.',
  })
  expect(trocou.marks).toContain('trocou')
  expect(game.el('O ponto, em (16, 12)')?.classList).toContain('fg-wrong')
  // Travado enquanto mostra o erro; depois volta para A.
  await game.tap('Para cima 4')
  expect(game.play()).toMatchObject({ caminho: 'xxxxyyy' })
  await game.espera(1900)
  expect(game.play()).toMatchObject({ caminho: '' })
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 4')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 4')
  expect(await game.check()).toMatchObject({
    feedback: 'Chegou em B! Os lados medem 12 e 16. Some os quadrados: 144 + 256.',
  })
  expect(game.has('Para a direita')).toBe(false)
  expect(game.has('O quadrado do lado 12')).toBe(true)
  expect(game.container.textContent).toContain('144')
  expect(game.teclado()).not.toBeNull()
  await game.digita(28)
  const malha = await game.check()
  expect(malha).toMatchObject({
    feedback: '12 + 16 soma os lados. Aqui some os quadrados: 144 + 256.',
  })
  expect(malha.marks).toContain('malha')
  expect(malha.marks).toContain('lacuna-0')
  expect(game.el('A soma dos quadrados')?.classList).toContain('fg-wrong')
  await game.digita(400)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: AB × AB = 400. Que número vezes ele mesmo dá 400?',
  })
  await game.digita(19)
  expect(await game.check()).toMatchObject({ feedback: '19 × 19 = 361. Ainda falta para 400.' })
  await game.digita(20)
  const pergunta = await game.check()
  expect(pergunta).toMatchObject({ result: 'not_yet', feedback: 'Por que 20, e não 28?' })
  expect(pergunta.marks).toEqual(['porque', 'previsao-diferente'])
  expect(game.container.textContent).toContain('Deu diferente: prever também é testar.')
  expect(game.teclado()).toBeNull()
  await porque(
    game,
    item,
    'Porque medi no desenho.',
    'AB é a reta: 12 × 12 + 16 × 16 = 20 × 20. Os 28 são pela malha.',
    'Medir no desenho engana. A conta 144 + 256 = 400 garante.',
  )
  await game.close()
})

test('I10 M2: cada quadrado vale 8; 56 é pela malha; 1600; 40; o porquê', async () => {
  const item = momento(10, 2)
  const game = await mount(item)
  await game.tapText('Dobra')
  expect(game.container.textContent).toContain('cada quadrado vale 8')
  for (let k = 0; k < 3; k++) await game.tap('Para a direita 8')
  for (let k = 0; k < 4; k++) await game.tap('Para cima 8')
  expect(await game.check()).toMatchObject({
    feedback: 'Chegou em B! Os lados medem 24 e 32. Quanto mede a reta AB?',
  })
  await game.digita(56)
  expect(await game.check()).toMatchObject({ feedback: 'Pela malha são 56. AB é a reta.' })
  await game.digita(1600)
  expect(await game.check()).toMatchObject({ feedback: '1600 é AB vezes AB.' })
  await game.digita(40)
  expect((await game.check()).marks).toEqual(['porque', 'previsao-certa'])
  expect(game.container.textContent).toContain('Deu certo!')
  await porque(
    game,
    item,
    'Porque a distância quadruplica.',
    'É o mesmo triângulo ampliado 2 vezes: todos os lados dobram.',
    'Os quadrados quadruplicam; a distância só dobra.',
  )
  await game.close()
})

test('I13 M1: duas camadas; 32 somou; 60; três despejos; 30 é a base; 20; o porquê', async () => {
  const item = momento(13, 1)
  const game = await mount(item)
  await game.tapText('2 vezes')
  expect(game.has('Despejar')).toBe(false)
  await game.tap('Mais uma camada')
  expect(game.said.at(-1)).toBe('Uma camada: 30 cubinhos. A altura é 2.')
  expect(game.decided()).toBe(0)
  await game.tap('Mais uma camada')
  expect(game.decided()).toBe(1)
  expect(await game.check()).toMatchObject({
    feedback: 'Duas camadas de 30. Complete o registro: 30 × 2 = ?',
  })
  await game.digita(32)
  const somou = await game.check()
  expect(somou).toMatchObject({ feedback: '30 + 2 soma. São 2 camadas de 30: 30 × 2.' })
  expect(somou.marks).toContain('prisma')
  await game.digita(60)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 60 cubinhos. Agora o prisma é uma caixa vazia. Despeje a pirâmide.',
  })
  expect(game.teclado()).toBeNull()
  expect(game.has('O prisma vazio')).toBe(true)
  await game.tap('Despejar a pirâmide no prisma')
  expect(game.said.at(-1)).toBe('Uma pirâmide encheu um terço do prisma.')
  await game.tap('Despejar a pirâmide no prisma')
  expect(game.said.at(-1)).toBe('Duas pirâmides: dois terços. Mais uma?')
  await game.tap('Despejar a pirâmide no prisma')
  expect(game.has('Pirâmides despejadas: 3 de 3')).toBe(true)
  expect(await game.check()).toMatchObject({
    feedback: 'Três pirâmides encheram o prisma! Complete: 60 ÷ 3 = ?',
  })
  await game.digita(30)
  const base = await game.check()
  expect(base).toMatchObject({ feedback: '30 é a área da base.' })
  expect(base.marks).toContain('base')
  await game.digita(20)
  expect((await game.check()).marks).toEqual(['porque', 'previsao-diferente'])
  await porque(
    game,
    item,
    'Porque a pirâmide tem 3 lados.',
    'Três pirâmides iguais enchem o prisma de mesma base e altura.',
    'Esta base é um retângulo. O 3 vem de encher o prisma.',
  )
  await game.close()
})

test('I13 M2: base 48; o prisma vira caixa; 96, 48 e 16; 32; o porquê', async () => {
  const item = momento(13, 2)
  const game = await mount(item)
  await game.tapText('Passa')
  await game.tap('Mais uma camada')
  await game.tap('Mais uma camada')
  expect(await game.check()).toMatchObject({
    feedback:
      'Duas camadas de 48: o prisma está pronto. Agora o prisma é uma caixa vazia. Despeje a pirâmide cheia de areia.',
  })
  expect(game.teclado()).toBeNull()
  await game.espera(1700)
  for (let k = 0; k < 3; k++) await game.tap('Despejar a pirâmide no prisma')
  expect(await game.check()).toMatchObject({
    feedback: 'Três pirâmides encheram o prisma. Qual é o volume da pirâmide?',
  })
  await game.digita(96)
  expect(await game.check()).toMatchObject({ feedback: '96 é o prisma inteiro.' })
  await game.digita(48)
  expect(await game.check()).toMatchObject({ feedback: '48 é a área da base.' })
  await game.digita(16)
  expect(await game.check()).toMatchObject({ feedback: 'Um terço de 96, e não de 48.' })
  await game.digita(32)
  expect((await game.check()).marks).toEqual(['porque', 'previsao-certa'])
  await porque(
    game,
    item,
    'Porque é metade de 64.',
    'O prisma tem 48 × 2 = 96; a pirâmide é um terço: 32.',
    '64 não aparece. O prisma tem 96 e a pirâmide, um terço.',
  )
  await game.close()
})

test('I16 M1: a fração por partes; 2/5; tocar numa B; tirar uma A; 2/7 de novo; somar; 1/21; o porquê', async () => {
  const item = momento(16, 1)
  const game = await mount(item)
  await game.tapText('Mais')
  expect(game.teclado()).not.toBeNull()
  await game.tap('Peça A')
  expect(game.said.at(-1)).toBe('Primeiro a chance da 1ª retirada: complete a fração.')
  await game.digita(2)
  expect(game.said.at(-1)).toBe('Agora embaixo, o denominador.')
  expect(game.decided()).toBe(0)
  expect(game.play()).toMatchObject({
    fracoes: [
      [2, null],
      [null, null],
      [null, null],
    ],
  })
  await game.digita(5)
  expect(game.decided()).toBe(1)
  const total = await game.check()
  expect(total).toMatchObject({ feedback: 'O total são 7 peças, A e B juntas.' })
  expect(total.marks).toContain('fracao-0')
  expect(game.el('Numerador')?.classList).toContain('fg-wrong')
  await game.fracao(1, 2)
  expect(await game.check()).toMatchObject({
    feedback: 'A e B não têm a mesma chance: são 2 A e 5 B.',
  })
  await game.fracao(2, 7)
  expect(await game.check()).toMatchObject({
    feedback: 'Isso: 2 A em 7 peças. Agora tire uma A da urna.',
  })
  expect(game.teclado()).toBeNull()
  expect(game.has('Tirar uma A da urna')).toBe(true)
  await game.tap('Peça B')
  expect(game.said.at(-1)).toBe('Na conta, a 1ª peça que saiu foi uma A. Tire uma A.')
  expect(game.play()).toMatchObject({ tirada: null })
  await game.tap('Peça A')
  expect(game.play()).toMatchObject({ tirada: 1 })
  expect(await game.check()).toMatchObject({
    feedback: 'A A saiu e não volta. Qual é a chance de a 2ª ser A?',
  })
  expect(game.has('Peça A, fora da urna')).toBe(true)
  await game.tap('Peça A, na urna')
  expect(game.said.at(-1)).toBe('Uma A já saiu e não volta. Complete a fração.')
  await game.fracao(2, 7)
  expect(await game.check()).toMatchObject({
    feedback: 'A A que saiu não voltou: sobram 6 peças.',
  })
  await game.fracao(1, 6)
  expect(await game.check()).toMatchObject({
    feedback: 'E as duas seguidas? Multiplique as duas frações.',
  })
  expect(game.has('A 1ª: 2/7')).toBe(true)
  expect(game.has('A 2ª: 1/6')).toBe(true)
  await game.fracao(3, 13)
  expect(await game.check()).toMatchObject({
    feedback: 'Não se somam frações aqui: multiplique. Em cima 2 × 1, embaixo 7 × 6.',
  })
  await game.fracao(1, 21)
  expect((await game.check()).marks).toEqual(['porque', 'previsao-diferente'])
  await porque(
    game,
    item,
    'Porque A e B têm a mesma chance.',
    'A primeira A saiu e não voltou: sobra 1 A entre 6 peças.',
    'São 2 A e 5 B: as chances são diferentes.',
  )
  await game.close()
})

test('I16 M2: a 1ª pronta (4/8); o botão tira uma A; 4/8 de novo; 3/7; 1/4; 12/56; o porquê', async () => {
  const item = momento(16, 2)
  const game = await mount(item)
  await game.tapText('Menos que 1/4')
  expect(game.teclado()).toBeNull()
  expect(game.has('Tirar uma A da urna')).toBe(true)
  await game.tap('Tirar uma A da urna')
  expect(game.decided()).toBe(1)
  expect(game.play()).toMatchObject({ tirada: 0 })
  expect(await game.check()).toMatchObject({
    feedback: 'A A saiu e não volta. Qual é a chance de a 2ª ser A?',
  })
  await game.fracao(4, 8)
  expect(await game.check()).toMatchObject({
    feedback: 'A A que saiu não voltou: não é mais metade.',
  })
  await game.fracao(3, 7)
  expect(await game.check()).toMatchObject({
    feedback: 'E as duas seguidas? Multiplique as duas frações.',
  })
  await game.fracao(1, 4)
  expect(await game.check()).toMatchObject({
    feedback: 'Na 2ª retirada não é mais metade: são 3 A em 7.',
  })
  await game.fracao(12, 56)
  expect((await game.check()).marks).toEqual(['porque', 'previsao-certa'])
  await porque(
    game,
    item,
    'Testei 10 vezes e deu menos.',
    'Depois da 1ª A sobram 3 A em 7: 4/8 × 3/7 = 3/14.',
    'Poucos testes variam. O modelo da urna dá o valor exato.',
  )
  await game.close()
})
