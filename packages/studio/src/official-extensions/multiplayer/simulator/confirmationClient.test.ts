import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot, PlayerSlot } from '@sistemazero/core/multiplayer'
import race from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { roomConfig, SCENARIOS } from './__tests__/scenarios'
import { openLocalRoom } from './roomClient'
import type { RoomWorkerStarted } from './roomDeadlines'
import type { RoomRequest, RoomResponse } from './roomProtocol'

const realWorker = () =>
  new Worker(new URL('./room.worker.ts', import.meta.url).href, { type: 'module' })

test('a página recebe confirmações reais, isoladas por observador e destinatário', async () => {
  const client = await openLocalRoom(await roomConfig(SCENARIOS.turns2d.rules), {
    createWorker: realWorker,
  })
  try {
    for (const slot of [1, 2, 3, 4]) await client.join(slot)
    await client.start()
    const received: ConfirmedSnapshot[][] = [[], [], [], []]
    const closures: string[] = []
    const streams = []
    for (const slot of [1, 2, 3, 4])
      streams.push(
        await client.subscribeConfirmations(
          slot,
          (snapshot) => received[slot - 1]!.push(snapshot),
          (reason) => closures.push(reason),
        ),
      )
    await client.step()
    for (let index = 0; index < 4; index++) {
      expect(received[index]!.length).toBeGreaterThanOrEqual(2)
      expect(
        received[index]!.every((snapshot) => snapshot.privateState.playerSlot === index + 1),
      ).toBe(true)
      expect(streams[index]!.initial.privateState.playerSlot).toBe((index + 1) as PlayerSlot)
    }
    const before = received[0]!.length
    const another = await client.subscribeConfirmations(
      1,
      (snapshot) => {
        ;(snapshot.publicState.players as unknown[]).length = 0
      },
      (reason) => closures.push(reason),
    )
    expect(received[0]!.at(-1)!.publicState.players.length).toBe(4)
    await another.close()
    await client.step()
    expect(received[0]!.length).toBeGreaterThan(before)
    expect(received[0]!.at(-1)!.publicState.players.length).toBe(4)
    await streams[0]!.close()
    const stopped = received[0]!.length
    await client.step()
    expect(received[0]!).toHaveLength(stopped)
    expect(closures).toEqual([])
    await client.reset()
    expect(closures).toEqual(['replaced', 'replaced', 'replaced'])
  } finally {
    await client.dispose()
  }
}, 30000)

test('reset e aborto revogam imediatamente as assinaturas da página', async () => {
  const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: realWorker,
  })
  try {
    await client.join(1)
    await client.join(2)
    await client.start()
    const reasons: string[] = []
    const owner = new AbortController()
    const aborted = client.subscribeConfirmations(
      1,
      () => {},
      (reason) => reasons.push(reason),
      owner.signal,
    )
    owner.abort()
    await expect(aborted).rejects.toThrow()
    const stream = await client.subscribeConfirmations(
      1,
      () => {},
      (reason) => reasons.push(reason),
    )
    const resetting = client.reset()
    expect(reasons).toContain('replaced')
    await resetting
    await stream.close()
    await client.start()
    const next = await client.subscribeConfirmations(
      1,
      () => {},
      (reason) => reasons.push(reason),
    )
    await client.dispose()
    expect(reasons.at(-1)).toBe('disposed')
    await next.close()
  } finally {
    await client.dispose()
  }
}, 30000)

/** Negative transport fixture: the authority is real; only the intercepted reply is corrupted. */
function interceptWorker(change: (response: RoomResponse) => RoomResponse) {
  const native = realWorker()
  const port = {
    onmessage: null as Worker['onmessage'],
    onerror: null as Worker['onerror'],
    postMessage: (request: RoomRequest) => native.postMessage(request),
    terminate: () => native.terminate(),
  }
  native.onmessage = (event: MessageEvent<RoomResponse | RoomWorkerStarted>) => {
    if ('type' in event.data) port.onmessage?.call(native, event)
    else port.onmessage?.call(native, { data: change(event.data) } as MessageEvent<RoomResponse>)
  }
  native.onerror = (event) => port.onerror?.call(native, event)
  return port as unknown as Worker
}

test('uma resposta com privado trocado é recusada inteira antes de avisar as execuções', async () => {
  let corrupt = false
  const client = await openLocalRoom(await roomConfig(SCENARIOS.turns2d.rules), {
    createWorker: () =>
      interceptWorker((response) => {
        if (corrupt && response.confirmations?.length === 2) {
          const changed = structuredClone(response)
          const first = changed.confirmations![0]!,
            second = changed.confirmations![1]!
          if (first.kind === 'state' && second.kind === 'state')
            Object.assign(second, {
              snapshot: { ...second.snapshot, privateState: first.snapshot.privateState },
            })
          return changed
        }
        return response
      }),
  })
  try {
    await client.join(1)
    await client.join(2)
    await client.start()
    const deliveries: [number, number] = [0, 0],
      reasons: string[] = []
    await client.subscribeConfirmations(
      1,
      () => deliveries[0]++,
      (reason) => reasons.push(reason),
    )
    await client.subscribeConfirmations(
      2,
      () => deliveries[1]++,
      (reason) => reasons.push(reason),
    )
    const before: [number, number] = [...deliveries]
    corrupt = true
    await expect(client.step()).rejects.toThrow()
    expect(client.closed).toBe(true)
    expect(deliveries).toEqual(before)
    expect(reasons).toEqual(['failed', 'failed'])
  } finally {
    await client.dispose()
  }
}, 30000)

test('assinaturas concorrentes compartilham um canal limitado e uma falha não atinge as outras', async () => {
  let opens = 0
  const client = await openLocalRoom(await roomConfig(SCENARIOS.turns2d.rules), {
    createWorker: () => {
      const worker = realWorker()
      const send = worker.postMessage.bind(worker)
      worker.postMessage = (request: RoomRequest) => {
        if (request.method === 'confirmations-open') opens++
        send(request)
      }
      return worker
    },
  })
  try {
    await client.join(1)
    await client.join(2)
    await client.start()
    const received = Array.from({ length: 16 }, () => 0),
      reasons: string[] = []
    const streams = await Promise.all(
      received.map((_, index) =>
        client.subscribeConfirmations(
          1,
          () => {
            received[index] = received[index]! + 1
          },
          (reason) => reasons.push(reason),
        ),
      ),
    )
    expect(opens).toBe(1)
    await expect(
      client.subscribeConfirmations(
        1,
        () => {},
        () => {},
      ),
    ).rejects.toThrow()
    await streams[0]!.close()
    await expect(
      client.subscribeConfirmations(
        1,
        () => {
          throw new Error('observador recusou')
        },
        (reason) => reasons.push(reason),
      ),
    ).rejects.toThrow()
    expect(reasons).toEqual(['observer'])
    await client.step()
    expect(received[0]).toBe(1)
    expect(received.slice(1).every((count) => count === 2)).toBe(true)
    expect(client.closed).toBe(false)
    for (const stream of streams) await stream.close()
    expect(reasons).toEqual(['observer'])
  } finally {
    await client.dispose()
  }
}, 30000)

test('o cliente captura a configuração antes de qualquer espera', async () => {
  const config = structuredClone(await roomConfig(SCENARIOS.cooperation2d.rules))
  const expectedSimulation = config.simulationId!
  const opening = openLocalRoom(config, { createWorker: realWorker })
  config.simulationId = crypto.randomUUID()
  config.kernel.hash = '0'.repeat(64)
  config.rules = null
  const client = await opening
  try {
    await client.join(1)
    await client.join(2)
    await client.start()
    const stream = await client.subscribeConfirmations(
      1,
      () => {},
      () => {},
    )
    expect(stream.initial.simulationId).toBe(expectedSimulation)
    expect(stream.initial.kernelHash).not.toBe(config.kernel.hash)
  } finally {
    await client.dispose()
  }
}, 30000)

test('75 efeitos chegam completos e o registro não acumula todo o histórico', async () => {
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
  const client = await openLocalRoom(await roomConfig(rules), { createWorker: realWorker })
  try {
    await client.join(1)
    await client.join(2)
    await client.start()
    const received: ConfirmedSnapshot[] = []
    await client.subscribeConfirmations(
      1,
      (snapshot) => received.push(snapshot),
      () => {},
    )
    received.length = 0 // A confirmação inicial já contém os efeitos do tick de abertura.
    await client.step(3)
    const effects = received.flatMap((snapshot) =>
      snapshot.effects.filter((effect) => effect.kind === 'score'),
    )
    expect(effects).toHaveLength(75)
    expect(new Set(effects.map((effect) => effect.effectId)).size).toBe(75)
    expect(received.at(-1)!.effects).toHaveLength(25)
  } finally {
    await client.dispose()
  }
}, 30000)

test('confirmações atrasadas não voltam à sala que já foi substituída', async () => {
  let previous: RoomResponse['confirmations'],
    previousSnapshot: RoomResponse['snapshot'] = null,
    inject = false
  const client = await openLocalRoom(await roomConfig(SCENARIOS.turns2d.rules), {
    createWorker: () =>
      interceptWorker((response) => {
        if (inject && previous && response.confirmations?.some((packet) => packet.kind === 'state'))
          return { ...response, snapshot: previousSnapshot ?? null, confirmations: previous }
        if (response.confirmations?.some((packet) => packet.kind === 'state')) {
          previous = structuredClone(response.confirmations)
          previousSnapshot = structuredClone(response.snapshot)
        }
        return response
      }),
  })
  try {
    await client.join(1)
    await client.join(2)
    await client.start()
    await client.subscribeConfirmations(
      1,
      () => {},
      () => {},
    )
    const old = structuredClone(previous)
    const oldSnapshot = structuredClone(previousSnapshot)
    if (!oldSnapshot)
      throw new Error('O Worker real não entregou a confirmação inicial da fixture.')
    await client.reset()
    await client.start()
    let calls = 0
    await client.subscribeConfirmations(
      1,
      () => calls++,
      () => {},
    )
    previous = old
    previousSnapshot = oldSnapshot
    const generation = client.snapshot!.stats.generation
    inject = true
    await client.step()
    expect(calls).toBe(1)
    expect(client.snapshot!.stats.generation).toBe(generation)
    expect(client.closed).toBe(false)
    inject = false
    await client.step()
    expect(calls).toBe(2)
  } finally {
    await client.dispose()
  }
}, 30000)
