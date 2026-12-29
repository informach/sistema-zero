import { expect, test } from 'bun:test'
import { canonicalRulesBytes, validateRules } from '@sistemazero/core/multiplayer'
import { confirmedProjection } from '../../multiplayer-client/src/prediction/reconcile'
import { createPublicPrediction } from '../src/prediction'
import { createRecipientSnapshot } from '../src/recipient'
import { createSimulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'

test('cada destinatário recebe apenas os próprios segredos, confirmações e época da vaga', async () => {
  const config = await load2dFixture(),
    rules = validateRules(config.rules)
  if (!rules.ok) throw new Error('fixture inválida')
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', canonicalRulesBytes(rules.value).slice())),
    (v) => v.toString(16).padStart(2, '0'),
  ).join('')
  const server = await createSimulation(config)
  try {
    let result = server.step([], [])
    for (let tick = 2; tick <= 30; tick++) result = server.step([], [])
    for (const slot of config.players) {
      const own = createRecipientSnapshot(result, {
        simulationId: config.simulationId,
        processGeneration: 1,
        kernelHash: config.kernelHash,
        rulesHash: hash,
        playerSlot: slot,
        seatEpoch: 1,
      })
      expect(confirmedProjection(own, rules.value)).toEqual(own)
      expect(own.privateState.entities.every((e) => e.ownerSlot === slot)).toBe(true)
      expect(
        own.publicState.entities.every((e) => e.fields.every((f) => f.fieldId !== 'token')),
      ).toBe(true)
      expect(own.publicState.globals).toEqual([])
      expect(own.effects.every((e) => e.recipient === null || e.recipient === slot)).toBe(true)
      const serialized = JSON.stringify(own)
      expect(serialized).not.toContain('secret-clock')
      expect(serialized).not.toContain('privateRng')
      expect(serialized).not.toContain('privateSeed')
      const foreign = {
        ...own,
        privateState: {
          ...own.privateState,
          entities: server.readPrivateState(slot === 1 ? 2 : 1).entities,
        },
      }
      expect(() => confirmedProjection(foreign, rules.value)).toThrow('PROTOCOL_MISMATCH')
      const leaked = {
        ...own,
        publicState: { ...own.publicState, globals: [{ fieldId: 'secret-clock', value: 12 }] },
      }
      expect(() => confirmedProjection(leaked, rules.value)).toThrow('PROTOCOL_MISMATCH')
      const wrongEffect = {
        ...own,
        effects: [
          { ...result.effects.find((e) => e.recipient !== null), recipient: slot === 1 ? 2 : 1 },
        ],
      }
      expect(() => confirmedProjection(wrongEffect, rules.value)).toThrow('PROTOCOL_MISMATCH')
    }
    expect(() =>
      createRecipientSnapshot(result, {
        simulationId: config.simulationId,
        processGeneration: 1,
        kernelHash: config.kernelHash,
        rulesHash: hash,
        playerSlot: 1,
        seatEpoch: 2,
      }),
    ).toThrow()
  } finally {
    server.dispose()
  }
})

test('previsão não precisa de seed privada, não exporta checkpoint e recusa segredo na projeção', async () => {
  const config = await load2dFixture(),
    server = await createSimulation(config)
  try {
    server.step([], [])
    const predictor = await createPublicPrediction({
      rules: config.rules,
      kernelBytes: config.kernelBytes,
      kernelHash: config.kernelHash,
      playerSlot: 1,
      seatEpoch: 1,
      snapshot: server.state,
    })
    try {
      const projected = predictor.step({
        tick: 2,
        input: { playerSlot: 1, seatEpoch: 1, seq: 1, tick: 2, action: 'move', values: [1, 0] },
      })
      expect(JSON.stringify(projected)).not.toContain('token')
      expect(Object.keys(projected).sort()).toEqual(['entities', 'tick', 'version'])
      const state = server.state
      const entity = state.entities[0]!
      expect(() =>
        predictor.accept({
          ...state,
          entities: [
            { ...entity, fields: [{ fieldId: 'token', value: { kind: 'choice', id: 1 } }] },
            ...state.entities.slice(1),
          ],
        }),
      ).toThrow()
    } finally {
      predictor.dispose()
    }
  } finally {
    server.dispose()
  }
})

test('reciclar uma vaga não entrega o resultado da entrada da pessoa anterior', async () => {
  const config = await load2dFixture(),
    rules = validateRules(config.rules)
  if (!rules.ok) throw new Error('fixture inválida')
  const updated = {
    ...rules.value,
    phases: rules.value.phases.map((p) => ({ ...p, joinPolicy: 'safe-checkpoint' })),
  }
  const accepted = validateRules(updated)
  if (!accepted.ok) throw new Error('fixture inválida')
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', canonicalRulesBytes(accepted.value).slice()),
    ),
    (v) => v.toString(16).padStart(2, '0'),
  ).join('')
  const server = await createSimulation({ ...config, rules: accepted.value })
  try {
    server.stepFrame({
      version: 1,
      tick: 1,
      hostSlot: 2,
      events: [{ kind: 'player-left', playerSlot: 1, seatEpoch: 1 }],
      inputs: [],
      commands: [],
    })
    const result = server.stepFrame({
      version: 1,
      tick: 2,
      hostSlot: 2,
      events: [{ kind: 'player-joined', playerSlot: 1, seatEpoch: 2 }],
      inputs: [{ playerSlot: 1, seatEpoch: 1, seq: 999, tick: 2, action: 'move', values: [1, 0] }],
      commands: [],
    })
    expect(result.outcomes[0]?.accepted).toBe(false)
    const context = {
      simulationId: config.simulationId,
      processGeneration: 1,
      kernelHash: config.kernelHash,
      rulesHash: hash,
      playerSlot: 1 as const,
      seatEpoch: 2,
    }
    const newOccupant = createRecipientSnapshot(result, context)
    expect(newOccupant.outcomes).toEqual([])
    expect(newOccupant.privateState.seatEpoch).toBe(2)
    expect(newOccupant.privateState.lastInputSeq).toBeNull()
    expect(() => createRecipientSnapshot(result, { ...context, seatEpoch: 1 })).toThrow()
  } finally {
    server.dispose()
  }
})
