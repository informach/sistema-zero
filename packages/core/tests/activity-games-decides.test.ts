import { describe, expect, test } from 'bun:test'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  type FaiscaGamePlay,
  faiscaBusTripSpeech,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
  faiscaHouseClueSpeech,
  faiscaMonsterOutReason,
  faiscaNumberWord,
} from '@sistemazero/core/activity-games'
import { FAISCA_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-avancado'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'

const basico = (number: number, index: number) => {
  const item = FAISCA_BASICO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[index]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const inter = (number: number, index: number) => {
  const item = FAISCA_INTERMEDIARIO_ACTIVITIES.find((entry) => entry.number === number)?.rounds[
    index
  ]
  if (!item) throw new Error(`Rodada ausente: ${number} ${index}`)
  return item
}
const withPlay = (config: FaiscaGameConfig, patch: Partial<FaiscaGamePlay>) => {
  const state = createFaiscaGameState(config)
  return { ...state, play: { ...state.play, ...patch } as FaiscaGamePlay }
}

describe('quando o jogo responde, como nos canvas', () => {
  test('o Conferir fica só nos jogos de montar e arrumar', () => {
    const withButton = (list: typeof FAISCA_BASICO_ACTIVITIES) =>
      list
        .filter((activity) =>
          faiscaGameHasCheckButton(activity.rounds[0]?.config as FaiscaGameConfig),
        )
        .map((activity) => activity.number)
    // Básico: balança, colar, montagem e tempo (o 1 e o 8 respondem na carta).
    expect(withButton(FAISCA_BASICO_ACTIVITIES)).toEqual([3, 4, 7, 9])
    // Intermediário: minhocas, melancia, espelho, peça que sobra, medir, casas e roupas.
    expect(withButton(FAISCA_INTERMEDIARIO_ACTIVITIES)).toEqual([1, 3, 5, 7, 8, 10, 12])
    // Avançado: balança, figura que cresce e vista de cima; criar e achar todos têm Guardar e
    // Achei todos.
    expect(withButton(FAISCA_AVANCADO_ACTIVITIES)).toEqual([3, 4, 13])
    // No cartão, a alternativa responde: nunca há Conferir.
    for (const activity of [...FAISCA_INTERMEDIARIO_ACTIVITIES, ...FAISCA_AVANCADO_ACTIVITIES])
      expect(faiscaGameHasCheckButton(activity.rounds[2]?.config as FaiscaGameConfig)).toBe(false)
  })

  test('a carta, a alternativa, a figura e a peça no buraco decidem no toque', () => {
    const boat = basico(2, 0).config
    const start = createFaiscaGameState(boat)
    expect(faiscaGameDecides(boat, start, withPlay(boat, { answer: 5 }))).toBe(false)

    const nests = basico(1, 0).config
    const nestStart = createFaiscaGameState(nests)
    expect(faiscaGameDecides(nests, nestStart, withPlay(nests, { answer: 4 }))).toBe(true)
    expect(
      faiscaGameDecides(nests, nestStart, withPlay(nests, { nestOf: [0, null, null, null] })),
    ).toBe(false)

    const card = inter(1, 2).config
    const cardStart = createFaiscaGameState(card)
    expect(faiscaGameDecides(card, cardStart, { ...cardStart, choice: 2 })).toBe(true)
    expect(faiscaGameDecides(card, cardStart, { ...cardStart, tested: true })).toBe(false)

    const train = inter(4, 0).config
    expect(
      faiscaGameDecides(train, createFaiscaGameState(train), withPlay(train, { flag: 'azul' })),
    ).toBe(true)

    const fit = basico(5, 0).config
    const fitStart = createFaiscaGameState(fit)
    expect(faiscaGameDecides(fit, fitStart, withPlay(fit, { turns: 1 }))).toBe(false)
    expect(faiscaGameDecides(fit, fitStart, withPlay(fit, { hole: 'buraco' }))).toBe(true)
  })

  test('pistas decidem quando sobra um; o saquinho, na resposta e na última tirada', () => {
    const clues = basico(10, 0).config
    if (clues.mechanic !== 'pistas') throw new Error('pistas')
    const ids = clues.monsters.map((monster) => monster.id)
    const before = withPlay(clues, { crossed: ids.slice(0, ids.length - 2) })
    const after = withPlay(clues, { crossed: ids.slice(0, ids.length - 1) })
    expect(faiscaGameDecides(clues, createFaiscaGameState(clues), before)).toBe(false)
    expect(faiscaGameDecides(clues, before, after)).toBe(true)

    const bag = basico(11, 0).config
    if (bag.mechanic !== 'sorteio') throw new Error('sorteio')
    const bagStart = createFaiscaGameState(bag)
    const answered = withPlay(bag, { answers: ['certeza', null] })
    expect(faiscaGameDecides(bag, bagStart, answered)).toBe(true)
    const draws = Array.from({ length: bag.draws }, () => 'estrela' as const)
    expect(
      faiscaGameDecides(
        bag,
        withPlay(bag, { draws: draws.slice(1) }) as ActivityFaiscaGameState,
        withPlay(bag, { draws }),
      ),
    ).toBe(true)
  })
})

describe('falas do canvas', () => {
  test('a viagem do ônibus é contada parada por parada', () => {
    const bus = inter(2, 0).config
    if (bus.mechanic !== 'barquinho') throw new Error('barquinho')
    expect(faiscaBusTripSpeech(bus)).toBe(
      'Começou com 3. Na parada 1, entraram 2. Na parada 2, saíram 1. Ficaram 4.',
    )
  })

  test('números, pistas e casas como o Zappy fala', () => {
    expect(faiscaNumberWord(2, true)).toBe('duas')
    expect(faiscaNumberWord(6)).toBe('seis')
    expect(
      faiscaMonsterOutReason(
        { id: 'm', color: 'rosa', eyes: 2, horns: false },
        { id: 'c', about: 'cor', color: 'verde', yes: true },
      ),
    ).toBe('Esse não é verde.')
    expect(faiscaHouseClueSpeech({ item: 'gato', rule: 'em', slot: 1 })).toBe(
      'O gato mora na casa amarela.',
    )
    expect(faiscaHouseClueSpeech({ item: 'coelho', rule: 'direita', other: 'gato' })).toBe(
      'O coelho mora à direita do gato.',
    )
    expect(faiscaHouseClueSpeech({ item: 'debinha', rule: 'antes', other: 'dede' })).toBe(
      'Debinha é mais alta que Dedé.',
    )
    expect(faiscaHouseClueSpeech({ item: 'dede', rule: 'antes', other: 'zappy' })).toBe(
      'Dedé é mais alto que Zappy.',
    )
  })

  test('a torre que parece 8 gira sozinha; contar a menos separa', () => {
    const tower = basico(13, 2)
    const looks = evaluateFaiscaGame(
      tower.config,
      tower.solution,
      withPlay(tower.config, { answer: 8 }),
    )
    expect(looks.feedback).toBe('Parece 8, mas olhe por trás! Vou girar para você.')
    expect(looks.marks).toContain('ajuda-girar')
    const less = evaluateFaiscaGame(
      tower.config,
      tower.solution,
      withPlay(tower.config, { answer: 6 }),
    )
    expect(less.marks).toContain('ajuda-separar')
  })

  test('o saquinho pergunta uma coisa por vez', () => {
    const bag = basico(11, 0)
    const first = evaluateFaiscaGame(
      bag.config,
      bag.solution,
      withPlay(bag.config, { answers: ['certeza', null] }),
    )
    expect(first.feedback).toBe('Isso! E vai sair uma lua?')
    expect(first.marks).toEqual(['pergunta-0-certa'])
    const wrong = evaluateFaiscaGame(
      bag.config,
      bag.solution,
      withPlay(bag.config, { answers: ['impossivel', null] }),
    )
    expect(wrong.feedback).toBe('Mas tem estrela lá dentro! Pode sair sim.')
  })
})
