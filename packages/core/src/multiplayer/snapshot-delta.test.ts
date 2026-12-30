import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot, EntityStateView } from './rule-bindings.generated'
import {
  applySnapshotDelta,
  encodeSnapshotDelta,
  REFERENCE_SNAPSHOT_TICKS,
  SnapshotDeltaReceiver,
  SnapshotDeltaSender,
} from './snapshot-delta'

function entity(entityId: number, extra: Partial<EntityStateView> = {}): EntityStateView {
  return {
    entityId,
    generation: 1,
    definitionId: entityId < 10 ? 'heroi' : 'moeda',
    ownerSlot: entityId < 10 ? 1 : null,
    position: [entityId, 2.5, 0],
    rotation: [0, 0, 0, 1],
    fields: [{ fieldId: 'pego', value: false }],
    playerBinding: entityId < 10,
    velocity: [0, 0, 0],
    angularVelocity: [0, 0, 0],
    transformEpoch: 1,
    ...extra,
  }
}

function snapshot(
  tick: number,
  entities: readonly EntityStateView[],
  extra: Partial<ConfirmedSnapshot> = {},
): ConfirmedSnapshot {
  return {
    version: 1,
    simulationId: 'a0000000-0000-4000-8000-000000000001',
    processGeneration: 3,
    kernelHash: 'a'.repeat(64),
    rulesHash: 'b'.repeat(64),
    publicState: {
      version: 1,
      tick,
      revision: tick,
      phaseId: 'jogo',
      mode: 'cooperative',
      currentPlayer: null,
      globals: [{ fieldId: 'placar', value: 0 }],
      entities,
      players: [1, 2],
      teams: [],
      objectives: [],
      round: 1,
      finished: false,
      winner: null,
      publicRng: { key: [1, 2, 3, 4, 5, 6, 7, 8], position: [0, 0] },
      phaseStartedTick: 0,
      turnDeadlineTick: null,
      seatEpochs: [
        { playerSlot: 1, epoch: 1 },
        { playerSlot: 2, epoch: 1 },
      ],
      admissionOpen: false,
      roundReady: true,
      hostSlot: 1,
      winnerSeatEpoch: null,
    },
    privateState: {
      version: 1,
      tick,
      revision: tick,
      playerSlot: 1,
      entities: entities.filter((item) => item.ownerSlot === 1),
      seatEpoch: 1,
      lastInputSeq: tick,
    },
    effects: [],
    outcomes: [],
    ...extra,
  }
}

const moving = (tick: number) =>
  snapshot(tick, [
    entity(1, { position: [tick * 0.1, 2.5, 0], velocity: [3, 0, 0] }),
    entity(11),
    entity(12),
  ])

test('o delta aplicado chega ao MESMO JSON do retrato inteiro e só leva o que mudou', () => {
  const base = moving(2)
  const next = moving(4)
  const delta = encodeSnapshotDelta(base, next)!
  expect(delta.b).toEqual([2, 2, 1])
  // As moedas paradas vão só pelo número; o herói, só com a posição (a velocidade não mudou).
  expect(delta.e).toEqual([{ '@': 1, p: [0.4, 2.5, 0] }, 11, 12])
  expect(delta.u).toEqual({ tick: 4, revision: 4 })
  const applied = applySnapshotDelta(base, JSON.parse(JSON.stringify(delta)))!
  expect(JSON.stringify(applied)).toBe(JSON.stringify(next))
  expect(JSON.stringify(delta).length).toBeLessThan(JSON.stringify(next).length / 2)
})

test('entidade nova, renascida (outra geração) e que saiu: a lista e a ordem saem iguais', () => {
  const base = snapshot(2, [entity(1), entity(11), entity(12)])
  const next = snapshot(4, [entity(1), entity(12, { generation: 2 }), entity(13)])
  const delta = encodeSnapshotDelta(base, next)!
  // As novas vão inteiras pelas chaves curtas, na ordem do kernel.
  expect(delta.e?.[0]).toBe(1)
  expect(Object.keys(delta.e?.[1] as object)).toEqual([
    '+',
    'g',
    'd',
    'o',
    'p',
    'r',
    'f',
    'b',
    'v',
    'w',
    't',
  ])
  expect(delta.e?.[2]).toMatchObject({ '+': 13, g: 1, d: 'moeda' })
  const applied = applySnapshotDelta(base, JSON.parse(JSON.stringify(delta)))
  expect(JSON.stringify(applied)).toBe(JSON.stringify(next))
  // A mesma lista na mesma ordem não vai.
  const still = encodeSnapshotDelta(next, snapshot(6, next.publicState.entities))!
  expect(still.e).toBeUndefined()
  expect(still.k).toBeUndefined()
})

test('o vetor da física vai no decimal curto do número de 32 bits e volta exato', () => {
  const single = (value: number) => Math.fround(value)
  const physics = (tick: number) =>
    snapshot(tick, [
      entity(1, {
        position: [single(tick * 1.1), single(-7.3), 0],
        rotation: [0, 0, Math.sin(tick / 7), Math.cos(tick / 7)],
        velocity: [single(3.3), single(-tick / 9), 0],
        angularVelocity: [0, 0, single(0.25)],
      }),
    ])
  const base = physics(2)
  const next = physics(4)
  const delta = encodeSnapshotDelta(base, next)!
  const item = delta.e?.[0] as Record<string, unknown>
  // Posição e velocidade em 32 bits (maiúscula); o giro calculado em 64 bits vai inteiro.
  expect(Object.keys(item)).toEqual(['@', 'P', 'r', 'V'])
  expect(JSON.stringify(item.P)).toBe('[4.4,-7.3,0]')
  const applied = applySnapshotDelta(base, JSON.parse(JSON.stringify(delta)))
  expect(JSON.stringify(applied)).toBe(JSON.stringify(next))
  // O número em maiúscula que não é de 32 bits muda o valor: o delta adulterado não engana o teste.
  const tampered = { ...delta, e: [{ ...item, P: [4.4, -7.3, 0.1] }] }
  expect(JSON.stringify(applySnapshotDelta(base, tampered))).not.toBe(JSON.stringify(next))
})

test('efeitos e resultados vão inteiros no delta e somem no seguinte', () => {
  const base = moving(2)
  const effect = {
    effectId: 'e1',
    tick: 3,
    seatEpoch: null,
    recipient: null,
    kind: 'score' as const,
    subjectId: null,
    entityId: null,
  } as unknown as ConfirmedSnapshot['effects'][number]
  const withEffect = snapshot(3, base.publicState.entities, { effects: [effect] })
  const delta = encodeSnapshotDelta(base, withEffect)!
  expect(delta.x).toEqual([effect])
  const applied = applySnapshotDelta(base, delta)!
  expect(JSON.stringify(applied)).toBe(JSON.stringify(withEffect))
  const after = applySnapshotDelta(applied, encodeSnapshotDelta(withEffect, moving(4)))!
  expect(after.effects).toEqual([])
})

test('outro envelope, outra rodada ou tick que não anda: só o retrato inteiro serve', () => {
  const base = moving(2)
  expect(encodeSnapshotDelta(base, { ...moving(4), processGeneration: 4 })).toBeNull()
  expect(encodeSnapshotDelta(base, { ...moving(4), rulesHash: 'c'.repeat(64) })).toBeNull()
  const nextRound = moving(4)
  expect(
    encodeSnapshotDelta(base, {
      ...nextRound,
      publicState: { ...nextRound.publicState, round: 2 },
    }),
  ).toBeNull()
  expect(encodeSnapshotDelta(base, moving(2))).toBeNull()
  expect(encodeSnapshotDelta(moving(4), base)).toBeNull()
})

test('o delta de outra base nunca é aplicado: perdido, repetido, fora de ordem ou adulterado', () => {
  const states = [2, 4, 6, 8].map(moving)
  const d4 = encodeSnapshotDelta(states[0]!, states[1]!)!
  const d6 = encodeSnapshotDelta(states[1]!, states[2]!)!
  // Perdido o d4, o d6 não casa com o estado do tick 2.
  expect(applySnapshotDelta(states[0]!, d6)).toBeNull()
  // Repetido: o d4 sobre o estado do tick 4 já não casa.
  expect(applySnapshotDelta(states[1]!, d4)).toBeNull()
  // Adulterado: chave desconhecida, entidade que não existe, chave curta errada.
  expect(applySnapshotDelta(states[0]!, { ...d4, z: 1 })).toBeNull()
  expect(applySnapshotDelta(states[0]!, { ...d4, e: [99] })).toBeNull()
  expect(applySnapshotDelta(states[0]!, { ...d4, e: [{ '@': 1, zz: 1 }] })).toBeNull()
  expect(applySnapshotDelta(states[0]!, { ...d4, u: { entities: [] } })).toBeNull()
  expect(applySnapshotDelta(states[0]!, { ...d4, u: {} })).toBeNull()
  expect(applySnapshotDelta(states[0]!, { ...d4, x: [] })).toBeNull()
  expect(applySnapshotDelta(states[0]!, null)).toBeNull()
})

test('a sala manda o retrato de referência a cada segundo e o delta só sobre o que saiu', () => {
  const sender = new SnapshotDeltaSender()
  const receiver = new SnapshotDeltaReceiver()
  const kinds: string[] = []
  let skipped = 0
  for (let tick = 2; tick <= 2 + REFERENCE_SNAPSHOT_TICKS * 3; tick += 2) {
    const state = moving(tick)
    const delivery = sender.plan(state)
    kinds.push(delivery.kind)
    // O teto de saída segura uma entrega em cada sete: a próxima continua sobre o que saiu.
    if (tick % 14 === 0) {
      skipped++
      continue
    }
    sender.sent(state, delivery)
    const received =
      delivery.kind === 'full'
        ? receiver.full(JSON.parse(JSON.stringify(delivery.body)))
        : receiver.delta(JSON.parse(JSON.stringify(delivery.body)))
    expect(JSON.stringify(received)).toBe(JSON.stringify(state))
  }
  expect(skipped).toBeGreaterThan(0)
  expect(kinds[0]).toBe('full')
  // Um retrato inteiro por segundo (30 ticks), o resto em delta.
  expect(kinds.filter((kind) => kind === 'full').length).toBe(4)
  sender.reset()
  expect(sender.plan(moving(100)).kind).toBe('full')
})

test('quem recebe sem base (entrou agora ou voltou) espera o retrato e não aplica delta', () => {
  const receiver = new SnapshotDeltaReceiver()
  const delta = encodeSnapshotDelta(moving(2), moving(4))
  expect(receiver.delta(delta)).toBeNull()
  receiver.full(moving(2))
  expect(receiver.delta(delta)?.publicState.tick).toBe(4)
  receiver.reset()
  expect(receiver.latest).toBeNull()
})
