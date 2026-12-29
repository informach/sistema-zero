import { expect, test } from 'bun:test'
import { Buffer } from 'node:buffer'
import { createPublicPrediction } from '../src/prediction'
import { createSimulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'

test('a autoridade captura os bytes do Buffer antes de conferir hash e instanciar', async () => {
  const config = await load2dFixture(),
    buffer = Buffer.from(config.kernelBytes)
  const pending = createSimulation({ ...config, kernelBytes: buffer })
  buffer.fill(0)
  const session = await pending
  try {
    expect(session.state.players).toEqual([1, 2, 3, 4])
    expect(buffer[0]).toBe(0)
  } finally {
    session.dispose()
  }
})

test('a previsão captura artefato e identidade antes da primeira espera', async () => {
  const config = await load2dFixture(),
    authority = await createSimulation(config)
  try {
    const buffer = Buffer.from(config.kernelBytes)
    const options = {
      rules: config.rules,
      kernelBytes: buffer,
      kernelHash: config.kernelHash,
      playerSlot: 1 as 1 | 2,
      seatEpoch: 1,
      snapshot: authority.state,
    }
    const pending = createPublicPrediction(options)
    buffer.fill(0)
    options.playerSlot = 2
    const predictor = await pending
    try {
      expect(() =>
        predictor.step({
          tick: 1,
          input: { playerSlot: 1, seatEpoch: 1, tick: 1, seq: 1, action: 'move', values: [1, 0] },
        }),
      ).not.toThrow()
    } finally {
      predictor.dispose()
    }
  } finally {
    authority.dispose()
  }
})
