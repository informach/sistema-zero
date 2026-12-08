import { describe, expect, spyOn, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import { roomConfig, SCENARIOS } from './__tests__/scenarios'
import { createRoomClock, MAX_CATCH_UP_TICKS } from './clock'
import { openLocalRoom } from './roomClient'
import { ROOM_KERNEL_SETUP_OPERATIONS, type RoomKernelEvent } from './roomDeadlines'
import type { RoomRequest, RoomResponse } from './roomProtocol'
import { LocalRoomError } from './types'

const realWorker = () =>
  new Worker(new URL('./room.worker.ts', import.meta.url).href, { type: 'module' })

/** Um Worker de mentira: responde ao que `respond` decidir; os outros pedidos ficam sem resposta. */
function fakeWorker(respond: (request: RoomRequest) => RoomResponse | null) {
  const fake = {
    terminated: false,
    onmessage: null as ((event: MessageEvent<RoomResponse>) => void) | null,
    onerror: null as ((event: ErrorEvent) => void) | null,
    postMessage(request: RoomRequest) {
      const response = respond(request)
      if (response)
        queueMicrotask(() => fake.onmessage?.({ data: response } as MessageEvent<RoomResponse>))
    },
    terminate() {
      fake.terminated = true
    },
  }
  return fake
}

/**
 * O Worker real da sala, com o transporte lento: a resposta de cada passo chega `delayMs` depois de
 * o kernel terminar. Registra o trabalho medido pelo calculador em cada passo de jogo.
 */
function slowTransportWorker(delayMs: number, stepWork: number[]) {
  const native = realWorker()
  const held = new Set<number>()
  const operations = new Map<number, string>()
  const port = {
    onmessage: null as Worker['onmessage'],
    onerror: null as Worker['onerror'],
    postMessage(request: RoomRequest) {
      if (request.method === 'step') held.add(request.id)
      native.postMessage(request)
    },
    terminate: () => native.terminate(),
  }
  native.onmessage = (event: MessageEvent<RoomResponse | RoomKernelEvent>) => {
    const data = event.data
    if ('type' in data) {
      if (data.type === 'room-kernel-started') operations.set(data.callId, data.operation)
      else if (!ROOM_KERNEL_SETUP_OPERATIONS.has(operations.get(data.callId) ?? ''))
        stepWork.push(data.durationMs)
      port.onmessage?.call(native, event)
    } else if (held.delete(data.id)) {
      setTimeout(() => port.onmessage?.call(native, event), delayMs)
    } else port.onmessage?.call(native, event)
  }
  native.onerror = (event) => port.onerror?.call(native, event)
  return port as unknown as Worker
}

describe('sala local no Worker', () => {
  test('a composição normal usa supervisão independente e espera a parada física ao descartar', async () => {
    const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules))
    try {
      for (const slot of [1, 2, 3, 4]) await client.join(slot)
      await client.start()
      await client.sendInput(1, { action: 'move', values: [1, 0] })
      await client.step(3)
      expect(client.snapshot?.stats.liveKernelInstances).toBe(5)
      expect(client.snapshot?.stats.players).toEqual([1, 2, 3, 4])
      expect(client.snapshot?.stats.tick).toBeGreaterThan(2)
    } finally {
      await client.dispose()
    }
    expect(client.closed).toBe(true)
    expect(client.snapshot?.stats.liveKernelInstances).toBe(0)
  }, 60_000)

  test('a página recebe só estatísticas e visões; dispose encerra o Worker', async () => {
    const client = await openLocalRoom(await roomConfig(SCENARIOS.turns2d.rules), {
      createWorker: realWorker,
    })
    try {
      for (const slot of [1, 2, 3]) await client.join(slot)
      await client.start()
      await client.step(5)
      const snapshot = client.snapshot!
      expect(snapshot.stats.status).toBe('running')
      expect(snapshot.stats.liveKernelInstances).toBe(4)
      expect(Object.keys(snapshot.views).sort()).toEqual(['1', '2', '3'])
      expect(snapshot.views[2]!.confirmed!.privateState.playerSlot).toBe(2)
      expect(
        /authoritativeFrame|checkpoint|privateStates|diagnostics|seed/.test(
          JSON.stringify(snapshot),
        ),
      ).toBe(false)
      // 'deal' é disparada pela fase, não pelo jogador: a sala recusa e continua.
      const refused = await client.sendAction(1, { action: 'deal' }).catch((reason) => reason)
      expect((refused as LocalRoomError).code).toBe('INVALID_INPUT')
      expect(client.snapshot!.stats.status).toBe('running')
      await client.step(2)
    } finally {
      await client.dispose()
    }
    expect(client.closed).toBe(true)
    await expect(client.step()).rejects.toBeInstanceOf(LocalRoomError)
  }, 60_000)

  test('o Worker direto não mede a página: transporte lento com o kernel rápido não derruba a sala', async () => {
    const stepWork: number[] = []
    const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
      createWorker: () => slowTransportWorker(limits.kernelDeadlineMs + 50, stepWork),
    })
    try {
      await client.join(1)
      await client.join(2)
      await client.start()
      await client.step(2)
      expect(client.closed).toBe(false)
      expect(client.snapshot!.stats.status).toBe('running')
      expect(client.snapshot!.stats.failure).toBeNull()
      // O kernel não estourou: só a entrega da resposta passou dos 100 ms.
      expect(stepWork.length).toBeGreaterThan(0)
      expect(Math.max(...stepWork)).toBeLessThan(limits.kernelDeadlineMs)
    } finally {
      await client.dispose()
    }
  }, 60_000)

  test('um passo que passa do prazo encerra o Worker e a sala fica parada, sem travar a página', async () => {
    let worker: ReturnType<typeof fakeWorker> | undefined
    const snapshot = {
      stats: { status: 'running', liveKernelInstances: 5, failure: null },
      views: {},
    } as unknown as RoomResponse extends { snapshot: infer S } ? S : never
    const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
      createWorker: () => {
        worker = fakeWorker((request) =>
          request.method === 'step' ? null : { id: request.id, ok: true, snapshot },
        )
        return worker as unknown as Worker
      },
      faultInjectionPageDeadlines: true,
    })
    const started = performance.now()
    const error = await client.step(1).catch((reason) => reason)
    expect(error).toBeInstanceOf(LocalRoomError)
    expect((error as LocalRoomError).code).toBe('FAILED')
    // Prazo externo do contrato, sem multiplicar pelo tamanho de um lote.
    expect(performance.now() - started).toBeLessThan(1_000)
    expect(worker!.terminated).toBe(true)
    expect(client.closed).toBe(true)
    expect(client.snapshot!.stats.status).toBe('failed')
    expect(client.snapshot!.stats.failure).toBe('RUNTIME_BUDGET_EXCEEDED')
    expect(client.snapshot!.stats.liveKernelInstances).toBe(0)
  })
})

test('uma sala que não abre não deixa o Worker vivo', async () => {
  let worker: ReturnType<typeof fakeWorker> | undefined
  const error = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: () => {
      worker = fakeWorker((request) => ({
        id: request.id,
        ok: false,
        error: { code: 'INVALID_INPUT', message: 'regras inválidas' },
        snapshot: null,
      }))
      return worker as unknown as Worker
    },
  }).catch((reason) => reason)
  expect(error).toBeInstanceOf(LocalRoomError)
  expect(worker!.terminated).toBe(true)
})

test('uma assinatura com erro não prende pedidos nem impede as demais assinaturas', async () => {
  const worker = fakeWorker((request) =>
    request.method === 'join' ? null : { id: request.id, ok: true, snapshot: null },
  )
  const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: () => worker as unknown as Worker,
  })
  const log = spyOn(console, 'error').mockImplementation(() => {})
  let delivered = 0
  const unsubscribe = client.subscribe(() => {
    throw new Error('assinatura defeituosa')
  })
  client.subscribe(() => delivered++)
  try {
    const pending = client.join(1)
    expect(() =>
      worker.onmessage?.({
        data: { id: 2, ok: true, snapshot: null },
      } as MessageEvent<RoomResponse>),
    ).not.toThrow()
    await pending
    expect(delivered).toBe(1)
    expect(log).toHaveBeenCalledTimes(1)
  } finally {
    unsubscribe()
    await client.dispose()
    log.mockRestore()
  }
})

test.each([1, 5, 30])('um lote de %s ticks não amplia o prazo do tick bloqueado', async (ticks) => {
  let worker: ReturnType<typeof fakeWorker> | undefined
  const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: () => {
      worker = fakeWorker((request) =>
        request.method === 'step' ? null : { id: request.id, ok: true, snapshot: null },
      )
      return worker as unknown as Worker
    },
    faultInjectionPageDeadlines: true,
  })
  const pending = client.step(ticks).catch((error: unknown) => error)
  try {
    await new Promise((done) => setTimeout(done, limits.kernelDeadlineMs + 25))
    expect(client.closed).toBe(true)
    expect(worker!.terminated).toBe(true)
    expect(await pending).toBeInstanceOf(LocalRoomError)
  } finally {
    await client.dispose()
  }
})

test('sem a injeção de falhas, o Worker direto segue a regra de produção: a parede só pega o transporte perdido', async () => {
  let worker: ReturnType<typeof fakeWorker> | undefined
  const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: () => {
      worker = fakeWorker((request) =>
        request.method === 'step' ? null : { id: request.id, ok: true, snapshot: null },
      )
      return worker as unknown as Worker
    },
  })
  let settled = false
  const pending = client.step().finally(() => {
    settled = true
  })
  void pending.catch(() => {})
  try {
    await new Promise((done) => setTimeout(done, limits.kernelDeadlineMs + 25))
    expect(settled).toBe(false)
    expect(client.closed).toBe(false)
    expect(worker!.terminated).toBe(false)
  } finally {
    await client.dispose()
  }
  expect(await pending.catch((error: unknown) => error)).toBeInstanceOf(LocalRoomError)
})

test('um reset cancela os ticks ainda não enviados do lote anterior', async () => {
  const requests: RoomRequest[] = []
  const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: () =>
      fakeWorker((request) => {
        requests.push(request)
        return { id: request.id, ok: true, snapshot: null }
      }) as unknown as Worker,
  })
  try {
    const pending = client.step(5)
    await Promise.resolve()
    await client.reset()
    await pending
    expect(
      requests.filter((request) => request.method === 'step').map((request) => request.ticks),
    ).toEqual([1])
  } finally {
    await client.dispose()
  }
})

test.each([
  0,
  -1,
  31,
  1.5,
  Number.NaN,
  Number.POSITIVE_INFINITY,
])('recusa lote inválido %s sem encerrar o Worker', async (ticks) => {
  const client = await openLocalRoom(await roomConfig(SCENARIOS.cooperation2d.rules), {
    createWorker: () =>
      fakeWorker((request) => ({ id: request.id, ok: true, snapshot: null })) as unknown as Worker,
  })
  try {
    await expect(client.step(ticks)).rejects.toMatchObject({ code: 'INVALID_INPUT' })
    expect(client.closed).toBe(false)
  } finally {
    await client.dispose()
  }
})

describe('relógio da sala local', () => {
  function harness(stepImpl?: (ticks: number) => Promise<void>) {
    let time = 0
    let pending: (() => void) | null = null
    const steps: number[] = []
    const clock = createRoomClock({
      now: () => time,
      schedule: (callback) => {
        pending = callback
        return 1
      },
      cancel: () => {
        pending = null
      },
      step: stepImpl ?? (async (ticks) => void steps.push(ticks)),
    })
    const advance = async (ms: number) => {
      time += ms
      const callback = pending
      pending = null
      callback?.()
      await Promise.resolve()
      await Promise.resolve()
    }
    return { clock, steps, advance }
  }

  test('30 ticks por segundo, com recuperação limitada depois de um atraso', async () => {
    const { clock, steps, advance } = harness()
    clock.start()
    await advance(0)
    await advance(100) // 3 ticks
    await advance(5_000) // atraso grande: recupera no máximo 5
    await advance(34)
    expect(steps).toEqual([3, MAX_CATCH_UP_TICKS, 1])
    clock.stop()
    await advance(1_000)
    expect(steps).toEqual([3, MAX_CATCH_UP_TICKS, 1])
  })

  test('um passo nunca começa antes do anterior terminar; erro para o relógio', async () => {
    let release!: () => void
    let calls = 0
    const { clock, advance } = harness(() => {
      calls++
      if (calls === 1) return new Promise<void>((resolve) => (release = resolve))
      return Promise.reject(new Error('quebrou'))
    })
    clock.start()
    await advance(100)
    await advance(100)
    expect(calls).toBe(1) // o primeiro ainda não terminou
    release()
    await advance(0)
    await advance(100)
    expect(calls).toBe(2)
    await advance(0)
    expect(clock.running).toBe(false)
  })
})
