import type { KernelSeed, PlayerSlot } from '@sistemazero/core/multiplayer'
import { createSimulation, type SimulationSession } from '@sistemazero/multiplayer-sim/session'
import {
  chunks,
  encodeFrame,
  FrameReader,
  KernelRequestSchema,
  MAX_REPLY_FRAME_BYTES,
  MAX_REQUEST_FRAME_BYTES,
} from '../../src/infrastructure/simulation/ipc-protocol'
import { KERNEL_SETUP_OPERATIONS } from '../../src/infrastructure/simulation/watchdog'

/**
 * Processo de kernel DE TESTE para os prazos do pool: abre a sala com o kernel real e, no passo,
 * ou trava (laço sem fim, como um WASM preso) ou responde com um trabalho medido inventado:
 * `slow` diz 150 ms em todo passo; `pause` diz 400 ms só no primeiro passo (a pausa isolada do
 * WebKit em 09/12) e 2 ms nos outros; `ceiling` diz 1 500 ms no primeiro passo.
 * Só o teste do pool o usa; a produção roda `kernel-process.ts`.
 */
export async function runFixtureChild(
  mode: 'hang' | 'slow' | 'pause' | 'ceiling' | 'garbage' | 'slow-checkpoint' | 'checkpoint-wait',
) {
  let steps = 0
  const [kernelPath, kernelHash] = process.argv.slice(2)
  const kernelBytes = new Uint8Array(await Bun.file(kernelPath as string).arrayBuffer())
  const sims = new Map<string, SimulationSession>()
  const writer = Bun.stdout.writer()
  const decoder = new TextDecoder()
  const reader = new FrameReader(MAX_REQUEST_FRAME_BYTES)
  for await (const chunk of chunks(Bun.stdin.stream())) {
    for (const raw of reader.push(chunk)) {
      const request = KernelRequestSchema.parse(raw)
      const base = { v: 1, seq: request.seq, room: request.room, generation: request.generation }
      if (request.op === 'open') {
        const sim = await createSimulation({
          rules: request.payload.rules,
          kernelHash: kernelHash as string,
          kernelBytes,
          seed: request.payload.seed as KernelSeed,
          simulationId: request.payload.simulationId,
          players: request.payload.players as PlayerSlot[],
          hostSlot: request.payload.hostSlot as PlayerSlot,
        })
        sims.set(request.room, sim)
        writer.write(
          encodeFrame(
            {
              ...base,
              ok: true,
              work: { setupMs: 1, stepMs: 0 },
              result: { publicState: JSON.stringify(sim.state) },
            },
            MAX_REPLY_FRAME_BYTES,
          ),
        )
      } else if (request.op === 'step') {
        if (mode === 'hang') while (true) {}
        if (mode === 'garbage') {
          writer.write(
            encodeFrame({ ...base, seq: request.seq + 7, ok: true }, MAX_REPLY_FRAME_BYTES),
          )
          writer.flush()
          continue
        }
        const result = sims.get(request.room)!.stepFrame(request.payload.frame)
        steps++
        const stepMs =
          mode === 'slow'
            ? 150
            : steps > 1 || mode === 'slow-checkpoint' || mode === 'checkpoint-wait'
              ? 2
              : mode === 'pause'
                ? 400
                : 1_500
        writer.write(
          encodeFrame(
            {
              ...base,
              ok: true,
              work: { setupMs: 0, stepMs },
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
            },
            MAX_REPLY_FRAME_BYTES,
          ),
        )
      } else if (request.op === 'checkpoint') {
        // Falha controlada: a captura real demora, antes de entrar na fila de persistência.
        if (mode === 'checkpoint-wait') await Bun.sleep(500)
        // `slow-checkpoint`: o checkpoint de verdade, medido em 1 500 ms (acima do teto do passo),
        // na categoria que o processo de produção usaria (`KERNEL_SETUP_OPERATIONS`).
        const checkpoint = sims.get(request.room)!.checkpoint()
        const measured = mode === 'slow-checkpoint' ? 1_500 : 1
        const setup = KERNEL_SETUP_OPERATIONS.has('sz_checkpoint')
        writer.write(
          encodeFrame(
            {
              ...base,
              ok: true,
              work: { setupMs: setup ? measured : 0, stepMs: setup ? 0 : measured },
              result: { checkpoint: Buffer.from(checkpoint).toString('base64') },
            },
            MAX_REPLY_FRAME_BYTES,
          ),
        )
      } else {
        sims.get(request.room)?.dispose()
        sims.delete(request.room)
        writer.write(
          encodeFrame(
            { ...base, ok: true, work: { setupMs: 0, stepMs: 0 }, result: null },
            MAX_REPLY_FRAME_BYTES,
          ),
        )
      }
      writer.flush()
    }
  }
}
