import { expect, test } from 'bun:test'
import rules from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import { createConfirmedAuthoringView } from '../src/authoring/state'
import { authoringFixture } from './support/authoring-fixture'
import { fixture } from './support/bridge-fixture'

test('consultas usam a participação confirmada e nunca expõem o estado ou um global do servidor', async () => {
  const data = await fixture()
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: () => {},
  })
  try {
    expect(view.api.myPlayer()).toBe(1)
    expect(view.api.playerCount()).toBe(4)
    expect(view.api.players()).toEqual([1, 2, 3, 4])
    const players = view.api.players()
    players.pop()
    expect(view.api.players()).toEqual([1, 2, 3, 4])
    expect(view.api.isConnected(2)).toBe(true)
    expect(view.api.isConnected(5)).toBe(false)
    expect(view.api.teamScore('family')).toBe(0)
    expect(view.api.roundResult()).toBe(null)
    expect(() => view.api.sharedValue('secret-clock')).toThrow()
    expect(() => view.api.teamScore('missing')).toThrow()
    expect(Object.keys(view.api).some((key) => /snapshot|context|token|nonce/.test(key))).toBe(
      false,
    )
  } finally {
    view.dispose()
  }
})

test('início é explícito e único; confirmar e repetir um pacote não repete o efeito', async () => {
  const data = await fixture()
  const errors: unknown[] = []
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: (error) => errors.push(error),
  })
  const events: string[] = []
  try {
    view.api.subscribe('started', () => events.push('started'))
    view.api.subscribe('objective', () => events.push('objective'), 'coins')
    expect(events).toEqual([])
    view.start()
    view.start()
    expect(events).toEqual(['started'])
    for (const state of data.states.slice(1)) {
      view.accept(state)
      view.accept(state)
    }
    expect(view.api.teamScore('family')).toBe(1)
    // The confirmed coin does not complete the four-coin objective.
    expect(events).toEqual(['started'])
    expect(errors).toEqual([])
  } finally {
    view.dispose()
  }
})

test('identidade ou privado de outra vaga não chegam a uma consulta nem a um callback', async () => {
  const data = await fixture()
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: () => {},
  })
  try {
    view.start()
    for (const bad of [
      data.two,
      { ...data.one, simulationId: 'a0000000-0000-4000-8000-000000000022' },
      { ...data.one, rulesHash: 'f'.repeat(64) },
      { ...data.one, kernelHash: 'e'.repeat(64) },
      { ...data.one, privateState: { ...data.one.privateState, seatEpoch: 2 } },
    ])
      expect(() => view.accept(bad)).toThrow()
    expect(view.api.teamScore('family')).toBe(0)
    expect(view.api.myPlayer()).toBe(1)
  } finally {
    view.dispose()
  }
})

test('a vista captura dados antes do primeiro await e ignora confirmação anterior', async () => {
  const data = await fixture()
  const initial = structuredClone(data.one)
  const context = { ...data.context }
  const opening = createConfirmedAuthoringView({ rules, context, initial, onError: () => {} })
  Reflect.set(initial.publicState.players, 'length', 3)
  context.playerSlot = 2
  const view = await opening
  try {
    view.start()
    expect(view.api.myPlayer()).toBe(1)
    expect(view.api.playerCount()).toBe(4)
    view.accept(data.states[2])
    expect(view.api.teamScore('family')).toBe(1)
    expect(view.accept(data.one)).toBe(false)
    expect(view.api.teamScore('family')).toBe(1)
  } finally {
    view.dispose()
  }
})

test('retomada aceita processo novo sem regredir o relógio e cerca o processo antigo', async () => {
  const data = await fixture()
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: () => {},
  })
  try {
    view.start()
    view.accept(data.states[2])
    expect(() => view.accept({ ...data.one, processGeneration: 2 })).toThrow()
    expect(view.accept({ ...data.states[3], processGeneration: 2 })).toBe(true)
    expect(view.accept(data.states[4])).toBe(false)
    expect(view.api.teamScore('family')).toBe(1)
  } finally {
    view.dispose()
  }
})

test('mesmo tick e revisão não podem reescrever a confirmação que já foi observada', async () => {
  const data = await fixture()
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: () => {},
  })
  try {
    view.start()
    const corrupted = structuredClone(data.one)
    Reflect.set(corrupted.publicState.teams[0]!, 'score', 900)
    expect(() => view.accept(corrupted)).toThrow()
    expect(view.api.teamScore('family')).toBe(0)
  } finally {
    view.dispose()
  }
})

test('falha de um observador é isolada e o descarte durante uma entrega impede as próximas', async () => {
  const data = await fixture()
  const errors: unknown[] = []
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: (error) => errors.push(error),
  })
  let calls = 0
  view.api.subscribe('started', () => {
    throw new Error('erro do autor')
  })
  view.api.subscribe('started', () => {
    calls++
    view.dispose()
  })
  view.api.subscribe('started', () => {
    calls++
  })
  view.start()
  expect(errors).toHaveLength(1)
  expect(calls).toBe(1)
  expect(() => view.api.myPlayer()).toThrow()
  expect(() => view.api.subscribe('started', () => {})).toThrow()
  expect(view.accept(data.states[1])).toBe(false)
  view.dispose()
})

test('assinaturas têm limite total e remover libera a vaga sem repetir o início', async () => {
  const data = await fixture()
  const view = await createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    onError: () => {},
  })
  try {
    const stops = Array.from({ length: 64 }, () => view.api.subscribe('started', () => {}))
    expect(() => view.api.subscribe('started', () => {})).toThrow()
    stops[0]!()
    stops[0]!()
    const stop = view.api.subscribe('started', () => {})
    view.start()
    stop()
  } finally {
    view.dispose()
  }
})

test('kernel real: alterações públicas, objetivo completo, saída e entrada são entregues uma vez', async () => {
  const data = await authoringFixture()
  const view = await createConfirmedAuthoringView({ ...data, onError: () => {} })
  const fields: number[] = [],
    completed: unknown[] = [],
    players: unknown[] = []
  try {
    view.api.subscribe(
      'shared-value',
      (event) => {
        if ('value' in event && typeof event.value === 'number') fields.push(event.value)
      },
      'counter',
    )
    view.api.subscribe('objective', (event) => completed.push(event), 'coins')
    view.api.subscribe('player-left', (event) => players.push(event))
    view.api.subscribe('player-joined', (event) => players.push(event))
    view.start()
    for (const value of [1, 1, 3, 4]) {
      const state = data.command('update', [value, 1])
      expect(state.outcomes[0]?.accepted).toBe(true)
      view.accept(state)
      view.accept(state)
    }
    view.accept(data.command('update', [4, 0]))
    expect(fields).toEqual([1, 3, 4])
    expect(view.api.sharedValue('counter')).toBe(4)
    const captain = view.api.sharedValue('captain')
    if (typeof captain !== 'object') throw new Error('Referência pública ausente')
    Reflect.set(captain, 'slot', 2)
    expect(view.api.sharedValue('captain')).toEqual({ kind: 'player-ref', slot: 1 })
    expect(completed).toHaveLength(1)
    // This fixture admits another seat at its real safe checkpoint after finishing.
    view.accept(data.command('finish'))
    const left = data.participation('player-left', 1)
    view.accept(left)
    view.accept(left)
    expect(view.api.isConnected(2)).toBe(false)
    const joined = data.participation('player-joined', 2)
    view.accept(joined)
    view.accept(joined)
    expect(view.api.isConnected(2)).toBe(true)
    expect(players).toHaveLength(2)
  } finally {
    view.dispose()
    data.dispose()
  }
})

test('kernel real: uma partida longa e o reenvio de um efeito antigo não repetem eventos', async () => {
  const data = await authoringFixture()
  const view = await createConfirmedAuthoringView({ ...data, onError: () => {} })
  let delivered = 0
  try {
    view.api.subscribe(
      'shared-value',
      () => {
        delivered++
      },
      'counter',
    )
    view.start()
    const first = data.command('update', [1, 0])
    view.accept(first)
    for (let index = 2; index <= 1100; index++) {
      const state = data.command('update', [index % 10, 0])
      expect(state.outcomes[0]?.accepted).toBe(true)
      // Coalescing retains real old effects alongside a newer real recipient snapshot.
      view.accept(
        index % 100 === 0 ? { ...state, effects: [...first.effects, ...state.effects] } : state,
      )
    }
    expect(delivered).toBe(1100)
    expect(view.api.sharedValue('counter')).toBe(0)
  } finally {
    view.dispose()
    data.dispose()
  }
})

test('o descarte durante a abertura assíncrona e o hash de regras errado são recusados', async () => {
  const data = await fixture()
  const controller = new AbortController()
  const opening = createConfirmedAuthoringView({
    rules,
    context: data.context,
    initial: data.one,
    signal: controller.signal,
    onError: () => {},
  })
  controller.abort()
  await expect(opening).rejects.toThrow()
  const wrong = { ...data.context, rulesHash: 'f'.repeat(64) }
  await expect(
    createConfirmedAuthoringView({
      rules,
      context: wrong,
      initial: { ...data.one, rulesHash: wrong.rulesHash },
      onError: () => {},
    }),
  ).rejects.toThrow()
})

test('um lote conflitante não avança estado, cursor nem observador antes da confirmação íntegra', async () => {
  const data = await authoringFixture()
  const view = await createConfirmedAuthoringView({ ...data, onError: () => {} })
  let delivered = 0
  try {
    view.api.subscribe(
      'shared-value',
      () => {
        delivered++
      },
      'counter',
    )
    view.start()
    const update = data.command('update', [1, 1])
    const original = update.effects.find((effect) => effect.kind === 'shared-value')
    if (!original) throw new Error('Efeito real ausente')
    expect(() =>
      view.accept({ ...update, effects: [...update.effects, { ...original, value: 9 }] }),
    ).toThrow()
    expect(delivered).toBe(0)
    expect(view.api.sharedValue('counter')).toBe(0)
    view.accept(update)
    expect(delivered).toBe(1)
    expect(view.api.sharedValue('counter')).toBe(1)
  } finally {
    view.dispose()
    data.dispose()
  }
})

test('kernel real: resultado guarda a ocupação vencedora e a confirmação pode esperar a ativação', async () => {
  const data = await authoringFixture()
  const controller = new AbortController()
  const view = await createConfirmedAuthoringView({
    ...data,
    signal: controller.signal,
    onError: () => {},
  })
  const events: string[] = []
  try {
    view.api.subscribe('started', () => events.push('started'))
    view.api.subscribe('shared-value', () => events.push('shared-value'), 'counter')
    view.accept(data.command('update', [1, 1]))
    expect(events).toEqual([])
    expect(view.api.sharedValue('counter')).toBe(1)
    view.start()
    expect(events).toEqual(['started', 'shared-value'])
    const finished = data.command('finish')
    expect(finished.outcomes[0]?.accepted).toBe(true)
    view.accept(finished)
    expect(view.api.roundResult()).toEqual({
      round: finished.publicState.round,
      winner: 1,
      winnerSeatEpoch: 1,
    })
    controller.abort()
    expect(() => view.api.roundResult()).toThrow()
    expect(view.accept(finished)).toBe(false)
  } finally {
    view.dispose()
    data.dispose()
  }
})
