import { createHash, randomUUID } from 'node:crypto'
import { canonicalRulesBytes, validateRules } from '@sistemazero/core/multiplayer'
import { readQualifiedKernel } from '../../../../scripts/multiplayer/qualified-kernel'
import { createRecipientSnapshot } from '../../../multiplayer-sim/src/recipient'
import { createSimulation } from '../../../multiplayer-sim/src/session'
import base from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import base3d from '../../../multiplayer-sim/tests/fixtures/3d-race.json'
import type { BridgeContext } from '../../src/bridge/protocol'

/**
 * Real rules, authority and recipient projection, with no synthetic positive confirmations. The
 * 2D race by default; `dimension: '3d'` uses the 3D race (the Raylib 3D engine, MP-43).
 */
export async function authoringFixture(options: { readonly dimension?: '2d' | '3d' } = {}) {
  const raw = structuredClone(options.dimension === '3d' ? base3d : base)
  const rules = validateRules({
    ...raw,
    phases: raw.phases.map((phase) => ({ ...phase, joinPolicy: 'safe-checkpoint' })),
    globals: [
      ...raw.globals,
      {
        id: 'counter',
        scope: 'public',
        valueType: { kind: 'number', minimum: 0, maximum: 10 },
        initialValue: 0,
      },
      {
        id: 'captain',
        scope: 'public',
        valueType: { kind: 'player-ref' },
        initialValue: { kind: 'player-ref', slot: 1 },
      },
    ],
    actions: [
      ...raw.actions,
      {
        id: 'update',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [
          { id: 'value', valueType: { kind: 'number', minimum: 0, maximum: 10 } },
          { id: 'gain', valueType: { kind: 'number', minimum: 0, maximum: 1 } },
        ],
        condition: { kind: 'literal', value: true },
        effects: [
          {
            kind: 'set-global',
            fieldId: 'counter',
            value: { kind: 'argument', argumentId: 'value' },
          },
          {
            kind: 'objective',
            objectiveId: 'coins',
            value: { kind: 'argument', argumentId: 'gain' },
          },
        ],
      },
      {
        id: 'finish',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: [
          { kind: 'result', winner: { kind: 'player', source: 'actor', iteratorId: null } },
        ],
      },
    ],
  })
  if (!rules.ok) throw new Error(JSON.stringify(rules))
  const kernel = await readQualifiedKernel()
  const context: BridgeContext = {
    nonce: '0123456789abcdef0123456789abcdef',
    simulationId: randomUUID(),
    processGeneration: 1,
    playerSlot: 1,
    seatEpoch: 1,
    rulesHash: createHash('sha256').update(canonicalRulesBytes(rules.value)).digest('hex'),
    kernelHash: kernel.hash,
  }
  const simulation = await createSimulation({
    rules: rules.value,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    simulationId: context.simulationId,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  let cursor = 0
  const initial = createRecipientSnapshot(simulation.step([], []), context)
  return {
    rules: rules.value,
    context,
    initial,
    command(action: string, values: readonly number[] = []) {
      const result = simulation.step(
        [],
        [
          {
            playerSlot: 1,
            seatEpoch: 1,
            cursor: ++cursor,
            operationId: randomUUID(),
            expectedRevision: simulation.state.revision,
            action,
            values,
            entityId: null,
            authorizedRewindTick: null,
          },
        ],
      )
      return createRecipientSnapshot(result, context)
    },
    participation(kind: 'player-joined' | 'player-left', seatEpoch: number) {
      return createRecipientSnapshot(
        simulation.stepFrame({
          version: 1,
          tick: simulation.state.tick + 1,
          inputs: [],
          commands: [],
          hostSlot: 1,
          events: [{ kind, playerSlot: 2, seatEpoch }],
        }),
        context,
      )
    },
    dispose: () => simulation.dispose(),
  }
}
