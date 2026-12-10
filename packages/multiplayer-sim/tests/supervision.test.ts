import { expect, test } from 'bun:test'
import {
  captureKernelSupervision,
  type KernelSupervision,
  runKernelInvocation,
} from '../src/kernelSupervision'
import { createPublicPrediction } from '../src/prediction'
import { createSimulation } from '../src/session'
import { load2dFixture, replay2dFrame } from './fixtures/replay-2d'

function observer() {
  const operations: string[] = []
  const durations: number[] = []
  let active = 0
  const supervision: KernelSupervision = {
    begin(operation) {
      expect(active).toBe(0)
      active++
      operations.push(operation)
      return (duration) => {
        expect(active).toBe(1)
        active--
        expect(Number.isFinite(duration) && duration >= 0).toBe(true)
        durations.push(duration)
      }
    },
  }
  return { supervision, operations, durations, active: () => active }
}
test('observation preserves return identity and balances an invocation that throws', () => {
  const r = observer(),
    value = { owned: true },
    failure = Error('original')
  expect(runKernelInvocation(r.supervision, 'value', () => value)).toBe(value)
  expect(() =>
    runKernelInvocation(r.supervision, 'failure', () => {
      throw failure
    }),
  ).toThrow(failure)
  expect(r.operations).toEqual(['value', 'failure'])
  expect(r.active()).toBe(0)
  expect(r.durations).toHaveLength(2)
})
test('the host observer is captured before later asynchronous preparation', () => {
  const r = observer()
  const captured = captureKernelSupervision(r.supervision)
  const mutable = { ...r.supervision }
  const pinned = captureKernelSupervision(mutable)
  mutable.begin = () => {
    throw Error('replacement')
  }
  expect(runKernelInvocation(pinned, 'pinned', () => 7)).toBe(7)
  expect(runKernelInvocation(captured, 'captured', () => 8)).toBe(8)
  expect(r.operations).toEqual(['pinned', 'captured'])
})
test('real authority and prediction ABI calls are observed without changing replay or bytes', async () => {
  const config = await load2dFixture()
  const r = observer()
  const plain = await createSimulation(config),
    tracked = await createSimulation(config, r.supervision)
  try {
    for (let tick = 1; tick <= 20; tick++)
      expect(tracked.stepFrame(replay2dFrame(tick))).toEqual(plain.stepFrame(replay2dFrame(tick)))
    expect(tracked.readPrivateState(1)).toEqual(plain.readPrivateState(1))
    const checkpoint = tracked.checkpoint()
    tracked.restore(checkpoint)
    expect(tracked.checkpoint()).toEqual(plain.checkpoint())
    const predictionConfig = {
      rules: config.rules,
      kernelBytes: config.kernelBytes,
      kernelHash: config.kernelHash,
      playerSlot: 1 as const,
      seatEpoch: 1,
      snapshot: tracked.state,
    }
    const a = await createPublicPrediction(predictionConfig),
      b = await createPublicPrediction(predictionConfig, r.supervision)
    try {
      expect(b.readRenderBytes()).toEqual(a.readRenderBytes())
      expect(b.accept(tracked.state)).toEqual(a.accept(plain.state))
    } finally {
      a.dispose()
      b.dispose()
    }
  } finally {
    plain.dispose()
    tracked.dispose()
  }
  expect(r.active()).toBe(0)
  expect(r.operations).toHaveLength(r.durations.length)
  for (const operation of [
    'sz_abi_check',
    'sz_init',
    'sz_step',
    'sz_export_state',
    'sz_checkpoint',
    'sz_restore',
    'sz_prediction_init',
    'sz_prediction_accept',
    'sz_dispose',
  ])
    expect(r.operations).toContain(operation)
}, 30_000)
