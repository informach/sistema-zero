import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { EXPLORADOR_V4_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-explorador-v4'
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
  const item = EXPLORADOR_V4_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado e joga só com toques (pelos `aria-label` ou pelo texto). */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  let marks: ReadonlySet<string> = new Set()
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
          disabled={false}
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
  const press = async (found: HTMLButtonElement | undefined, label: string) => {
    if (!found) throw new Error(`Botão ausente: ${label}`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  /** Toca no botão cujo `aria-label` começa com `label` (ou é igual, com `exato`). */
  const tap = async (label: string, times = 1, exato = false) => {
    for (let i = 0; i < times; i++) {
      const found = buttons().find((element) => {
        const name = element.getAttribute('aria-label') ?? ''
        return exato ? name === label : name.startsWith(label)
      })
      await press(found, label)
    }
  }
  /** A carta de algarismo (o `aria-label` é o número). */
  const carta = (n: number) => tap(String(n), 1, true)
  /** Os botões sem `aria-label` (a placa, Sobram/Faltam): pelo texto. */
  const tapText = async (text: string) =>
    press(
      buttons().find((element) => element.textContent?.trim() === text),
      text,
    )
  /** O cartão do porquê (pela posição, dentro do painel). */
  const tapPorque = async (indice: number) =>
    press(
      [...container.querySelectorAll<HTMLButtonElement>('section.fg-porque button')][indice],
      `porquê ${indice + 1}`,
    )
  const porqueAberto = () => container.querySelectorAll('section.fg-porque').length > 0
  const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  /** Nenhum número como bolinha (o Explorador lê algarismos). */
  const noDots = () => {
    expect(container.querySelectorAll('.rounded-full.bg-current')).toHaveLength(0)
    expect(container.querySelectorAll('span.size-3.rounded-full')).toHaveLength(0)
  }
  const wrong = () => container.querySelectorAll('.fg-wrong').length
  const has = (label: string) => container.querySelectorAll(`[aria-label^="${label}"]`).length > 0
  return {
    pedido: () => pedidos.porque ?? pedidos.parte,
    container,
    buttons,
    tap,
    carta,
    tapText,
    tapPorque,
    porqueAberto,
    wait,
    said,
    state: () => state,
    evaluate,
    mark,
    close,
    noDots,
    wrong,
    has,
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

async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(enabled(still.buttons())).toHaveLength(0)
  await still.close()
}

/** O porquê: o errado treme e diz a fala; o certo passa. */
async function expectPorque(
  game: Awaited<ReturnType<typeof mount>>,
  item: FaiscaCatalogRound,
  errado: number,
  certo: number,
) {
  await game.tapPorque(errado)
  const ruim = game.evaluate()
  expect(ruim).toMatchObject({ result: 'not_yet', marks: ['porque', `porque-${errado}`] })
  await game.mark(ruim.marks ?? [])
  expect(game.porqueAberto()).toBe(true)
  expect(game.wrong()).toBeGreaterThanOrEqual(1)
  await game.tapPorque(certo)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  expect(item.solution).toBeDefined()
}

// ── V13 · O pior caso das caixas ─────────────────────────────────────────────────────────────

test('V13 R1: a placa; o Azar espalha 10 (2 em cada); a 11ª faz 3 e o porquê', async () => {
  const item = round(13, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Caixa 1')
  expect(game.said.at(-1)).toBe('Primeiro diga: vale sempre ou não vale?')
  expect(game.state().play).toMatchObject({ caixas: [0, 0, 0, 0, 0] })
  await game.tapText('Vale sempre')
  expect(game.state().play).toMatchObject({ veredito: 'certo' })
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Espalhe 10 sem deixar 3 numa caixa.',
  })
  await game.tap('Caixa 1', 3)
  expect(game.said.at(-1)).toBe('Assim fica com 3! O Azar espalha: ponha em outra caixa.')
  expect(game.state().play).toMatchObject({ caixas: [2, 0, 0, 0, 0] })
  for (const caixa of [2, 3, 4, 5]) await game.tap(`Caixa ${caixa}`, 2)
  expect(game.said.at(-1)).toBe('Achou! 10 não garante. Agora chega a 11ª. Ponha onde quiser.')
  expect(game.has('Monte com 1 bolinha')).toBe(true)
  expect(game.porqueAberto()).toBe(false)
  await game.tap('Caixa 4')
  expect(game.state().play).toMatchObject({ caixas: [2, 2, 2, 3, 2] })
  const pede = game.evaluate()
  expect(pede).toMatchObject({
    result: 'not_yet',
    feedback: 'Por que 11 garante?',
    marks: ['porque'],
  })
  await game.mark(pede.marks ?? [])
  expect(game.porqueAberto()).toBe(true)
  await expectPorque(game, item, 0, 1)
  await game.close()

  const outra = await mount(item)
  await outra.tapText('Não vale')
  expect(outra.said.at(-1)).toBe('Então mostre: espalhe as 10 bolinhas sem deixar 3 numa caixa.')
  expect(outra.state().play).toMatchObject({ veredito: 'errado' })
  await outra.close()
})

test('V13 R2: encher o pior caso; 18 e 24 mostram o porquê; 19 passa às 3 caixas e 16 vence', async () => {
  const item = round(13, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Encher o pior caso', 5)
  expect(game.said.at(-1)).toBe('15 bolinhas.')
  expect(game.has('18')).toBe(false)
  await game.tap('Encher o pior caso')
  expect(game.said.at(-1)).toBe('Seis caixas com 3: 18 bolinhas e nenhuma com 4.')
  // A pergunta da rodada continua valendo: nada de segunda pergunta.
  expect(game.pedido()).toBeNull()
  await game.carta(18)
  expect(game.said.at(-1)).toBe('Com 18 ainda dá para ter 3 em cada. Falta uma.')
  expect(game.wrong()).toBeGreaterThanOrEqual(19)
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', marks: ['pisca', 'carta-18'] })
  await game.carta(24)
  expect(game.said.at(-1)).toBe('24 seria 4 em cada caixa. Para garantir basta uma caixa.')
  await game.carta(10)
  expect(game.said.at(-1)).toBe('Somou 6 e 4.')
  await game.carta(19)
  expect(game.said.at(-1)).toBe('Seis caixas com 3 são 18. Mais uma: 19.')
  expect(game.has('Caixa 1 com 4 bolinhas')).toBe(true)
  await game.wait(2300)
  expect(game.pedido()).toBe('E para garantir 6 numa mesma caixa, com 3 caixas? Quantas bolinhas?')
  expect(game.has('Caixa 3 com 0 bolinhas')).toBe(true)
  expect(game.has('Caixa 4')).toBe(false)
  await game.carta(15)
  const ruim = game.evaluate()
  expect(ruim).toMatchObject({
    result: 'not_yet',
    feedback: 'Com 15 ainda dá 5 em cada.',
    marks: ['pisca', 'carta-15'],
  })
  await game.mark(ruim.marks ?? [])
  expect(game.wrong()).toBeGreaterThanOrEqual(15)
  await game.carta(16)
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  expect(game.has('Caixa 1 com 6 bolinhas')).toBe(true)
  await game.close()
})

test('V13 R3: o cartão (9) e o brinquedo das 2 caixas', async () => {
  const item = round(13, 2)
  expectCard(item, 1, 2, 'Com 8 dá 4 e 4: nenhuma tem 5.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Caixa 1', 5)
  expect(toy.said.at(-1)).toBe('Assim fica com 5! O Azar espalha: ponha na outra caixa.')
  expect(toy.state().play).toMatchObject({ caixas: [4, 0] })
  await toy.tap('Caixa 2', 4)
  expect(toy.said.at(-1)).toBe('8 bolinhas: 4 e 4, nenhuma com 5. E a 9ª?')
  await toy.tap('Caixa 2')
  expect(toy.said.at(-1)).toBe('4 e 4 é o pior caso. A 9ª faz 5! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ caixas: [4, 5] })
  await toy.tap('Esvaziar as caixas')
  expect(toy.state().play).toMatchObject({ caixas: [0, 0] })
  await toy.close()
})

// ── V14 · Pistas que se provam ───────────────────────────────────────────────────────────────

test('V14 R1: 12 e 16 patas explicam; 14 abre a tabela; cheia, o porquê', async () => {
  const item = round(14, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  expect(game.has('10 pares de patas')).toBe(false)
  expect(game.has('5 pares de patas')).toBe(true)
  await game.tap('Lugar 1')
  expect(game.has('Lugar 1: cachorro')).toBe(true)
  expect(game.has('6 pares de patas')).toBe(true)
  const doze = game.evaluate()
  expect(doze).toMatchObject({
    result: 'not_yet',
    feedback: 'Assim são 12 patas. Troque uma galinha por cachorro: +2 patas.',
    marks: ['patas'],
  })
  await game.mark(doze.marks ?? [])
  expect(game.wrong()).toBeGreaterThanOrEqual(1)
  await game.tap('Lugar 2')
  await game.tap('Lugar 3')
  expect(game.evaluate()).toMatchObject({
    feedback: 'Assim são 16 patas. Troque um cachorro por galinha: −2 patas.',
  })
  await game.tap('Lugar 3')
  const tabela = game.evaluate()
  expect(tabela).toMatchObject({
    result: 'not_yet',
    feedback:
      'Isso: 2 cachorros e 3 galinhas dão 14. Só esse dá 14? Toque em cada número de patas.',
    marks: ['tabela'],
  })
  await game.mark(tabela.marks ?? [])
  expect(game.has('Lugar 1')).toBe(false)
  expect(game.has('0 cachorros: toque')).toBe(true)
  for (const i of [0, 1, 2, 3, 4]) await game.tap(`${i} ${i === 1 ? 'cachorro' : 'cachorros'}:`)
  expect(game.said.at(-1)).toBe('4 cachorros: 18 patas.')
  expect(game.has('2 cachorros: 14 patas')).toBe(true)
  expect(game.porqueAberto()).toBe(false)
  await game.tap('5 cachorros:')
  const pede = game.evaluate()
  expect(pede).toMatchObject({ feedback: 'Por que só 2 cachorros dá 14?', marks: ['porque'] })
  await game.mark(pede.marks ?? [])
  await expectPorque(game, item, 0, 2)
  await game.close()
})

test('V14 R2: a placa; círculo e triângulo listrado não derrubam; o liso derruba e o porquê', async () => {
  const item = round(14, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Cartão 1')
  expect(game.said.at(-1)).toBe('Primeiro diga: vale sempre ou não vale?')
  await game.tapText('Vale sempre')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Vire os cartões e procure.',
  })
  await game.tap('Cartão 1')
  expect(game.said.at(-1)).toBe('Círculo não ajuda: a frase fala de triângulos.')
  expect(game.has('Cartão 1: círculo listrado')).toBe(true)
  await game.tap('Cartão 2')
  expect(game.said.at(-1)).toBe('Esse combina com a frase. Procure outro.')
  expect(game.porqueAberto()).toBe(false)
  await game.tap('Cartão 7')
  expect(game.state().play).toMatchObject({ virados: [0, 1, 6] })
  expect(game.container.textContent).toContain('Achei: este triângulo é liso!')
  const pede = game.evaluate()
  expect(pede).toMatchObject({ feedback: 'O que mostra que a Debinha errou?', marks: ['porque'] })
  await game.mark(pede.marks ?? [])
  await game.tap('Cartão 3')
  expect(game.said.at(-1)).toBe('Você já achou o caso. O que ele mostra?')
  await expectPorque(game, item, 2, 1)
  await game.close()

  const outra = await mount(item)
  await outra.tapText('Não vale')
  expect(outra.said.at(-1)).toBe('Então procure. Vire os cartões, um por um.')
  await outra.close()
})

test('V14 R3 (de antes): o cartão (4) e o brinquedo das idades', async () => {
  const item = rodadaAntiga('a14.3')
  expectCard(item, 2, 0, '6 e 6 somam 12, mas aí ninguém é mais velho.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  expect(toy.has('Mais novo 1, mais velho 5: juntos 6')).toBe(true)
  await toy.tap('Mais novo: um ano a menos', 2)
  expect(toy.said.at(-1)).toBe('O mais novo não pode ter menos que zero.')
  await toy.tap('Mais novo: um ano a mais', 3)
  expect(toy.said.at(-1)).toBe('3 e 7: juntos 10.')
  await toy.tap('Mais novo: um ano a mais')
  expect(toy.said.at(-1)).toBe('4 e 8: somam 12 e a diferença é 4! Volte ao cartão e escolha.')
  expect(toy.state().play).toMatchObject({ novo: 4 })
  await toy.close()
})

// ── V15 · O resto que não pode ───────────────────────────────────────────────────────────────

test('V15 R1: a placa; as 3 soltas viram o 5º prato; a carta e o porquê', async () => {
  const item = round(15, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  expect(game.has('Lugar para mais um prato, vazio')).toBe(true)
  await game.tap('3 balas soltas')
  expect(game.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  expect(game.state().play).toMatchObject({ quinto: false })
  await game.tapText('Está certo')
  const engano = game.evaluate()
  expect(engano).toMatchObject({
    result: 'not_yet',
    feedback: 'Será? Olhe as 3 que sobraram.',
    marks: ['soltas'],
  })
  await game.mark(engano.marks ?? [])
  expect(game.wrong()).toBeGreaterThanOrEqual(3)
  expect(game.has('Fazer mais um prato')).toBe(true)
  await game.tap('3 balas soltas')
  expect(game.said.at(-1)).toBe('Mais um prato!')
  expect(game.pedido()).toBe('Quantos pratos ficaram cheios? E quantas balas sobram?')
  expect(game.has('Prato 5 com 3 balas')).toBe(true)
  await game.tap('4 pratos, sobram 3')
  const dede = game.evaluate()
  expect(dede).toMatchObject({
    result: 'not_yet',
    feedback: 'Essa é a conta do Dedé. As 3 soltas já viraram um prato.',
    marks: ['prato', 'carta-1'],
  })
  await game.mark(dede.marks ?? [])
  expect(game.wrong()).toBeGreaterThanOrEqual(2)
  await game.tap('5 pratos, sobram 0')
  const pede = game.evaluate()
  expect(pede).toMatchObject({ feedback: 'Por que não podiam sobrar 3?', marks: ['porque'] })
  await game.mark(pede.marks ?? [])
  await expectPorque(game, item, 1, 0)
  await game.close()

  const outra = await mount(item)
  await outra.tapText('Não está')
  expect(outra.said.at(-1)).toBe(
    'Então mostre: as 3 soltas dão para mais um prato? Arraste ou toque.',
  )
  await outra.tap('Fazer mais um prato')
  expect(outra.state().play).toMatchObject({ veredito: 'errado', quinto: true })
  await outra.close()
})

test('V15 R2: o álbum dos restos de 5; repetido não conta; com os 5, o porquê', async () => {
  const item = round(15, 1)
  const game = await mount(item)
  game.noDots()
  expect(game.has('Resto 5: riscado')).toBe(true)
  expect(game.container.textContent).toContain('Soltas: 2')
  await game.tap('Achei todos')
  const falta = game.evaluate()
  expect(falta).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta resto: mude o total de um em um.',
    marks: ['faltam'],
  })
  await game.mark(falta.marks ?? [])
  expect(game.wrong()).toBe(5)
  await game.tap('Guardar o resto')
  expect(game.said.at(-1)).toBe('Resto 2 guardado.')
  await game.tap('Guardar o resto')
  expect(game.said.at(-1)).toBe('Esse resto você já tem.')
  expect(game.state().play).toMatchObject({ album: [2] })
  await game.tap('Uma bala a mais')
  expect(game.said.at(-1)).toBe('13 balas: 2 grupos e 3 soltas.')
  await game.tap('Guardar o resto')
  await game.tap('Uma bala a menos', 3)
  await game.tap('Guardar o resto')
  await game.tap('Uma bala a menos')
  expect(game.said.at(-1)).toBe('Comece de 10 balas.')
  await game.tap('Uma bala a mais')
  await game.tap('Guardar o resto')
  expect(game.porqueAberto()).toBe(false)
  await game.tap('Uma bala a mais', 3)
  await game.tap('Guardar o resto')
  expect(game.state().play).toMatchObject({ album: [2, 3, 0, 1, 4] })
  const pede = game.evaluate()
  expect(pede).toMatchObject({ feedback: 'Por que nunca sobra 5?', marks: ['porque'] })
  await game.mark(pede.marks ?? [])
  await game.tap('Guardar o resto')
  expect(game.said.at(-1)).toBe('Você já tem todos os restos. Por que nunca sobra 5?')
  await expectPorque(game, item, 0, 2)
  await game.close()
})

test('V15 R3: o cartão (5) e o brinquedo dos restos', async () => {
  const item = round(15, 2)
  expectCard(item, 2, 4, '12 são dois grupos inteiros.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Resto 7')
  expect(toy.said.at(-1)).toBe('7 soltas dão mais um grupo e sobra 1.')
  expect(toy.has('Grupo de 6 balas')).toBe(true)
  await toy.tap('Resto 12')
  expect(toy.said.at(-1)).toBe('12 são dois grupos inteiros.')
  await toy.tap('Resto 6')
  expect(toy.said.at(-1)).toBe('Com 6 soltas dá mais um grupo.')
  await toy.tap('Resto 5')
  expect(toy.said.at(-1)).toBe(
    '5 soltas não fazem grupo de 6: esse resto pode! Volte ao cartão e escolha.',
  )
  expect(toy.has('Grupo de 6 balas')).toBe(false)
  await toy.close()
})

// ── V16 · Unidade grande, número pequeno ─────────────────────────────────────────────────────

test('V16 R1: medir com os dois blocos; 6 e 18 explicam; 2 passa à outra fita e 20 vence', async () => {
  const item = round(16, 0)
  const game = await mount(item)
  game.noDots()
  expect(exploradorCardFigure(item.config)).toBeNull()
  await game.tap('Medir com pequenos')
  expect(game.said.at(-1)).toBe('12 blocos pequenos.')
  expect(game.has('Bloco grande')).toBe(false)
  expect(game.has('2')).toBe(false)
  await game.tap('Medir com grandes')
  expect(game.said.at(-1)).toBe('6 blocos grandes.')
  expect(game.pedido()).toBe('Um bloco grande vale quantos pequenos?')
  await game.tap('Bloco grande 1')
  expect(game.said.at(-1)).toBe('Este grande abre em dois pequenos.')
  expect(game.has('Bloco grande 1, aberto em dois pequenos')).toBe(true)
  await game.carta(6)
  expect(game.said.at(-1)).toBe('6 são os grandes da fita.')
  expect(game.wrong()).toBeGreaterThanOrEqual(7)
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', marks: ['grandes', 'carta-6'] })
  await game.carta(18)
  expect(game.said.at(-1)).toBe('Somou 12 e 6.')
  await game.carta(2)
  expect(game.said.at(-1)).toBe('Um grande cobre dois pequenos!')
  expect(game.pedido()).toBe('Outra fita mede 10 blocos grandes. Quantos pequenos ela mede?')
  expect(game.has('Outra fita, que mede 10 blocos grandes')).toBe(true)
  expect(game.has('Bloco grande')).toBe(false)
  await game.carta(10)
  const ruim = game.evaluate()
  expect(ruim).toMatchObject({
    result: 'not_yet',
    feedback: 'Com bloco pequeno o número fica maior.',
    marks: ['carta-10'],
  })
  await game.mark(ruim.marks ?? [])
  expect(game.wrong()).toBe(1)
  await game.carta(20)
  expect(game.evaluate()).toMatchObject({ result: 'passed', feedback: item.solution.explanation })
  expect(game.container.textContent).toContain('Pequenos: 20')
  await game.close()
})

test('V16 R2: a placa; despejar as canecas em copinhos; com as 5, o porquê', async () => {
  const item = round(16, 1)
  const game = await mount(item)
  game.noDots()
  await game.tap('Caneca 1')
  expect(game.said.at(-1)).toBe('Primeiro diga: está certo ou não está?')
  await game.tapText('Está certo')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Isso! Agora mostre: despeje as canecas em copinhos.',
  })
  await game.tap('Caneca 1')
  expect(game.said.at(-1)).toBe('Uma caneca são 3 copinhos. Já são 3.')
  await game.tap('Caneca 1')
  expect(game.said.at(-1)).toBe('Essa caneca já virou 3 copinhos.')
  expect(game.has('Jarra B: 3 copinhos')).toBe(true)
  for (const caneca of [2, 3, 4]) await game.tap(`Caneca ${caneca}`)
  expect(game.said.at(-1)).toBe('Uma caneca são 3 copinhos. Já são 12.')
  expect(game.porqueAberto()).toBe(false)
  await game.tap('Caneca 5')
  expect(game.has('Jarra B: 15 copinhos')).toBe(true)
  const pede = game.evaluate()
  expect(pede).toMatchObject({
    feedback: 'Por que a B é maior, se levou menos medidas?',
    marks: ['porque'],
  })
  await game.mark(pede.marks ?? [])
  await expectPorque(game, item, 0, 1)
  await game.close()

  const outra = await mount(item)
  await outra.tapText('Não está')
  expect(outra.said.at(-1)).toBe('Então compare: despeje cada caneca da jarra B em copinhos.')
  await outra.close()
})

test('V16 R3: o cartão (3) e o brinquedo da balança', async () => {
  const item = round(16, 2)
  expectCard(item, 2, 3, '2 de 200 g são 400 g: faltam 200.')
  await expectStill(item)
  const toy = await mount(item, 'toy')
  toy.noDots()
  await toy.tap('Tirar um')
  expect(toy.said.at(-1)).toBe('O prato está vazio.')
  await toy.tap('Pôr um peso')
  expect(toy.said.at(-1)).toBe('200 gramas: o pacote ainda pesa mais.')
  expect(toy.has('O lado do pacote está mais baixo')).toBe(true)
  await toy.tap('Pôr um peso')
  expect(toy.said.at(-1)).toBe('2 de 200 g são 400 g: faltam 200.')
  await toy.tap('Pôr um peso')
  expect(toy.said.at(-1)).toBe(
    '3 de 200 são 600 gramas, o mesmo que 6 de 100! Volte ao cartão e escolha.',
  )
  expect(toy.has('A balança está reta')).toBe(true)
  await toy.tap('Pôr um peso')
  expect(toy.said.at(-1)).toBe('4 de 200 g são 800 g: passou.')
  await toy.tap('Pôr um peso')
  expect(toy.said.at(-1)).toBe('5 de 200 g são 1000 g: passou muito.')
  await toy.tap('Pôr um peso')
  expect(toy.said.at(-1)).toBe('Já são 5 pesos: passou muito.')
  expect(toy.state().play).toMatchObject({ n: 5 })
  await toy.close()
})
