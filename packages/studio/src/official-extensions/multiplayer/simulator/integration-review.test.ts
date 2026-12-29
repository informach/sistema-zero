import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import voxel from '../../../../../multiplayer-sim/tests/fixtures/voxel-coop.json'
import { roomConfig, SCENARIOS } from './__tests__/scenarios'
import { createRoomClock } from './clock'
import { createLocalRoom } from './controller'
import { createVirtualNetwork } from './transport'
import { LocalRoomError, NETWORK_PRESETS } from './types'

async function stale(action: () => unknown) {
  let failure: unknown
  try {
    await action()
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(LocalRoomError)
  expect((failure as LocalRoomError).code).toBe('STALE_VIEW')
}

test('uma visão antiga não lê, assina, controla nem retira o novo ocupante da mesma vaga', async () => {
  const room = await createLocalRoom(await roomConfig(voxel))
  try {
    for (const slot of [1, 2, 3]) await room.join(slot)
    await room.start()
    const old = room.view(2)
    await room.leave(2)
    await room.step()
    await room.join(2)
    await room.step()
    expect(room.view(2).current().seatEpoch).toBe(2)
    await stale(() => old.current())
    await stale(() => old.subscribeState(() => {}))
    await stale(() => old.sendInput({ action: 'move', values: [1, 0] }))
    await stale(() => old.sendAction({ action: 'fire' }))
    await stale(() => old.leave())
    await room.step()
    expect(room.stats().players).toEqual([1, 2, 3])
  } finally {
    await room.dispose()
  }
}, 30_000)

test('sair por uma visão de antes do reset não retira um jogador da rodada nova', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const old = room.view(2)
    await room.reset()
    await room.start()
    await stale(() => old.leave())
    await room.step()
    expect(room.stats().players).toEqual([1, 2])
  } finally {
    await room.dispose()
  }
}, 30_000)

test('um pedido de saída enfileirado é reconferido depois da troca de ocupante', async () => {
  const room = await createLocalRoom(await roomConfig(voxel))
  try {
    for (const slot of [1, 2, 3]) await room.join(slot)
    await room.start()
    const old = room.view(2)
    const leaving = room.leave(2)
    const departed = room.step()
    const joining = room.join(2)
    const admitted = room.step()
    const oldDeparture = stale(() => old.leave())
    await Promise.all([leaving, departed, joining, admitted, oldDeparture])
    await room.step()
    expect(room.stats().players).toEqual([1, 2, 3])
  } finally {
    await room.dispose()
  }
}, 30_000)

test('duplicatas de controle também respeitam o teto físico da fila por jogador', () => {
  for (let seed = 1; seed <= 16; seed++) {
    const network = createVirtualNetwork({
      seed,
      profile: { ...NETWORK_PRESETS.ideal, latencyMs: 1000, duplicate: 0.5 },
    })
    let seq = 0
    while (network.queuedInputs(1) < limits.maxQueuedInputsPerPlayer) {
      network.sendInput(1, {
        playerSlot: 1,
        seatEpoch: 1,
        seq: ++seq,
        tick: seq,
        action: 'move',
        values: [1, 0],
      })
      expect(network.queuedInputs(1), `seed ${seed}`).toBeLessThanOrEqual(
        limits.maxQueuedInputsPerPlayer,
      )
    }
  }
})

test('reenviar a mesma ação pendente não cria uma fila sem limite', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const view = room.view(1)
    const operationId = view.sendAction({ action: 'fire' })
    for (let count = 0; count < 1000; count++) view.sendAction({ action: 'fire', operationId })
    expect(room.stats().queues.commands).toBe(1)
    expect(room.stats().queues.pendingActions).toBe(1)
    await room.step(5)
    expect(view.current().actions.find((action) => action.operationId === operationId)?.state).toBe(
      'accepted',
    )
    for (let count = 0; count < 1000; count++) view.sendAction({ action: 'fire', operationId })
    expect(room.stats().queues.commands).toBe(1)
    expect(room.stats().queues.pendingActions).toBe(0)
  } finally {
    await room.dispose()
  }
}, 30_000)

test('um identificador de ação não pode trocar de conteúdo enquanto está pendente', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const view = room.view(1)
    const operationId = view.sendAction({ action: 'fire' })
    expect(() => view.sendAction({ action: 'fire', operationId, entityId: 1 })).toThrow(
      LocalRoomError,
    )
    expect(room.stats().queues.commands).toBe(1)
  } finally {
    await room.dispose()
  }
}, 30_000)

test('pausar durante um lote interrompe o avanço no fim do tick corrente', async () => {
  const room = await createLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
  try {
    await room.join(1)
    await room.join(2)
    await room.start()
    const step = room.step(30)
    await Promise.resolve()
    room.pause()
    const pausedAt = room.stats().tick
    await step
    expect(room.stats().tick).toBe(pausedAt)
    expect(room.status).toBe('paused')
  } finally {
    await room.dispose()
  }
}, 30_000)

function clockHarness(step: () => Promise<void>, onError?: (error: unknown) => void) {
  let time = 0
  let nextId = 1
  const callbacks = new Map<number, () => void>()
  const clock = createRoomClock({
    now: () => time,
    schedule: (callback) => {
      const id = nextId++
      callbacks.set(id, callback)
      return id
    },
    cancel: (handle) => callbacks.delete(handle as number),
    step,
    onError,
  })
  return {
    clock,
    async frame(ms: number) {
      time += ms
      const scheduled = [...callbacks.entries()]
      callbacks.clear()
      for (const [, callback] of scheduled) callback()
      for (let count = 0; count < 4; count++) await Promise.resolve()
    },
  }
}

test('parar e retomar o relógio com um passo pendente não sobrepõe pedidos', async () => {
  let resolve!: () => void
  let calls = 0
  const { clock, frame } = clockHarness(() => {
    calls++
    return calls === 1 ? new Promise<void>((done) => (resolve = done)) : Promise.resolve()
  })
  try {
    clock.start()
    await frame(34)
    expect(calls).toBe(1)
    clock.stop()
    clock.start()
    await frame(34)
    expect(calls).toBe(1)
    resolve()
    await frame(34)
    await frame(34)
    expect(calls).toBe(2)
  } finally {
    clock.stop()
    resolve?.()
  }
})

test('um passo que lança antes de devolver a Promise também para o relógio', async () => {
  const failure = new Error('falha antes de devolver a Promise')
  const errors: unknown[] = []
  const { clock, frame } = clockHarness(
    () => {
      throw failure
    },
    (error) => errors.push(error),
  )
  try {
    clock.start()
    await frame(34)
    expect(clock.running).toBe(false)
    expect(errors).toEqual([failure])
  } finally {
    clock.stop()
  }
})
