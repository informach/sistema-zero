import { createHash } from 'node:crypto'
import { canonicalRulesBytes, validateRules } from '@sistemazero/core/multiplayer'
import { readQualifiedKernel } from '../../../../scripts/multiplayer/qualified-kernel'
import { createRecipientSnapshot } from '../../../multiplayer-sim/src/recipient'
import { createSimulation } from '../../../multiplayer-sim/src/session'
import rules from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { type BridgeContext, createBridgeCodec } from '../../src/bridge/protocol'

export const nonce = '0123456789abcdef0123456789abcdef'
let prepared: Promise<Awaited<ReturnType<typeof prepare>>> | undefined
async function prepare() {
  const kernel = await readQualifiedKernel()
  const checked = validateRules(rules)
  if (!checked.ok) throw new Error('Regras da fixture inválidas')
  const rulesHash = createHash('sha256').update(canonicalRulesBytes(checked.value)).digest('hex')
  const context: BridgeContext = {
    nonce,
    simulationId: 'a0000000-0000-4000-8000-000000000021',
    processGeneration: 1,
    playerSlot: 1,
    seatEpoch: 1,
    rulesHash,
    kernelHash: kernel.hash,
  }
  const simulation = await createSimulation({
    rules,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    simulationId: context.simulationId,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  try {
    const result = simulation.step([], [])
    const snapshots = [1, 2].map((slot) =>
      createRecipientSnapshot(result, {
        simulationId: context.simulationId,
        processGeneration: 1,
        playerSlot: slot === 1 ? 1 : 2,
        seatEpoch: 1,
        kernelHash: kernel.hash,
        rulesHash,
      }),
    )
    const states = [snapshots[0]!]
    for (let tick = 0; tick < 40; tick++) {
      const inputs =
        tick < 2
          ? [
              {
                playerSlot: 1 as const,
                seatEpoch: 1,
                seq: tick + 1,
                tick: simulation.state.tick + 1,
                action: 'collect',
                values: [10 + tick, 0, 1, 0],
              },
            ]
          : []
      states.push(createRecipientSnapshot(simulation.step(inputs, []), { ...context }))
    }
    return {
      states,
      context,
      one: snapshots[0]!,
      two: snapshots[1]!,
      host: await createBridgeCodec(context, rules, 'host'),
      sandbox: await createBridgeCodec(context, rules, 'sandbox'),
    }
  } finally {
    simulation.dispose()
  }
}
export function fixture() {
  prepared ??= prepare()
  return prepared
}
