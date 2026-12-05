import type { KernelFrame, KernelInit } from '@sistemazero/core/multiplayer'
import { createPublicPrediction } from '../src/prediction'
import { createSimulation } from '../src/session'

export interface ReplayPlan {
  init: KernelInit
  frames: KernelFrame[]
  checkpoints: number[]
  tickFuel: number
  setupFuel: number
  memoryBytes: number
  prediction: boolean
}
export interface ParityTrace {
  runtimeVersion?: string
  elapsedMs: number
  hashes: string[]
  checkpointHashes: string[]
  tickP95Ms: number
  ticks: number
  predictionHashes: string[]
  predictionTickP95Ms: number | null
}
export async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
}
export async function replay(plan: ReplayPlan, kernel: Uint8Array): Promise<ParityTrace> {
  const started = performance.now()
  const config = {
    rules: JSON.parse(plan.init.rules),
    kernelBytes: kernel,
    kernelHash: plan.init.kernelHash,
    simulationId: plan.init.simulationId,
    seed: plan.init.seed,
    players: plan.init.players,
    hostSlot: plan.init.hostSlot,
  }
  let session = await createSimulation(config)
  const createPredictor = () =>
    createPublicPrediction({
      rules: config.rules,
      kernelBytes: kernel,
      kernelHash: config.kernelHash,
      playerSlot: 1,
      seatEpoch: 1,
      snapshot: session.state,
    })
  let predictor = plan.prediction ? await createPredictor() : undefined
  const hashes: string[] = [],
    predictionHashes: string[] = [],
    checkpointHashes: string[] = [],
    timings: number[] = [],
    predictionTimings: number[] = []
  try {
    for (const frame of plan.frames) {
      const start = performance.now()
      const result = session.stepFrame(frame)
      timings.push(performance.now() - start)
      if (predictor) {
        const predictionStart = performance.now()
        predictor.step({
          tick: frame.tick,
          input: frame.inputs.find((i) => i.playerSlot === 1) ?? null,
        })
        predictionTimings.push(performance.now() - predictionStart)
      }
      // Includes private state, outcomes, diagnostics and all effect IDs, not only positions.
      const [authorityHash, predictionHash] = await Promise.all([
        sha256(result.authoritativeFrame),
        predictor ? sha256(predictor.readRenderBytes()) : undefined,
      ])
      hashes.push(authorityHash)
      if (predictionHash) predictionHashes.push(predictionHash)
      if (predictor && frame.tick % 15 === 0) predictor.accept(session.state)
      if (frame.tick % 1000 === 0) console.log(`multiplayer-parity: ${frame.tick}`)
      if (plan.checkpoints.includes(frame.tick)) {
        const bytes = session.checkpoint()
        checkpointHashes.push(await sha256(bytes))
        const replacement = await createSimulation(config)
        try {
          replacement.restore(bytes)
        } catch (error) {
          replacement.dispose()
          throw error
        }
        session.dispose()
        session = replacement
        predictor?.dispose()
        predictor = plan.prediction ? await createPredictor() : undefined
      }
    }
    checkpointHashes.push(await sha256(session.checkpoint()))
    timings.sort((a, b) => a - b)
    predictionTimings.sort((a, b) => a - b)
    return {
      elapsedMs: performance.now() - started,
      hashes,
      checkpointHashes,
      ticks: hashes.length,
      tickP95Ms: timings[Math.floor(timings.length * 0.95)] ?? 0,
      predictionHashes,
      predictionTickP95Ms: predictionTimings[Math.floor(predictionTimings.length * 0.95)] ?? null,
    }
  } finally {
    session.dispose()
    predictor?.dispose()
  }
}
if ('window' in globalThis) {
  Object.assign(globalThis, {
    multiplayerReplay: async () => {
      const [plan, bytes] = await Promise.all([
        fetch('/plan.json').then((r) => r.json()) as Promise<ReplayPlan>,
        fetch('/kernel.wasm').then((r) => r.arrayBuffer()),
      ])
      return replay(plan, new Uint8Array(bytes))
    },
  })
}
