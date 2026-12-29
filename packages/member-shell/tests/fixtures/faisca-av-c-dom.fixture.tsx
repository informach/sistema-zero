import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
} from '@sistemazero/core/activity-games'
import type { FaiscaCatalogRound } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { rodadaAntigaDaFaisca } from '../../../core/tests/fixtures/faisca-rodadas-antigas'
import { AVC_RITMO } from '../../src/components/activity-library/games/av-c-comum'
import { avCardFigureC } from '../../src/components/activity-library/games/av-jogos-c'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import type { FaiscaGameMode } from '../../src/components/activity-library/games/faisca-game-kit'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

// O azar, a dobra dos moldes e as falas de depois andam depressa no teste.
AVC_RITMO.passo = 6
AVC_RITMO.inicio = 6
AVC_RITMO.fala = 6
AVC_RITMO.dobra = 6

function round(number: number, index: number): FaiscaCatalogRound {
  const item = FAISCA_AVANCADO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}

/** Monta o jogo num DOM isolado (o estado inteiro: jogada, placa, jeitos) e joga com toques. */
async function mount(item: FaiscaCatalogRound, mode: FaiscaGameMode = 'play') {
  let state: ActivityFaiscaGameState = createFaiscaGameState(item.config)
  // As marcas da conferência: como na tela de atividade, somem quando a criança mexe.
  let marks: ReadonlySet<string> = new Set()
  const said: (string | null)[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    root.render(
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
      />,
    )
  await act(async () => render())
  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const find = (label: string, nth = 0) =>
    buttons().filter((element) =>
      (element.getAttribute('aria-label') ?? element.textContent ?? '').startsWith(label),
    )[nth]
  const tap = async (label: string, nth = 0) => {
    // Pelo aria-label; sem ele (a placa do kit), pelo texto do botão.
    const found = find(label, nth)
    if (!found) throw new Error(`Botão ausente: ${label} (${nth})`)
    if (found.disabled || found.closest('fieldset:disabled'))
      throw new Error(`Botão desligado: ${label}`)
    await act(async () => found.click())
  }
  const wait = (ms = 150) => act(async () => new Promise((resolve) => setTimeout(resolve, ms)))
  const evaluate = () => evaluateFaiscaGame(item.config, item.solution, state)
  const close = async () => {
    await act(async () => root.unmount())
    container.remove()
  }
  const mark = async (next: readonly string[]) => {
    marks = new Set(next)
    await act(async () => render())
  }
  const label = (selector: string) =>
    container.querySelector(selector)?.getAttribute('aria-label') ?? null
  return {
    container,
    buttons,
    find,
    tap,
    wait,
    said,
    state: () => state,
    evaluate,
    mark,
    label,
    close,
  }
}

/** Nenhum botão que mexe na figura parada do cartão. */
async function expectStill(item: FaiscaCatalogRound) {
  const still = await mount(item, 'still')
  expect(still.container.innerHTML.length).toBeGreaterThan(0)
  expect(
    still.buttons().filter((button) => !button.disabled && !button.closest('fieldset:disabled')),
  ).toHaveLength(0)
  await still.close()
}

/** O cartão: a figura própria do grupo C e a letra certa. */
function expectCard(item: FaiscaCatalogRound, right: number, wrong: number) {
  expect(avCardFigureC(item.config)).not.toBeNull()
  const state = createFaiscaGameState(item.config)
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: right })).toMatchObject(
    { result: 'passed' },
  )
  expect(evaluateFaiscaGame(item.config, item.solution, { ...state, choice: wrong })).toMatchObject(
    { result: 'not_yet' },
  )
}

// ── 09 · Quantas noites faltam? ──────────────────────────────────────────────────────────

test('09 R1: conta as quatro luas e escolhe 4; a lua fora e a carta dos dias', async () => {
  const game = await mount(round(9, 0))
  await game.tap('Noite de terça para quarta')
  expect(game.said.at(-1)).toBe('Essa noite não fica entre hoje e o aniversário.')
  expect(game.state().play).toMatchObject({ moons: [] })
  for (const dia of ['quinta', 'sexta', 'sábado', 'domingo']) await game.tap(`Noite de ${dia}`)
  expect(game.said).toContain('4')
  await game.wait()
  expect(game.said.at(-1)).toBe('Contou quatro noites! Agora toque na carta.')
  await game.tap('Noite de sexta')
  expect(game.said.at(-1)).toBe('Essa noite já contou!')
  await game.tap('5')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Cinco são os dias, contando hoje. Conte as luas!',
    marks: ['carta-5'],
  })
  await game.tap('4')
  expect(game.state().play).toMatchObject({ answer: 4 })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('09 R2 (de antes): os dois vizinhos do sábado; o dia errado e o Achei cedo', async () => {
  const game = await mount(rodadaAntigaDaFaisca('a9.2'))
  await game.tap('Sábado')
  expect(game.said.at(-1)).toBe('No sábado não é. O passeio é um dia antes ou um dia depois.')
  await game.tap('Sexta')
  expect(game.said.at(-1)).toBe('Sexta é um dia antes. Esse serve! Qual é o outro?')
  await game.tap('Achei todos')
  expect(game.state().done).toBe(1)
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse serve! Tem outro dia que também serve.',
  })
  await game.tap('Quinta')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Quinta não fica do lado do sábado.',
    marks: ['dia-3'],
  })
  await game.tap('Quinta') // o dia errado sai com um toque
  await game.tap('Domingo')
  expect(game.state().play).toMatchObject({ marked: [4, 6] })
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('09 R3: o cartão de depois de amanhã e o brinquedo dos dias', async () => {
  const item = round(9, 2)
  expectCard(item, 2, 0)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Domingo')
  expect(toy.said.at(-1)).toBe('Hoje vem logo depois de ontem.')
  for (const dia of ['Sábado', 'Domingo', 'Segunda']) await toy.tap(dia)
  expect(toy.label('[aria-label^="Depois de amanhã:"]')).toBe('Depois de amanhã: segunda')
  await toy.wait(300)
  expect(toy.said.at(-1)).toBe('Achou o depois de amanhã! Agora escolha no cartão.')
  await toy.close()
})

const slotOf = (state: ActivityFaiscaGameState) =>
  state.play.mechanic === 'casas' ? state.play.slotOf : []

// ── 10 · Pistas e casas ──────────────────────────────────────────────────────────────────

test('10 R1: duas perguntas acham o monstrinho; a pergunta inútil e o que já saiu', async () => {
  const game = await mount(round(10, 0))
  await game.tap('Tem chifre?')
  expect(game.said.at(-1)).toBe('Sim, tem chifre! Sobraram 2. Mais uma pergunta.')
  await game.tap('É azul?')
  expect(game.said.at(-1)).toContain('Sobrou um! Toque nele.')
  expect(game.state().play).toMatchObject({ asked: ['chifre', 'azul'] })
  expect(game.find('Monstrinho azul com chifre')?.getAttribute('aria-label')).toBe(
    'Monstrinho azul com chifre, saiu',
  )
  await game.tap('Monstrinho azul com chifre')
  expect(game.evaluate()).toMatchObject({ result: 'not_yet', marks: ['a'] })
  expect(game.evaluate().feedback).toStartWith('Esse saiu!')
  await game.tap('Monstrinho rosa com chifre')
  expect(game.state().play).toMatchObject({ pick: 'd' })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()

  const wrong = await mount(round(10, 0))
  await wrong.tap('Tem boca?')
  expect(wrong.said.at(-1)).toContain('Essa pergunta não tirou ninguém!')
  expect(wrong.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Essa pergunta não tirou ninguém!',
    marks: ['pista-boca'],
  })
  await wrong.tap('Tem chifre?')
  await wrong.tap('É azul?')
  expect(wrong.said.at(-1)).toBe('Só duas perguntas! Toque em Recomeçar.')
  await wrong.close()
})

test('10 R2: a placa do Zappy, dois jeitos de morar, o repetido e a pista vermelha', async () => {
  const game = await mount(round(10, 1))
  expect(game.find('Gato')?.disabled).toBe(true)
  await game.tap('Não está')
  expect(game.state().verdict).toBe('errado')
  const morar = async (casas: readonly string[]) => {
    for (const [i, bicho] of ['Gato', 'Cachorro', 'Coelho'].entries()) {
      // Um toque no bicho que já mora numa casa o devolve à bandeja.
      if (slotOf(game.state())[i] !== null) await game.tap(bicho)
      await game.tap(bicho)
      await game.tap(`Casa ${casas[i]}`)
    }
  }
  await game.tap('Guardar jeito')
  expect(game.said.at(-1)).toBe('Ainda tem bicho sem casa.')
  await morar(['amarela', 'azul', 'verde'])
  expect(game.state().play).toMatchObject({ slotOf: [1, 0, 2] })
  await game.tap('Guardar jeito')
  expect(game.said.at(-1)).toBe(
    'Guardou! Agora arrume de OUTRO jeito que também deixa a pista verde.',
  )
  expect(game.state().found).toHaveLength(1)
  expect(game.state().play).toMatchObject({ slotOf: [null, null, null] })
  await morar(['amarela', 'azul', 'verde'])
  await game.tap('Guardar jeito')
  expect(game.said.at(-1)).toBe('Esse jeito já tem! Troque os bichos de casa.')
  expect(game.state().found).toHaveLength(1)
  // O gato na casa azul: a pista fica vermelha.
  await morar(['azul', 'amarela', 'verde'])
  await game.tap('Guardar jeito')
  expect(game.said.at(-1)).toStartWith('A pista ficou vermelha:')
  expect(game.find('Pista:')?.getAttribute('aria-label')).toEndWith('Está vermelha.')
  await morar(['verde', 'azul', 'amarela'])
  expect(game.state().play).toMatchObject({ slotOf: [2, 0, 1] })
  await game.tap('Guardar jeito')
  expect(game.state().found).toHaveLength(2)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('10 R3: o cartão das cadeiras e o brinquedo das pistas', async () => {
  const item = round(10, 2)
  expectCard(item, 2, 3)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  const sentar = async (cadeiras: readonly string[]) => {
    for (const [i, nome] of ['Dedé', 'Debinha', 'Zappy'].entries()) {
      if (slotOf(toy.state())[i] !== null) await toy.tap(nome)
      await toy.tap(nome)
      await toy.tap(`Cadeira ${cadeiras[i]}`)
    }
  }
  await sentar(['da janela', 'do meio', 'do fim'])
  expect(toy.said.at(-1)).toStartWith('Olhe a pista vermelha:')
  await sentar(['do fim', 'do meio', 'da janela'])
  expect(toy.state().play).toMatchObject({ slotOf: [2, 1, 0] })
  expect(toy.said.at(-1)).toBe('As duas pistas ficaram verdes! Agora escolha no cartão.')
  await toy.close()
})

// ── 11 · Sorteio ─────────────────────────────────────────────────────────────────────────

test('11 R1: duas caixas em que estrela pode sair; a lua e a caixa repetida', async () => {
  const game = await mount(round(11, 0))
  await game.tap('Conferir a caixa')
  expect(game.said.at(-1)).toBe('A caixa está vazia. Ponha coisas dentro!')
  await game.tap('Pôr estrela na caixa')
  await game.tap('Pôr lua na caixa')
  await game.tap('Conferir a caixa')
  expect(game.said.at(-1)).toStartWith('Com lua dentro, pode sair lua!')
  await game.tap('Lua na caixa: tirar')
  await game.tap('Conferir a caixa')
  expect(game.said.at(-1)).toBe(
    'Assim a estrela sai sempre. Eu pedi talvez. Ponha outra coisa junto.',
  )
  await game.tap('Pôr coração na caixa')
  expect(game.state().play).toMatchObject({ box: ['estrela', 'coracao'] })
  await game.tap('Conferir a caixa')
  expect(game.said.at(-1)).toBe('Essa caixa serve! Agora monte outra caixa, diferente dessa.')
  expect(game.state().found).toHaveLength(1)
  await game.tap('Pôr coração na caixa')
  await game.tap('Pôr estrela na caixa')
  await game.tap('Conferir a caixa')
  expect(game.said.at(-1)).toBe('Essa caixa já tem! Mude alguma coisa.')
  expect(game.state().found).toHaveLength(1)
  await game.tap('Pôr estrela na caixa')
  await game.tap('Conferir a caixa')
  expect(game.state().found).toHaveLength(2)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('11 R2: tira meias, vê o azar e escolhe 3; a carta 2 mostra uma de cada cor', async () => {
  const game = await mount(round(11, 1))
  await game.tap('Tirar uma')
  await game.tap('Tirar uma')
  expect(game.said.at(-1)).toBe('Vermelha. Uma de cada cor!')
  await game.tap('Tirar uma')
  expect(game.said.at(-1)).toBe('Par! Saiu na terceira. E se der azar?')
  await game.tap('Devolver tudo')
  expect(game.state().play).toMatchObject({ draws: [] })
  await game.tap('E se der azar?')
  await game.wait(1200)
  expect(game.state().play).toMatchObject({ draws: ['azul', 'vermelho', 'azul'] })
  expect(game.said.at(-1)).toBe('Com azar, o par só sai na terceira. Escolha a carta.')
  await game.tap('2')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Com duas, pode sair uma de cada cor!',
    marks: ['carta-2'],
  })
  await game.mark(['carta-2'])
  expect(game.label('[aria-label^="Varal"]')).toBe('Varal com o que saiu: meia azul, meia vermelha')
  await game.tap('3')
  expect(game.state().play).toMatchObject({ answer: 3 })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('11 R3: o cartão das bolas e o azar no brinquedo', async () => {
  const item = round(11, 2)
  expectCard(item, 2, 1)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  expect(toy.find('2')).toBeUndefined()
  await toy.tap('E se der azar?')
  await toy.wait(1200)
  expect(toy.state().play).toMatchObject({ draws: ['azul', 'azul', 'azul', 'vermelho'] })
  expect(toy.said.at(-1)).toBe('Com azar, a vermelha só sai na quarta! Escolha no cartão.')
  await toy.close()
})

// ── 12 · Combinações ─────────────────────────────────────────────────────────────────────

test('12 R1: as seis bandeiras; listras iguais, a repetida e o Achei cedo', async () => {
  const game = await mount(round(12, 0))
  const bandeira = async (cima: string, baixo: string) => {
    await game.tap('Listra de cima')
    await game.tap(`Cor ${cima}`)
    await game.tap(`Cor ${baixo}`)
    await game.tap('Guardar bandeira')
  }
  await game.tap('Guardar bandeira')
  expect(game.said.at(-1)).toBe('Pinte as duas listras.')
  await bandeira('azul', 'azul')
  expect(game.said.at(-1)).toBe('As listras têm que ser diferentes.')
  await bandeira('vermelha', 'azul')
  expect(game.said.at(-1)).toBe('Guardou! Uma bandeira.')
  await bandeira('vermelha', 'azul')
  expect(game.said.at(-1)).toBe('Essa já tem! Mude uma cor.')
  await game.tap('Achei todas')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta bandeira! Olhe os buracos na tabela.',
  })
  for (const [cima, baixo] of [
    ['vermelha', 'amarela'],
    ['azul', 'vermelha'],
    ['azul', 'amarela'],
    ['amarela', 'vermelha'],
    ['amarela', 'azul'],
  ] as const)
    await bandeira(cima, baixo)
  const fotos = (game.state().play as unknown as { photos: (readonly number[])[] }).photos
  expect(fotos).toHaveLength(6)
  expect(fotos).toContainEqual([2, 1])
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('12 R2: a placa, as duas fotos que faltam; foto incompleta e a do álbum', async () => {
  const game = await mount(round(12, 1))
  await expect(game.tap('Gato')).rejects.toThrow('Botão desligado')
  await game.tap('Não está')
  expect(game.said.at(-1)).toBe('Vamos descobrir juntos!')
  await game.tap('Foto')
  expect(game.said.at(-1)).toBe('Ponha os três bichos nos lugares 1, 2 e 3.')
  // A fila 1-0-2 (cachorro, gato, coelho) já está no álbum.
  for (const [bicho, lugar] of [
    ['Cachorro', 1],
    ['Gato', 2],
    ['Coelho', 3],
  ] as const) {
    await game.tap(bicho)
    await game.tap(`Lugar ${lugar}`)
  }
  await game.tap('Foto')
  expect(game.said.at(-1)).toBe('Essa já tem no álbum! Troque dois de lugar.')
  // Gato e coelho trocam: cachorro, coelho, gato.
  await game.tap('Gato')
  await game.tap('Coelho')
  await game.tap('Foto')
  expect(game.said.at(-1)).toBe('Essa faltava! Eu esqueci. Falta mais alguma?')
  expect(game.state().play).toMatchObject({ orders: [[1, 2, 0]] })
  await game.tap('Foto')
  expect(game.said.at(-1)).toBe('Essa já tem no álbum! Troque dois de lugar.')
  await game.tap('Achei todas')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta foto! Olhe quem está na frente em cada foto.',
  })
  // Coelho, gato, cachorro.
  await game.tap('Coelho')
  await game.tap('Cachorro')
  await game.tap('Cachorro')
  await game.tap('Gato')
  await game.tap('Foto')
  expect(game.state().play).toMatchObject({
    orders: [
      [1, 2, 0],
      [2, 0, 1],
    ],
  })
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('12 R3: o cartão do toca-aqui e os seis toques no brinquedo', async () => {
  const item = round(12, 2)
  expectCard(item, 1, 3)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  const pares = [
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
    [3, 4],
  ] as const
  for (const [a, b] of pares.slice(0, 2)) {
    await toy.tap(`Amigo ${a},`)
    await toy.tap(`Amigo ${b},`)
  }
  expect(toy.said.at(-1)).toBe('2')
  await toy.tap('Amigo 3,')
  await toy.tap('Amigo 1,')
  expect(toy.said.at(-1)).toBe('Esses já bateram!')
  for (const [a, b] of pares.slice(2)) {
    await toy.tap(`Amigo ${a},`)
    await toy.tap(`Amigo ${b},`)
  }
  expect((toy.state().play as unknown as { pairs: unknown[] }).pairs).toHaveLength(6)
  expect(toy.said.at(-1)).toBe('Todos bateram! Conte as linhas e escolha no cartão.')
  expect(toy.find('Amigo 1,')?.getAttribute('aria-label')).toBe('Amigo 1, bateu 3 vezes')
  await toy.close()
})

// ── 13 · Cubos e moldes ──────────────────────────────────────────────────────────────────

const casa = (x: number, z: number) => `Casa da fileira ${z + 1}, coluna ${x + 1}`

test('13 R1: pinta a vista de cima; a casa vazia fica vermelha', async () => {
  const game = await mount(round(13, 0))
  await game.tap('Ver de cima')
  expect(game.said.at(-1)).toBe('É assim que eu vejo lá de cima. A faixa amarela é a frente.')
  for (const [x, z] of [
    [0, 0],
    [0, 2],
    [1, 2],
  ] as const)
    await game.tap(casa(x, z))
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Tem casa a mais e casa faltando. Gire para ver de cima!',
    marks: ['casa-0,0'],
  })
  await game.tap(casa(0, 0)) // apaga
  await game.tap(casa(1, 1))
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Falta uma casa, até lá atrás. Gire para ver de cima!',
  })
  await game.tap(casa(2, 0))
  expect(game.find(casa(2, 0))?.getAttribute('aria-label')).toBe(`${casa(2, 0)}, pintada`)
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('13 R2: dobra os moldes, marca os dois que fecham; o que não fecha dobra sozinho', async () => {
  const game = await mount(round(13, 1))
  await game.tap('Dobrar molde 1')
  await game.wait()
  expect(game.said.at(-1)).toBe('Fechou! Virou caixa.')
  await game.tap('Marcar molde 1: vira caixa')
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({
    result: 'not_yet',
    feedback: 'Ainda falta um molde! Dobre os outros.',
  })
  await game.tap('Marcar molde 2: vira caixa')
  const wrong = game.evaluate()
  expect(wrong).toMatchObject({
    result: 'not_yet',
    feedback: 'Esse não fecha: duas partes caem no mesmo lugar! Veja.',
    marks: ['molde-1'],
  })
  await game.mark(wrong.marks ?? [])
  await game.wait()
  expect(game.state().play).toMatchObject({ folded: [0, 1] })
  expect(game.said.at(-1)).toBe('Duas partes no mesmo lugar! E ficou um lado aberto.')
  await game.tap('Molde 2 marcado: vira caixa')
  await game.tap('Marcar molde 3: vira caixa')
  expect(game.state().play).toMatchObject({ marked: [0, 2] })
  await game.tap('Achei todos')
  expect(game.evaluate()).toMatchObject({ result: 'passed' })
  await game.close()
})

test('13 R3: o cartão da vista e a malha no brinquedo', async () => {
  const item = round(13, 2)
  expectCard(item, 3, 2)
  await expectStill(item)
  const toy = await mount(item, 'toy')
  await toy.tap('Conferir a vista')
  expect(toy.said.at(-1)).toBe('Pinte as casas que têm cubinho, vistas de cima.')
  for (const [x, z] of [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
    [2, 2],
    [2, 1],
  ] as const)
    await toy.tap(casa(x, z))
  await toy.tap('Conferir a vista')
  expect(toy.said.at(-1)).toBe('Essa casa vermelha está vazia lá. Gire para ver de cima!')
  await toy.tap(casa(2, 1))
  await toy.tap('Conferir a vista')
  expect(toy.said.at(-1)).toBe('Isso! Agora volte ao cartão e escolha.')
  await toy.close()
})
