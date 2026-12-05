import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import race from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { roomConfig, SCENARIOS } from './__tests__/scenarios'
import { ROOM_CONTROL_DEADLINE_MS, ROOM_SETUP_DEADLINE_MS } from './roomClient'
import type { RoomWorkerStarted } from './roomDeadlines'
import type { RoomRequestBody, RoomResponse } from './roomProtocol'

/** Test driver only: every response comes from the actual Worker and qualified kernel. */
function workerRpc() {
  const worker = new Worker(new URL('./room.worker.ts', import.meta.url).href, { type: 'module' })
  let next = 1
  const waiting = new Map<
    number,
    {
      resolve(value: RoomResponse): void
      reject(error: Error): void
      timer: ReturnType<typeof setTimeout>
    }
  >()
  worker.onmessage = (event: MessageEvent<RoomResponse | RoomWorkerStarted>) => {
    if ('type' in event.data) return
    const entry = waiting.get(event.data.id)
    if (!entry) return
    waiting.delete(event.data.id)
    clearTimeout(entry.timer)
    entry.resolve(event.data)
  }
  worker.onerror = () => {
    for (const entry of waiting.values()) {
      clearTimeout(entry.timer)
      entry.reject(new Error('O Worker real da fixture falhou'))
    }
    waiting.clear()
  }
  const send = (body: RoomRequestBody): Promise<RoomResponse> =>
    new Promise((resolve, reject) => {
      const id = next++
      const deadline =
        body.method === 'open' || body.method === 'start'
          ? ROOM_SETUP_DEADLINE_MS
          : body.method === 'step'
            ? limits.kernelDeadlineMs
            : ROOM_CONTROL_DEADLINE_MS
      const timer = setTimeout(() => {
        waiting.delete(id)
        reject(new Error(`A operação ${body.method} excedeu o prazo`))
      }, deadline)
      waiting.set(id, { resolve, reject, timer })
      worker.postMessage({ ...body, id })
    })
  return {
    send,
    async ok(body: RoomRequestBody) {
      const response = await send(body)
      expect(response.ok).toBe(true)
      if (!response.ok) throw new Error(response.error.message)
      return response
    },
    close() {
      worker.terminate()
      for (const entry of waiting.values()) {
        clearTimeout(entry.timer)
        entry.reject(new Error('Fixture encerrada'))
      }
      waiting.clear()
    },
  }
}

test('o RPC transporta o pacote real completo e conserva 75 efeitos entre respostas', async () => {
  const rpc = workerRpc()
  try {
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
    const config = await roomConfig(rules)
    await rpc.ok({ method: 'open', config })
    await rpc.ok({ method: 'join', slot: 1 })
    await rpc.ok({ method: 'join', slot: 2 })
    const started = await rpc.ok({ method: 'start' }),
      generation = started.snapshot!.stats.generation
    const opened = await rpc.ok({
      method: 'confirmations-open',
      slot: 1,
      generation,
      channelId: 11,
    })
    expect(opened.confirmations).toHaveLength(1)
    const first = opened.confirmations![0]!
    expect(first.kind).toBe('state')
    if (first.kind !== 'state') throw new Error('Confirmação inicial ausente')
    expect(first.snapshot.kernelHash).toBe(config.kernel.hash)
    expect(first.snapshot.simulationId).toBe(config.simulationId!)
    expect(first.snapshot.privateState.playerSlot).toBe(1)
    const step = await rpc.ok({ method: 'step', ticks: 3 })
    const packet = step.confirmations![0]!
    if (packet.kind !== 'state') throw new Error('Confirmação completa ausente')
    expect(packet.snapshot.effects.filter((effect) => effect.kind === 'score')).toHaveLength(75)
    expect(step.snapshot!.views[1]!.effects.length).toBeLessThanOrEqual(50)
    expect(packet.snapshot.privateState.entities.every((entity) => entity.ownerSlot === 1)).toBe(
      true,
    )
    expect(
      /authoritativeFrame|checkpoint|privateStates|diagnostics|seed/.test(JSON.stringify(packet)),
    ).toBe(false)
    await rpc.ok({ method: 'confirmations-close', slot: 1, generation, channelId: 11 })
    expect((await rpc.ok({ method: 'step', ticks: 1 })).confirmations).toBeUndefined()
  } finally {
    rpc.close()
  }
})

test('cada pacote do Worker conserva o próprio privado e o canal antigo não fecha o novo', async () => {
  const rpc = workerRpc()
  try {
    await rpc.ok({ method: 'open', config: await roomConfig(SCENARIOS.turns2d.rules) })
    await rpc.ok({ method: 'join', slot: 1 })
    await rpc.ok({ method: 'join', slot: 2 })
    await rpc.ok({ method: 'join', slot: 3 })
    await rpc.ok({ method: 'join', slot: 4 })
    const started = await rpc.ok({ method: 'start' }),
      generation = started.snapshot!.stats.generation
    await rpc.ok({ method: 'confirmations-open', slot: 1, generation, channelId: 1 })
    await rpc.ok({ method: 'confirmations-open', slot: 1, generation, channelId: 2 })
    await rpc.ok({ method: 'confirmations-open', slot: 2, generation, channelId: 3 })
    await rpc.ok({ method: 'confirmations-open', slot: 3, generation, channelId: 4 })
    await rpc.ok({ method: 'confirmations-open', slot: 4, generation, channelId: 5 })
    for (const channelId of [0, -1, 1.5, 0x100000000]) {
      expect(
        (await rpc.send({ method: 'confirmations-open', slot: 1, generation, channelId })).ok,
      ).toBe(false)
    }
    await rpc.ok({ method: 'confirmations-close', slot: 1, generation, channelId: 1 })
    const step = await rpc.ok({ method: 'step', ticks: 1 })
    expect(step.confirmations).toHaveLength(4)
    expect(step.confirmations!.map((packet) => packet.channelId).sort()).toEqual([2, 3, 4, 5])
    for (const packet of step.confirmations!) {
      if (packet.kind !== 'state') throw new Error('Privado próprio ausente')
      expect(packet.snapshot.privateState.playerSlot).toBe(packet.slot)
      expect(
        packet.snapshot.privateState.entities.every((entity) => entity.ownerSlot === packet.slot),
      ).toBe(true)
    }
  } finally {
    rpc.close()
  }
})

test('reset fecha a geração anterior, recusa nova observação antiga e preserva o canal novo', async () => {
  const rpc = workerRpc()
  try {
    await rpc.ok({ method: 'open', config: await roomConfig(SCENARIOS.cooperation2d.rules) })
    await rpc.ok({ method: 'join', slot: 1 })
    await rpc.ok({ method: 'join', slot: 2 })
    const started = await rpc.ok({ method: 'start' }),
      generation = started.snapshot!.stats.generation
    await rpc.ok({ method: 'confirmations-open', slot: 1, generation, channelId: 1 })
    const reset = await rpc.ok({ method: 'reset' })
    expect(reset.confirmations).toEqual([
      { kind: 'closed', slot: 1, generation, channelId: 1, reason: 'replaced' },
    ])
    const stale = await rpc.send({
      method: 'confirmations-open',
      slot: 1,
      generation,
      channelId: 2,
    })
    expect(stale.ok).toBe(false)
    if (stale.ok) throw new Error('Geração antiga aceita')
    expect(stale.error.code).toBe('STALE_VIEW')
    const next = await rpc.ok({ method: 'start' }),
      nextGeneration = next.snapshot!.stats.generation
    await rpc.ok({
      method: 'confirmations-open',
      slot: 1,
      generation: nextGeneration,
      channelId: 3,
    })
    await rpc.ok({ method: 'confirmations-close', slot: 1, generation, channelId: 1 })
    expect((await rpc.ok({ method: 'step', ticks: 1 })).confirmations![0]?.channelId).toBe(3)
    const disposed = await rpc.ok({ method: 'dispose' })
    expect(disposed.confirmations).toEqual([
      { kind: 'closed', slot: 1, generation: nextGeneration, channelId: 3, reason: 'disposed' },
    ])
  } finally {
    rpc.close()
  }
})

test('saída e intenções antigas são recusadas dentro do Worker após trocar a participação', async () => {
  const rpc = workerRpc()
  try {
    const rules = {
      ...SCENARIOS.cooperation2d.rules,
      phases: SCENARIOS.cooperation2d.rules.phases.map((phase) => ({
        ...phase,
        joinPolicy: 'safe-checkpoint',
      })),
    }
    await rpc.ok({ method: 'open', config: await roomConfig(rules) })
    await rpc.ok({ method: 'join', slot: 1 })
    await rpc.ok({ method: 'join', slot: 2 })
    const original = await rpc.ok({ method: 'start' })
    const retired = {
      generation: original.snapshot!.stats.generation,
      seatEpoch: original.snapshot!.views[1]!.seatEpoch,
    }
    await rpc.ok({ method: 'reset' })
    const started = await rpc.ok({ method: 'start' })
    const current = {
      generation: started.snapshot!.stats.generation,
      seatEpoch: started.snapshot!.views[1]!.seatEpoch,
    }
    const extra = { ...current, extra: true }
    for (const participation of [
      retired,
      { ...current, seatEpoch: current.seatEpoch + 1 },
      extra,
    ]) {
      for (const body of [
        { method: 'leave' as const, slot: 1, participation },
        {
          method: 'input' as const,
          slot: 1,
          participation,
          input: { action: 'move', values: [1, 0] },
        },
        {
          method: 'action' as const,
          slot: 1,
          participation,
          request: { action: 'collect', values: [20, 0, 1, 0] },
        },
      ]) {
        const refused = await rpc.send(body)
        expect(refused.ok).toBe(false)
        if (refused.ok) throw new Error('A participação antiga ainda envia comandos')
        expect(refused.error.code).toBe('STALE_VIEW')
        expect(refused.snapshot!.stats.players).toContain(1)
      }
    }
    await rpc.ok({
      method: 'input',
      slot: 1,
      participation: current,
      input: { action: 'move', values: [0, 0] },
    })
    await rpc.ok({
      method: 'action',
      slot: 1,
      participation: current,
      request: { action: 'collect', values: [20, 0, 1, 0] },
    })
    await rpc.ok({ method: 'leave', slot: 1, participation: current })
    // Leaving is queued and committed by the next authoritative kernel tick.
    const left = await rpc.ok({ method: 'step', ticks: 1 })
    expect(left.snapshot!.stats.players).not.toContain(1)
    expect(left.snapshot!.stats.players).toContain(2)
    await rpc.ok({ method: 'join', slot: 1 })
    const rejoined = await rpc.ok({ method: 'step', ticks: 1 })
    expect(rejoined.snapshot!.stats.generation).toBe(current.generation)
    expect(rejoined.snapshot!.views[1]!.seatEpoch).toBeGreaterThan(current.seatEpoch)
    const oldOccupation = await rpc.send({ method: 'leave', slot: 1, participation: current })
    expect(oldOccupation.ok).toBe(false)
    if (oldOccupation.ok) throw new Error('A execução antiga removeu a nova ocupação')
    expect(oldOccupation.error.code).toBe('STALE_VIEW')
    expect(oldOccupation.snapshot!.stats.players).toContain(1)
  } finally {
    rpc.close()
  }
}, 30000)
