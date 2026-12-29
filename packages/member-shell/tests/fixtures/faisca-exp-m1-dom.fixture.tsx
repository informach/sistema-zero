import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_M1_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-m1'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { rodadaAntiga } from '../../../core/tests/fixtures/explorador-rodadas-antigas'
import { exploradorCardFigure } from '../../src/components/activity-library/games/explorador'
import {
  PedidoDaVez,
  type PedidosDoJogo,
  SEM_PEDIDOS,
} from '../../src/components/activity-library/games/explorador/pedido-da-vez'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

function round(number: number, index: number): FaiscaCatalogRound {
  const item = EXPLORADOR_M1_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label`). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
  let disabled = false
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  // A pergunta da vez vai para o balão do Zappy; aqui ela fica guardada para conferir.
  const pedidos: Record<keyof PedidosDoJogo, string | null> = { ...SEM_PEDIDOS }
  const dizer = (qual: keyof PedidosDoJogo, pergunta: string | null) => {
    pedidos[qual] = pergunta
  }
  const render = () =>
    root.render(
      <PedidoDaVez.Provider value={dizer}>
        <FaiscaGameFields
          id="jogo"
          config={item.config}
          state={state}
          disabled={disabled}
          marks={marks}
          mode={mode}
          onChange={(next) => {
            state = next
            marks = new Set()
            render()
          }}
          onSay={(text) => said.push(text)}
        />
      </PedidoDaVez.Provider>,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const tap = async (label: string, nth = 0) => {
    const found = buttons().filter((element) =>
      (element.getAttribute('aria-label') ?? '').startsWith(label),
    )[nth]
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  /** A tela depois de passar (o palco trava o brinquedo). */
  const lock = async () => {
    disabled = true
    await act(async () => render())
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  /** Nenhum número como bolinha (o Explorador lê algarismos). */
  const noDots = () =>
    expect(container.querySelectorAll('.rounded-full.bg-current')).toHaveLength(0)
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    said,
    state: () => state,
    evaluate,
    mark,
    lock,
    close,
    noDots,
  }
}

const enabled = (buttons: HTMLButtonElement[]) =>
  buttons.filter((button) => !button.disabled && !button.closest('fieldset:disabled'))

/** O cartão: a figura própria, a letra certa passa e a errada devolve o porquê. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number, why: string) {
  expect(exploradorCardFigure(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet', feedback: `${why} Quer testar no brinquedo?` },
  )
}

// ── E01 · A loja de figurinhas ───────────────────────────────────────────────────────────

test('E01 R1: guardar de dez em dez e escolher 34; 43 troca dezenas e soltas', async () => {
  const game = await mount(round(1, 0))
  game.noDots()
  expect(exploradorCardFigure(round(1, 0).config)).toBeNull()
  // Primeiro o palpite (estimar): sem ele, nada entra no envelope.
  await game.tap('Figurinha solta')
  expect(game.said.at(-1)).toBe('Primeiro o seu palpite. Toque num dos números.')
  expect(game.state().play).toMatchObject({ palpite: null, packed: [0, 0, 0, 0] })
  await game.tap('30')
  expect(game.said.at(-1)).toBe('Seu palpite: perto de 30. Agora guarde de 10 em 10 e confira.')
  for (let i = 0; i < 10; i++) await game.tap('Figurinha solta')
  expect(game.said.at(-1)).toBe('Fechou! Dez figurinhas.')
  for (let i = 0; i < 20; i++) await game.tap('Figurinha solta')
  expect(game.said.at(-1)).toBe('Três envelopes cheios! As que sobraram não fecham outro.')
  expect(game.state().play).toMatchObject({ packed: [10, 10, 10, 0] })
  expect(
    game.buttons().filter((b) => b.getAttribute('aria-label') === 'Envelope 1: fechado com 10'),
  ).toHaveLength(1)
  await game.tap('43')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Olhe de novo: os envelopes cheios vêm antes das soltas.',
    marks: ['carta-43', 'envelopes'],
  })
  await game.mark(['carta-43', 'envelopes'])
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThanOrEqual(2)
  await game.tap('34')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback:
      'Isso! Três dezenas e quatro soltas: trinta e quatro. Seu palpite foi bom: 34 é perto de 30.',
  })
  await game.close()
})

test('E01 R2: dar pacotes e soltas à Debinha até 42; passou devolve', async () => {
  const game = await mount(round(1, 1))
  game.noDots()
  await game.tap('Pacote de dez da loja')
  for (let i = 0; i < 2; i++) await game.tap('Figurinha solta da loja')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Debinha tem 38. Dedé tem 42. Ainda falta.',
  })
  for (let i = 0; i < 7; i++) await game.tap('Figurinha solta da loja')
  expect(game.said.at(-1)).toBe('Passou! Agora Debinha tem 45. Toque numa peça dela para devolver.')
  for (let i = 0; i < 3; i++) await game.tap('Figurinha solta da Debinha')
  expect(game.state().play).toMatchObject({ tens: 1, ones: 6 })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Agora os dois têm 42! Debinha ganhou 16: uma dezena e seis.',
  })
  await game.close()
})

test('E01 R3: o cartão (53) e o brinquedo que fecha o quinto envelope', async () => {
  const item = round(1, 2)
  expectCard(item, 2, 0, 'Escreveu um do lado do outro. Treze soltas fecham mais um envelope!')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  for (let i = 0; i < 10; i++) await toy.tap('Figurinha solta')
  expect(toy.said.at(-1)).toBe(
    'Fechou mais um envelope! Conte: cinco dezenas e três soltas. Volte ao cartão e escolha.',
  )
  await toy.close()
})

// ── E02 · O trem que se repete ───────────────────────────────────────────────────────────

test('E02 R1: completar estrela, bola, bola até o 12; o vagão errado treme', async () => {
  const game = await mount(round(2, 0))
  game.noDots()
  expect(exploradorCardFigure(round(2, 0).config)).toBeNull()
  await game.tap('Marcar blocos')
  expect(game.said.at(-1)).toBe('Cada bloco tem 3 vagões: estrela, bola, bola.')
  await game.tap('estrela: toque')
  await game.tap('estrela: toque')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta vagão. O trem vai até o 12.',
  })
  for (const shape of ['bola', 'estrela', 'bola', 'bola']) await game.tap(`${shape}: toque`)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Olhe o pedaço que recomeça: estrela, bola, bola.',
    marks: ['vagao-7'],
  })
  await game.mark(['vagao-7'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  await game.tap('Vagão 8: estrela. Toque para tirar.')
  await game.tap('bola: toque')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Estrela, bola, bola até o fim do trem.',
  })
  await game.close()
})

test('E02 R2 (de antes): 20 e 30 nos buracos; o 16 diz o porquê', async () => {
  const game = await mount(rodadaAntiga('b2.2'))
  game.noDots()
  await game.tap('Carta 16')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'O sapo pula de cinco em cinco, não de um em um. Conte cinco a partir do 15.',
    marks: ['buraco-0', 'carta-16'],
  })
  await game.mark(['buraco-0', 'carta-16'])
  expect(game.container.querySelectorAll('.fg-wrong').length).toBeGreaterThanOrEqual(1)
  // A carta seguinte vai para o buraco que tremeu.
  await game.tap('Carta 20')
  expect(game.state().play).toMatchObject({ holes: [20, null] })
  await game.tap('Carta 30')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! 5, 10, 15, 20, 25, 30. De cinco em cinco!',
  })
  await game.close()
})

test('E02 R3: o cartão (quadrado) e o brinquedo até o vagão 12', async () => {
  const item = round(2, 2)
  expectCard(item, 2, 1, 'A bola é o 11.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  for (let i = 0; i < 2; i++)
    for (const shape of ['estrela', 'bola', 'quadrado']) await toy.tap(`${shape}: toque`)
  expect(toy.said.at(-1)).toBe(
    'O trem chegou ao vagão 12! Olhe qual figura ficou nele e volte ao cartão.',
  )
  expect(toy.state().play).toMatchObject({ wagons: expect.arrayContaining(['quadrado']) })
  await toy.close()
})

// ── E03 · Gira, olha e reconhece ─────────────────────────────────────────────────────────

test('E03 R1: os três quadrados na caixa; o retângulo diz o porquê', async () => {
  const game = await mount(round(3, 0))
  game.noDots()
  expect(exploradorCardFigure(round(3, 0).config)).toBeNull()
  await game.tap('Caixa dos quadrados')
  expect(game.said.at(-1)).toBe('Primeiro toque numa forma do varal.')
  await game.tap('forma amarela')
  expect(game.said.at(-1)).toBe(
    'Veja os risquinhos: lados com o mesmo risquinho são iguais. Toque na caixa para guardar.',
  )
  await game.tap('Caixa dos quadrados')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Os lados não são todos iguais. Veja os risquinhos.',
    marks: ['r2'],
  })
  await game.tap('forma amarela, na caixa')
  for (const cor of ['forma rosa', 'forma azul']) {
    await game.tap(cor)
    await game.tap('Caixa dos quadrados')
  }
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Girar não muda a forma. Falta um quadrado.',
    marks: ['q3'],
  })
  await game.mark(['q3'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(1)
  await game.tap('forma roxa')
  await game.tap('Caixa dos quadrados')
  expect(game.state().play).toMatchObject({ inBox: ['q2', 'q1', 'q3'] })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Três quadrados, mesmo girados ou pequenos.',
  })
  await game.close()
})

test('E03 R2: cada sólido na sua marca; o cone no círculo grande diz o porquê', async () => {
  const game = await mount(round(3, 1))
  game.noDots()
  await game.tap('Marca: círculo grande')
  expect(game.said.at(-1)).toBe('Primeiro toque num sólido.')
  await game.tap('cone')
  expect(game.said.at(-1)).toBe('Agora toque na marca que o cone deixa.')
  await game.tap('Marca: círculo grande')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'O cone deixa um círculo pequeno. Essa marca é um círculo grande.',
    marks: ['marca-direita', 'solido-cone'],
  })
  await game.mark(['marca-direita', 'solido-cone'])
  expect(game.container.querySelectorAll('.fg-wrong')).toHaveLength(2)
  await game.tap('cone, na marca')
  for (const [solid, mark] of [
    ['cone', 'círculo pequeno'],
    ['cubo', 'quadrado'],
    ['cilindro', 'círculo grande'],
  ] as const) {
    await game.tap(solid)
    await game.tap(`Marca: ${mark}`)
  }
  expect(game.said).toContain('O cubo deixa um quadrado.')
  expect(game.state().play).toMatchObject({ stamped: ['esquerda', 'meio', 'direita'] })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Cubo no quadrado, cilindro no círculo grande, cone no pequeno.',
  })
  await game.close()
})

test('E03 R3: o cartão (peça girada) e o brinquedo que gira o modelo', async () => {
  const item = round(3, 2)
  expectCard(item, 0, 1, 'Essa foi virada no espelho. Girar não faz isso.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Peça A')
  expect(toy.said.at(-1)).toBe('Essa é a peça certa, mas o modelo ainda não está igual. Gire mais!')
  await toy.tap('Peça B')
  expect(toy.said.at(-1)).toBe('Essa foi virada no espelho. Girar não faz isso.')
  await toy.tap('Peça E')
  expect(toy.said.at(-1)).toBe('Tem um quadradinho a mais.')
  await toy.tap('Girar')
  expect(toy.container.textContent).toContain('Girou 1 vez')
  await toy.tap('Peça A')
  expect(toy.said.at(-1)).toBe('O modelo girado ficou igual! Volte ao cartão e escolha.')
  await toy.close()
})

// ── E04 · Desenhe a história ─────────────────────────────────────────────────────────────

test('E04 R1: dar 11 balas a Dedé; 3 é só a parte a mais', async () => {
  const game = await mount(round(4, 0))
  game.noDots()
  expect(exploradorCardFigure(round(4, 0).config)).toBeNull()
  for (let i = 0; i < 3; i++) await game.tap('Pote de balas')
  expect(game.said.at(-1)).toBe('3')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Três é só a parte a mais. Dedé também tem as oito!',
    marks: ['oito'],
  })
  const dashed = () => game.container.querySelectorAll('[style*="dashed"]').length
  const before = dashed()
  await game.mark(['oito'])
  // As oito de Dedé (o contorno tracejado) acendem.
  expect(dashed()).toBe(before + 1)
  for (let i = 0; i < 10; i++) await game.tap('Pote de balas')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Passou! Depois da linha de Debinha, Dedé tem 5. Toque numa bala para devolver.',
    marks: ['mais'],
  })
  await game.mark(['mais'])
  expect(game.container.textContent).toContain('5 a mais')
  for (let i = 0; i < 2; i++) await game.tap('Bala de Dedé')
  expect(game.state().play).toMatchObject({ count: 11 })
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! As 8 de Debinha e mais 3: Dedé tem 11.',
  })
  await game.close()
})

test('E04 R2: Debinha com 5 bate no 12; passar avisa', async () => {
  const game = await mount(round(4, 1))
  game.noDots()
  for (let i = 0; i < 2; i++) await game.tap('Mais uma')
  expect(game.said.at(-1)).toBe('Juntos: 8.')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Juntos têm 8. Ainda não chegou no 12. Ponha mais balas para Debinha.',
  })
  for (let i = 0; i < 3; i++) await game.tap('Mais uma')
  expect(game.said.at(-1)).toBe('Passou de 12. Toque no menos.')
  await game.tap('Menos uma')
  expect(game.state().play).toMatchObject({ count: 5 })
  expect(game.container.textContent).toContain('juntos: 12')
  expect(game.evaluate()).toMatchObject({
    result: 'passed',
    feedback: 'Isso! Debinha tem 5, Dedé tem 7. Juntos, 12.',
  })
  await game.close()
})

test('E04 R3: o cartão (4) e o brinquedo das caixas iguais', async () => {
  const item = round(4, 2)
  expectCard(item, 1, 0, 'Oito são as duas caixas juntas.')
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
  const toy = await mount(item, 'toy')
  toy.noDots()
  for (let i = 0; i < 4; i++) await toy.tap('Mais uma')
  expect(toy.said.at(-1)).toBe('Passou de 12. Toque no menos.')
  await toy.tap('Menos uma')
  expect(toy.said.at(-1)).toBe(
    'Bateu no 12! Veja quantas balas há em cada caixa e volte ao cartão.',
  )
  expect(toy.state().play).toMatchObject({ count: 4 })
  await toy.close()
})
