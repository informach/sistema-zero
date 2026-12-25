import { afterEach, describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import type { KernelFrame, KernelSeed } from '@sistemazero/core/multiplayer'
import race2d from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { RoomKernelError } from '../../src/domain/ports/room-kernel.port'
import { loadCommittedKernel } from '../../src/infrastructure/simulation/committed-kernel'
import {
  type KernelPoolEvent,
  KernelProcessPool,
  kernelProcessEnvironment,
} from '../../src/infrastructure/simulation/process-pool'
import {
  KERNEL_CONTROL_DEADLINE_MS,
  STEP_OVERRUN_LIMIT,
} from '../../src/infrastructure/simulation/watchdog'

const SEED: KernelSeed = { public: [1, 2, 3, 4], private: [5, 6, 7, 8, 9, 10, 11, 12] }
const fixture = (name: string) => resolve(import.meta.dir, `../fixtures/kernel-${name}-process.ts`)
const empty = (tick: number): KernelFrame => ({
  version: 1,
  tick,
  hostSlot: 1,
  inputs: [],
  commands: [],
  events: [],
})

let pools: KernelProcessPool[] = []
async function pool(
  options: {
    entry?: string
    events?: KernelPoolEvent[]
    maxRooms?: number
    maxProcesses?: number
  } = {},
) {
  const kernel = await loadCommittedKernel()
  const created = new KernelProcessPool({
    kernelPath: kernel.path,
    kernelHash: kernel.hash,
    entry: options.entry,
    maxRoomsPerProcess: options.maxRooms,
    maxProcesses: options.maxProcesses,
    onEvent: (event) => options.events?.push(event),
  })
  pools.push(created)
  return created
}
const open = (factory: ReturnType<KernelProcessPool['forRoom']>) =>
  factory.open({
    rules: race2d,
    seed: SEED,
    simulationId: crypto.randomUUID(),
    players: [1, 2],
    hostSlot: 1,
  })

async function codeOf(operation: Promise<unknown>): Promise<string> {
  try {
    await operation
  } catch (error) {
    if (error instanceof RoomKernelError) return error.code
    throw error
  }
  throw new Error('O kernel aceitou uma operação que deveria recusar.')
}

afterEach(async () => {
  await Promise.all(pools.map((item) => item.dispose()))
  pools = []
})

describe('pool de processos do kernel', () => {
  test('abre, anda e descarta a rodada num processo próprio, com o kernel versionado', async () => {
    const kernels = await pool()
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    const first = await room.step(empty(room.state.tick + 1))
    const second = await room.step(empty(first.tick + 1))
    expect(second.tick).toBe(first.tick + 1)
    expect([...second.privateStates.keys()].sort()).toEqual([1, 2])
    expect(second.publicHash).toMatch(/^[a-f0-9]{64}$/)
    expect(kernels.stats()).toMatchObject({ processes: 1, rooms: 1 })
    await room.dispose()
    expect(kernels.stats().rooms).toBe(0)
  }, 30_000)

  test('o processo nasce sem as variáveis do serviço', () => {
    const env = kernelProcessEnvironment({
      MP_DATABASE_URL: 'postgres://segredo',
      INTERNAL_API_TOKEN: 'token-interno-de-teste',
      PATH: '/usr/bin',
      HOME: '/home/servico',
    })
    expect(Object.keys(env).filter((key) => key !== 'SystemRoot' && key !== 'WINDIR')).toEqual([
      'NODE_ENV',
    ])
    expect(JSON.stringify(env)).not.toContain('segredo')
  })

  test('teto de salas por processo; com todos os processos abertos, a seguinte é recusada', async () => {
    const kernels = await pool({ maxRooms: 2, maxProcesses: 2 })
    const rooms = await Promise.all(
      [1, 2, 3].map(() => open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))),
    )
    expect(kernels.stats()).toMatchObject({ processes: 2, rooms: 3 })
    expect([...kernels.stats().roomsPerProcess].sort()).toEqual([1, 2])
    rooms.push(await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 })))
    expect(
      await codeOf(open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))),
    ).toBe('CAPACITY_REACHED')
    for (const room of rooms) await room.dispose()
  }, 30_000)

  test('MP-58: as salas se espalham pelos processos antes de dividir a fila de um deles', async () => {
    const kernels = await pool({ maxProcesses: 4 })
    const rooms = []
    for (let n = 0; n < 6; n++)
      rooms.push(await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 })))
    // Seis salas em quatro processos: 2, 2, 1, 1 (nunca seis na fila de um só).
    expect(kernels.stats().processes).toBe(4)
    expect([...kernels.stats().roomsPerProcess].sort()).toEqual([1, 1, 2, 2])
    // Um processo que esvaziou recebe a próxima antes de qualquer outro dividir a fila.
    await rooms.shift()!.dispose()
    await rooms.shift()!.dispose()
    rooms.push(await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 })))
    expect(Math.max(...kernels.stats().roomsPerProcess)).toBe(2)
    expect(kernels.stats().processes).toBe(4)
    for (const room of rooms) await room.dispose()
  }, 60_000)

  test('uma chamada em voo por sala: a segunda simultânea é recusada', async () => {
    const kernels = await pool()
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    const tick = room.state.tick + 1
    const first = room.step(empty(tick))
    expect(await codeOf(room.step(empty(tick)))).toBe('RUNTIME_BUDGET_EXCEEDED')
    await first
    await room.dispose()
  }, 30_000)

  test('descartar com um passo em voo espera o passo e tira a sessão do processo', async () => {
    const kernel = await loadCommittedKernel()
    const kernels = new KernelProcessPool({
      kernelPath: kernel.path,
      kernelHash: kernel.hash,
      maxProcesses: 1,
    })
    pools.push(kernels)
    // Mais ciclos que as oito sessões do processo: uma sessão esquecida lotaria o processo.
    for (let cycle = 0; cycle < 12; cycle++) {
      const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
      const step = room.step(empty(room.state.tick + 1)).catch(() => null)
      await room.dispose()
      await step
    }
    expect(kernels.stats()).toMatchObject({ processes: 1, rooms: 0 })
    const after = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    await after.dispose()
  }, 60_000)

  test('frame fora do formato é recusado e a sessão sai do processo', async () => {
    const kernel = await loadCommittedKernel()
    const kernels = new KernelProcessPool({
      kernelPath: kernel.path,
      kernelHash: kernel.hash,
      maxProcesses: 1,
    })
    pools.push(kernels)
    // Mais ciclos que as oito sessões do processo: uma sessão esquecida lotaria o processo.
    for (let cycle = 0; cycle < 12; cycle++) {
      const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
      expect(await codeOf(room.step({ ...empty(1), tick: -5 } as KernelFrame))).toBe(
        'RULES_INVALID',
      )
      expect(kernels.stats().rooms).toBe(0)
    }
    const after = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    await after.dispose()
  }, 60_000)

  test('pedido que não cabe no quadro falha sem derrubar o processo e tira a sessão dele', async () => {
    const kernel = await loadCommittedKernel()
    const kernels = new KernelProcessPool({
      kernelPath: kernel.path,
      kernelHash: kernel.hash,
      maxProcesses: 1,
    })
    pools.push(kernels)
    for (let cycle = 0; cycle < 12; cycle++) {
      const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
      const huge = { ...empty(room.state.tick + 1), padding: 'x'.repeat(600_000) }
      expect(await codeOf(room.step(huge as unknown as KernelFrame))).toBe('RULES_BUDGET_EXCEEDED')
      expect(kernels.stats()).toMatchObject({ processes: 1, rooms: 0 })
    }
    const after = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    await after.dispose()
  }, 60_000)

  test('trabalho acima de 100 ms repetido acaba a sala pelo orçamento; o primeiro estouro não', async () => {
    const events: KernelPoolEvent[] = []
    const kernels = await pool({ entry: fixture('slow'), events })
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    for (let overrun = 1; overrun < STEP_OVERRUN_LIMIT; overrun++)
      await room.step(empty(room.state.tick + 1))
    expect(events.filter((event) => event.type === 'work-overrun')).toHaveLength(
      STEP_OVERRUN_LIMIT - 1,
    )
    expect(kernels.stats().rooms).toBe(1)
    expect(await codeOf(room.step(empty(room.state.tick + 1)))).toBe('RUNTIME_BUDGET_EXCEEDED')
    expect(events.find((event) => event.type === 'work-exceeded')).toMatchObject({
      stepMs: 150,
      overruns: STEP_OVERRUN_LIMIT,
    })
    expect(kernels.stats().rooms).toBe(0)
  }, 30_000)

  test('uma pausa isolada de 400 ms num passo não acaba a sala (QA 48363656675)', async () => {
    const events: KernelPoolEvent[] = []
    const kernels = await pool({ entry: fixture('pause'), events })
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    for (let step = 0; step < 10; step++) await room.step(empty(room.state.tick + 1))
    expect(events.filter((event) => event.type === 'work-exceeded')).toEqual([])
    expect(events.filter((event) => event.type === 'work-overrun')).toHaveLength(1)
    expect(kernels.stats().rooms).toBe(1)
    await room.dispose()
  }, 30_000)

  test('checkpoint lento é preparação: não vira estouro do passo nem acaba a sala', async () => {
    const events: KernelPoolEvent[] = []
    const kernels = await pool({ entry: fixture('slow-checkpoint'), events })
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    // Três checkpoints de 1 500 ms (acima do teto do passo) entre passos normais.
    for (let round = 0; round < 3; round++) {
      await room.step(empty(room.state.tick + 1))
      expect((await room.checkpoint()).byteLength).toBeGreaterThan(0)
    }
    await room.step(empty(room.state.tick + 1))
    expect(events.filter((event) => event.type === 'work-exceeded')).toEqual([])
    expect(events.filter((event) => event.type === 'work-overrun')).toEqual([])
    expect(kernels.stats().rooms).toBe(1)
    await room.dispose()
  }, 30_000)

  test('um passo só acima do teto acaba a sala na hora', async () => {
    const events: KernelPoolEvent[] = []
    const kernels = await pool({ entry: fixture('ceiling'), events })
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    expect(await codeOf(room.step(empty(room.state.tick + 1)))).toBe('RUNTIME_BUDGET_EXCEEDED')
    expect(events.find((event) => event.type === 'work-exceeded')).toMatchObject({
      stepMs: 1_500,
      overruns: 0,
    })
    expect(kernels.stats().rooms).toBe(0)
  }, 30_000)

  test('processo travado é morto: a sala travada acaba por orçamento e é a culpada, a vizinha perde o processo e é avisada como vizinha', async () => {
    const events: KernelPoolEvent[] = []
    // As duas no MESMO processo (um processo só): a vizinha divide a fila da travada.
    const kernels = await pool({ entry: fixture('hang'), events, maxProcesses: 1 })
    const stuckFactory = kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 })
    const neighbourFactory = kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 })
    const lost: string[] = []
    // MP-18: o aviso diz quem estava em voo (a culpada) e quem só dividia o processo (a vizinha).
    const verdicts: string[] = []
    neighbourFactory.onLost((code, culprit) => {
      lost.push(code)
      verdicts.push(`vizinha:${code}:${culprit}`)
    })
    stuckFactory.onLost((code, culprit) => verdicts.push(`travada:${code}:${culprit}`))
    const stuck = await open(stuckFactory)
    const neighbour = await open(neighbourFactory)
    const started = performance.now()
    const stuckStep = codeOf(stuck.step(empty(stuck.state.tick + 1)))
    const neighbourStep = codeOf(neighbour.step(empty(neighbour.state.tick + 1)))
    expect(await stuckStep).toBe('RUNTIME_BUDGET_EXCEEDED')
    expect(await neighbourStep).toBe('SERVICE_UNAVAILABLE')
    // Parou pelo prazo de parede do passo, não antes (pausa) nem muito depois.
    expect(performance.now() - started).toBeGreaterThanOrEqual(KERNEL_CONTROL_DEADLINE_MS - 50)
    expect(events.filter((event) => event.type === 'process-lost')).toEqual([
      { type: 'process-lost', process: 1, reason: 'hung' },
    ])
    expect(lost).toEqual(['SERVICE_UNAVAILABLE'])
    expect(verdicts.sort()).toEqual([
      'travada:RUNTIME_BUDGET_EXCEEDED:true',
      'vizinha:SERVICE_UNAVAILABLE:false',
    ])
    expect(kernels.stats().processes).toBe(0)
    // A próxima sala abre num processo novo.
    const next = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    expect(kernels.stats().processes).toBe(1)
    await next.dispose()
  }, 30_000)

  test('resposta fora do pedido em voo derruba o processo', async () => {
    const events: KernelPoolEvent[] = []
    const kernels = await pool({ entry: fixture('garbage'), events })
    const room = await open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))
    expect(await codeOf(room.step(empty(room.state.tick + 1)))).toBe('SERVICE_UNAVAILABLE')
    expect(
      events.some((event) => event.type === 'process-lost' && event.reason === 'protocol'),
    ).toBe(true)
  }, 30_000)

  test('kernel com outro hash: o processo não sobe e nenhuma sala abre', async () => {
    const kernel = await loadCommittedKernel()
    const events: KernelPoolEvent[] = []
    const kernels = new KernelProcessPool({
      kernelPath: kernel.path,
      kernelHash: 'f'.repeat(64),
      onEvent: (event) => events.push(event),
    })
    pools.push(kernels)
    expect(
      await codeOf(open(kernels.forRoom({ roomId: crypto.randomUUID(), generation: 1 }))),
    ).toBe('SERVICE_UNAVAILABLE')
    expect(events.some((event) => event.type === 'process-lost' && event.reason === 'exited')).toBe(
      true,
    )
  }, 30_000)
})
