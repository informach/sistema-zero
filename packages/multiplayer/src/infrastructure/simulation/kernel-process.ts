import { createHash } from 'node:crypto'
import type { KernelSeed, PlayerSlot } from '@sistemazero/core/multiplayer'
import {
  createSimulation,
  SimulationError,
  type SimulationSession,
} from '@sistemazero/multiplayer-sim/session'
import {
  chunks,
  encodeFrame,
  FrameReader,
  IPC_VERSION,
  type KernelReply,
  type KernelRequest,
  KernelRequestSchema,
  MAX_REPLY_FRAME_BYTES,
  MAX_REQUEST_FRAME_BYTES,
  MAX_ROOMS_PER_PROCESS,
} from './ipc-protocol'
import { KERNEL_SETUP_OPERATIONS } from './watchdog'

/**
 * Processo do kernel autoritativo. Não carrega código de aluno nem renderizador: só o kernel
 * qualificado, conferido pelo hash antes de compilar, e as regras que o serviço manda. Lê pedidos
 * do stdin e responde no stdout, um de cada vez; qualquer quadro fora do protocolo encerra o
 * processo (o serviço trata como perda do processo).
 */
const [kernelPath, expectedHash] = process.argv.slice(2)
if (!kernelPath || !expectedHash || !/^[a-f0-9]{64}$/.test(expectedHash)) process.exit(2)
const kernelBytes = new Uint8Array(await Bun.file(kernelPath).arrayBuffer())
if (createHash('sha256').update(kernelBytes).digest('hex') !== expectedHash) process.exit(3)

const sims = new Map<string, SimulationSession>()
const writer = Bun.stdout.writer()
const decoder = new TextDecoder()

let work: { setupMs: number; stepMs: number; stepCpuMs?: number } = { setupMs: 0, stepMs: 0 }
const observer = {
  begin(operation: string) {
    return (durationMs: number) => {
      if (KERNEL_SETUP_OPERATIONS.has(operation)) work.setupMs = Math.max(work.setupMs, durationMs)
      else work.stepMs = Math.max(work.stepMs, durationMs)
    }
  },
}

function reply(
  request: KernelRequest,
  body: { ok: true; result: unknown } | { ok: false; code: string },
) {
  const message: KernelReply = {
    v: IPC_VERSION,
    seq: request.seq,
    room: request.room,
    generation: request.generation,
    work,
    ...body,
  } as KernelReply
  writer.write(encodeFrame(message, MAX_REPLY_FRAME_BYTES))
  writer.flush()
}

async function handle(request: KernelRequest) {
  work = { setupMs: 0, stepMs: 0 }
  try {
    if (request.op === 'open' || request.op === 'restore') {
      if (sims.has(request.room)) return reply(request, { ok: false, code: 'PROTOCOL_MISMATCH' })
      if (sims.size >= MAX_ROOMS_PER_PROCESS)
        return reply(request, { ok: false, code: 'CAPACITY_REACHED' })
      // Um kernel diferente do qualificado deste processo é recusado antes de qualquer chamada.
      if (request.payload.kernelHash !== expectedHash)
        return reply(request, { ok: false, code: 'PROTOCOL_MISMATCH' })
      const sim = await createSimulation(
        {
          rules: request.payload.rules,
          kernelHash: expectedHash,
          kernelBytes,
          seed: request.payload.seed as KernelSeed,
          simulationId: request.payload.simulationId,
          players: request.payload.players as PlayerSlot[],
          hostSlot: request.payload.hostSlot as PlayerSlot,
        },
        observer,
      )
      if (request.op === 'restore') {
        // O kernel autentica o checkpoint (sala, regras, kernel e semente privada) antes de
        // substituir o mundo; recusado, a sessão nem chega a existir.
        try {
          sim.restore(new Uint8Array(Buffer.from(request.payload.checkpoint, 'base64')))
        } catch (error) {
          sim.dispose()
          throw error
        }
      }
      sims.set(request.room, sim)
      return reply(request, { ok: true, result: { publicState: JSON.stringify(sim.state) } })
    }
    const sim = sims.get(request.room)
    if (request.op === 'dispose') {
      sims.delete(request.room)
      sim?.dispose()
      return reply(request, { ok: true, result: null })
    }
    if (!sim) return reply(request, { ok: false, code: 'STALE_GENERATION' })
    if (request.op === 'checkpoint') {
      const bytes = sim.checkpoint()
      return reply(request, {
        ok: true,
        result: { checkpoint: Buffer.from(bytes).toString('base64') },
      })
    }
    const cpu = process.cpuUsage()
    const result = sim.stepFrame(request.payload.frame)
    const spent = process.cpuUsage(cpu)
    work.stepCpuMs = (spent.user + spent.system) / 1000
    return reply(request, {
      ok: true,
      result: {
        tick: result.tick,
        publicState: decoder.decode(result.publicState),
        privateStates: [...result.privateStates].map(([slot, bytes]) => [
          slot,
          decoder.decode(bytes),
        ]),
        effects: result.effects,
        outcomes: result.outcomes,
        eventOutcomes: result.eventOutcomes,
        diagnostics: result.diagnostics,
        publicHash: result.publicHash,
      },
    })
  } catch (error) {
    const code = error instanceof SimulationError ? error.code : 'SERVICE_UNAVAILABLE'
    // Sessão aposentada pelo kernel (orçamento ou protocolo) não serve mais a sala.
    const sim = sims.get(request.room)
    if (sim?.disposed) sims.delete(request.room)
    return reply(request, { ok: false, code })
  }
}

const reader = new FrameReader(MAX_REQUEST_FRAME_BYTES)
for await (const chunk of chunks(Bun.stdin.stream())) {
  let frames: unknown[]
  try {
    frames = reader.push(chunk)
  } catch {
    process.exit(4)
  }
  for (const frame of frames) {
    const parsed = KernelRequestSchema.safeParse(frame)
    if (!parsed.success) process.exit(4)
    await handle(parsed.data)
  }
}
for (const sim of sims.values()) sim.dispose()
process.exit(0)
