import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import race from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { roomConfig, SCENARIOS, SIMULATION_ID } from './__tests__/scenarios'
import { createLocalRoom } from './controller'
import { CONFIRMATION_SUBSCRIBER_LIMIT, VIEW_EFFECT_LIMIT } from './types'

test('o canal completo entrega mais de 50 efeitos reais sem usar o resumo do painel', async () => {
  const rules = {
    ...race,
    actions: [
      ...race.actions,
      {
        id: 'score-every-tick',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: Array.from({ length: 25 }, () => ({
          kind: 'score',
          teamId: 'family',
          value: { kind: 'literal', value: 1 },
        })),
      },
    ],
  }
  const room = await createLocalRoom(await roomConfig(rules))
  const received: ConfirmedSnapshot[] = [],
    closed: string[] = []
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const view = room.view(1)
    const stop = view.subscribeConfirmations(
      (state) => received.push(state),
      (reason) => closed.push(reason),
    )
    expect(received).toHaveLength(1)
    expect(received[0]?.simulationId).toBe(SIMULATION_ID)
    expect(received[0]?.kernelHash).toBe((await roomConfig(rules)).kernel.hash)
    received.length = 0
    await room.step(3)
    expect(received).toHaveLength(3)
    const effects = received.flatMap((state) => state.effects)
    expect(effects.filter((effect) => effect.kind === 'score')).toHaveLength(75)
    expect(new Set(effects.map((effect) => effect.effectId)).size).toBe(effects.length)
    expect(view.current().effects.length).toBeLessThanOrEqual(VIEW_EFFECT_LIMIT)
    for (const state of received) {
      expect(state.privateState.playerSlot).toBe(1)
      expect(state.privateState.entities.every((entity) => entity.ownerSlot === 1)).toBe(true)
      expect(
        /authoritativeFrame|checkpoint|privateStates|diagnostics|seed/.test(JSON.stringify(state)),
      ).toBe(false)
    }
    stop()
    stop()
    const count = received.length
    await room.step()
    expect(received).toHaveLength(count)
    expect(closed).toEqual([])
  } finally {
    await room.dispose()
  }
})

test('confirmações são cópias por observador e uma falha fecha só aquela assinatura', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.turns2d.rules))
  const closed: string[] = [],
    clean: ConfirmedSnapshot[] = []
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const view = room.view(1)
    view.subscribeConfirmations(
      (state) => {
        Reflect.set(state.privateState, 'playerSlot', 2)
      },
      (reason) => closed.push(reason),
    )
    view.subscribeConfirmations(
      () => {
        throw new Error('erro do consumidor')
      },
      (reason) => closed.push(reason),
    )
    view.subscribeConfirmations(
      (state) => clean.push(state),
      (reason) => closed.push(reason),
    )
    await room.step(2)
    expect(clean.length).toBeGreaterThanOrEqual(3)
    expect(clean.every((state) => state.privateState.playerSlot === 1)).toBe(true)
    expect(closed).toEqual(['observer'])
    expect(room.stats().status).toBe('running')
  } finally {
    await room.dispose()
  }
})

test('reset revoga assinaturas antigas antes de abrir a rodada nova e dispose fecha as novas', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  const closed: string[] = [],
    old: ConfirmedSnapshot[] = []
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const view = room.view(1)
    view.subscribeConfirmations(
      (state) => old.push(state),
      (reason) => closed.push(reason),
    )
    const reset = room.reset()
    expect(closed).toEqual(['replaced'])
    await reset
    expect(() =>
      view.subscribeConfirmations(
        () => {},
        () => {},
      ),
    ).toThrow()
    const count = old.length
    await room.start()
    await room.step()
    expect(old).toHaveLength(count)
    room.view(1).subscribeConfirmations(
      () => {},
      (reason) => closed.push(reason),
    )
    const disposed = room.dispose()
    expect(closed).toEqual(['replaced', 'disposed'])
    await disposed
  } finally {
    await room.dispose()
  }
})

test('o callback de encerramento não reabre a participação antiga com a geração nova', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  const reopened: boolean[] = []
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    room.view(1).subscribeConfirmations(
      () => {},
      () => {
        for (const slot of [1, 2]) {
          try {
            room.view(slot).subscribeConfirmations(
              () => {},
              () => {},
            )
            reopened.push(true)
          } catch {
            reopened.push(false)
          }
        }
      },
    )
    const reset = room.reset()
    expect(reopened).toEqual([false, false])
    await reset
    await room.start()
    expect(room.stats().status).toBe('running')
  } finally {
    await room.dispose()
  }
})

test('assinaturas são limitadas, remover libera espaço e a saída confirmada fecha as restantes', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  const closed: string[] = []
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const view = room.view(1)
    const stops = Array.from({ length: CONFIRMATION_SUBSCRIBER_LIMIT }, () =>
      view.subscribeConfirmations(
        () => {},
        (reason) => closed.push(reason),
      ),
    )
    expect(() =>
      view.subscribeConfirmations(
        () => {},
        () => {},
      ),
    ).toThrow()
    stops[0]!()
    stops[0]!()
    view.subscribeConfirmations(
      () => {},
      (reason) => closed.push(reason),
    )
    await room.leave(1)
    expect(closed).toEqual([])
    await room.step()
    expect(closed).toEqual(Array(CONFIRMATION_SUBSCRIBER_LIMIT).fill('left'))
    expect(() =>
      view.subscribeConfirmations(
        () => {},
        () => {},
      ),
    ).toThrow()
    expect(room.stats().status).toBe('running')
  } finally {
    await room.dispose()
  }
})

test('descarte dentro da entrega impede callbacks posteriores do mesmo pacote', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  const closed: string[] = []
  let later = 0,
    ending: Promise<void> | null = null
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const initialTick = room.stats().tick
    room.view(1).subscribeConfirmations(
      (state) => {
        if (state.publicState.tick > initialTick) ending = room.dispose()
      },
      (reason) => closed.push(reason),
    )
    room.view(1).subscribeConfirmations(
      (state) => {
        if (state.publicState.tick > initialTick) later++
      },
      (reason) => closed.push(reason),
    )
    await room.step()
    await ending
    expect(later).toBe(0)
    expect(closed).toEqual(['disposed', 'disposed'])
    expect(room.stats().liveKernelInstances).toBe(0)
  } finally {
    await room.dispose()
  }
})

test('um callback que reseta e depois falha recebe um único encerramento', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  const closed: string[] = []
  let resetting: Promise<void> | null = null
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    room.view(1).subscribeConfirmations(
      () => {
        resetting = room.reset()
        throw new Error('erro depois do reset')
      },
      (reason) => closed.push(reason),
    )
    expect(closed).toEqual(['replaced'])
    await resetting
    expect(room.stats().status).toBe('lobby')
  } finally {
    await room.dispose()
  }
})

test('a fila confiável que perde confirmações fecha a assinatura em vez de truncar eventos', async () => {
  const rules = {
    ...race,
    actions: [
      ...race.actions,
      ...Array.from({ length: 4 }, (_, index) => ({
        id: `many-scores-${index}`,
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: Array.from({ length: 25 }, () => ({
          kind: 'score',
          teamId: 'family',
          value: { kind: 'literal', value: 1 },
        })),
      })),
    ],
  }
  const room = await createLocalRoom(await roomConfig(rules))
  const closed: string[] = []
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    room.view(1).subscribeConfirmations(
      () => {},
      (reason) => closed.push(reason),
    )
    room.injectNetwork(
      { latencyMs: 1000, jitterMs: 500, loss: 0.5, duplicate: 0.5, reorder: 0.5 },
      1,
    )
    for (let tick = 0; tick < 180 && closed.length === 0; tick++) await room.step()
    expect(closed).toEqual(['runtime-budget'])
    expect(room.stats().network.lost).toBeGreaterThan(0)
    expect(room.view(1).current().needsResync).toBe(true)
    expect(() =>
      room.view(1).subscribeConfirmations(
        () => {},
        () => {},
      ),
    ).toThrow()
    expect(room.stats().status).toBe('running')
  } finally {
    await room.dispose()
  }
}, 10000)
