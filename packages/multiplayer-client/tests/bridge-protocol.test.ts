import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import rules from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import {
  BRIDGE_CONTROL_BYTES,
  BRIDGE_HEADER_BYTES,
  BRIDGE_STATE_BYTES,
  BridgeProtocolError,
  createBridgeCodec,
} from '../src/bridge/protocol'
import { fixture, nonce } from './support/bridge-fixture'

/** Independent wire fixture: fixed v2 header from the written protocol, then JSON bytes. */
function wire(body: unknown, type = 4, sequence = 1, payload?: Uint8Array) {
  const bytes = payload ?? new TextEncoder().encode(JSON.stringify(body))
  const packet = new Uint8Array(30 + bytes.byteLength)
  packet.set([0x53, 0x5a, 0x4d, 0x50, 2, type])
  packet.set(Buffer.from(nonce, 'hex'), 6)
  new DataView(packet.buffer).setUint32(22, sequence, true)
  new DataView(packet.buffer).setUint32(26, bytes.byteLength, true)
  packet.set(bytes, 30)
  return packet
}

test('vetor binário v2 e pedidos não carregam identidade, revisão ou credenciais', async () => {
  const { host, sandbox } = await fixture()
  const input = { type: 'input' as const, sequence: 1, body: { action: 'move', values: [1, 0] } }
  const bytes = sandbox.encode(input)
  expect(BRIDGE_HEADER_BYTES).toBe(30)
  expect(bytes).toEqual(wire(input.body, 1))
  expect(host.decode(bytes)).toEqual(input)
  const action = { ...input, type: 'action' as const, sequence: 2 }
  expect(host.decode(sandbox.encode(action))).toEqual(action)
  expect(host.decode(sandbox.encode({ type: 'leave', sequence: 3, body: null }))).toEqual({
    type: 'leave',
    sequence: 3,
    body: null,
  })
  expect(
    sandbox.decode(
      host.encode({ type: 'ack', sequence: 1, body: { requestSequence: 2, forwarded: true } }),
    ),
  ).toEqual({ type: 'ack', sequence: 1, body: { requestSequence: 2, forwarded: true } })
  expect(
    sandbox.decode(host.encode({ type: 'closed', sequence: 2, body: { reason: 'access-ended' } })),
  ).toEqual({ type: 'closed', sequence: 2, body: { reason: 'access-ended' } })
  expect(Object.isFrozen(host.context)).toBe(true)
})

test('o estado real do kernel contém somente o privado da própria vaga', async () => {
  const { host, sandbox, one, two } = await fixture()
  const decoded = sandbox.decode(host.encode({ type: 'state', sequence: 1, body: one }))
  expect(decoded.type).toBe('state')
  if (decoded.type !== 'state') throw new Error('Não devolveu estado')
  expect(decoded.body).toEqual(one)
  expect(decoded.body.privateState.entities.length).toBeGreaterThan(0)
  expect(decoded.body.privateState.entities.every((entity) => entity.ownerSlot === 1)).toBe(true)
  expect(
    decoded.body.privateState.entities.some((entity) =>
      entity.fields.some((field) => field.fieldId === 'token'),
    ),
  ).toBe(true)
  expect(() => host.encode({ type: 'state', sequence: 2, body: two })).toThrow(BridgeProtocolError)
  expect(() => sandbox.decode(wire(two))).toThrow(BridgeProtocolError)
})

test('liberar o documento é controle interno v2, separado da saída e sem autoridade administrativa', async () => {
  const { host, sandbox } = await fixture()
  for (const reason of ['disposed', 'protocol', 'transport', 'runtime-budget'] as const) {
    const packet = { type: 'release' as const, sequence: 1, body: { reason } }
    const bytes = sandbox.encode(packet)
    expect(bytes).toEqual(wire(packet.body, 8))
    expect(host.decode(bytes)).toEqual(packet)
    expect(() => sandbox.decode(bytes)).toThrow(BridgeProtocolError)
    expect(() => host.encode(packet)).toThrow(BridgeProtocolError)
  }
  for (const body of [
    null,
    {},
    { reason: 'left' },
    { reason: 'parent' },
    { reason: 'access-ended' },
    { reason: 'moderation' },
    { reason: 'disposed', playerSlot: 2 },
  ])
    expect(() => host.decode(wire(body, 8))).toThrow(BridgeProtocolError)
})

test('nonce, cabeçalho, versão, tipo, sequência e tamanho adulterados são recusados', async () => {
  const { sandbox, host } = await fixture()
  const original = sandbox.encode({
    type: 'input',
    sequence: 1,
    body: { action: 'move', values: [] },
  })
  const mutations: ((bytes: Uint8Array) => void)[] = [
    (bytes) => {
      bytes[0] = 0
    },
    (bytes) => {
      bytes[4] = 1
    },
    (bytes) => {
      bytes[5] = 255
    },
    (bytes) => {
      bytes[6] = (bytes[6] ?? 0) ^ 1
    },
    (bytes) => {
      new DataView(bytes.buffer).setUint32(22, 0, true)
    },
    (bytes) => {
      new DataView(bytes.buffer).setUint32(26, 0xffff_ffff, true)
    },
  ]
  for (const mutate of mutations) {
    const changed = original.slice()
    mutate(changed)
    expect(() => host.decode(changed)).toThrow(BridgeProtocolError)
  }
  for (const bad of [
    null,
    {},
    [],
    new ArrayBuffer(30),
    original.slice(0, 29),
    new Uint8Array(BRIDGE_STATE_BYTES + 1),
    new Uint8Array(new SharedArrayBuffer(original.byteLength)),
  ])
    expect(() => host.decode(bad)).toThrow(BridgeProtocolError)
})

test('a direção é conferida antes de aceitar estado ou pedido do lado errado', async () => {
  const { host, sandbox, one } = await fixture()
  const state = host.encode({ type: 'state', sequence: 1, body: one })
  const input = sandbox.encode({ type: 'input', sequence: 1, body: { action: 'move', values: [] } })
  expect(() => host.decode(state)).toThrow(BridgeProtocolError)
  expect(() => sandbox.decode(input)).toThrow(BridgeProtocolError)
  expect(() => host.encode({ type: 'leave', sequence: 1, body: null })).toThrow(BridgeProtocolError)
  expect(() => sandbox.encode({ type: 'state', sequence: 1, body: one })).toThrow(
    BridgeProtocolError,
  )
  expect(() => host.decode(wire({}, 4, 1, new Uint8Array(BRIDGE_CONTROL_BYTES)))).toThrow(
    BridgeProtocolError,
  )
})

test('pedidos recusam dados extras, URLs, números inválidos e vetores acima do limite', async () => {
  const { host } = await fixture()
  for (const body of [
    { action: 'move', values: [], accountId: 'outro' },
    { action: 'move', values: [], url: 'https://example.invalid' },
    { action: 'move', values: [], expectedRevision: 1 },
    { action: 'move', values: [], playerSlot: 2 },
    { action: 'move', values: Array(17).fill(0) },
    { action: 'move', values: [1_000_001] },
    { action: 'move', values: [null] },
    { action: 'https://example.invalid', values: [] },
  ])
    expect(() => host.decode(wire(body, 1))).toThrow(BridgeProtocolError)
  expect(() => host.decode(wire({}, 1, 1, new Uint8Array(BRIDGE_CONTROL_BYTES)))).toThrow(
    BridgeProtocolError,
  )
})

test('UTF-8 inválido, BOM, JSON incompleto e controles malformados falham fechados', async () => {
  const { host, sandbox } = await fixture()
  for (const bytes of [
    new Uint8Array([0xff]),
    new Uint8Array([0xef, 0xbb, 0xbf, 0x7b, 0x7d]),
    new TextEncoder().encode('{'),
  ])
    expect(() => host.decode(wire(null, 1, 1, bytes))).toThrow(BridgeProtocolError)
  expect(() => host.decode(wire({}, 3))).toThrow(BridgeProtocolError)
  expect(() => sandbox.decode(wire({ reason: 'segredo do servidor' }, 5))).toThrow(
    BridgeProtocolError,
  )
  expect(() => sandbox.decode(wire({ requestSequence: 0, forwarded: true }, 6))).toThrow(
    BridgeProtocolError,
  )
  expect(() =>
    sandbox.decode(wire({ requestSequence: 1, forwarded: true, accepted: true }, 6)),
  ).toThrow(BridgeProtocolError)
})

test('misturar revisão, processo, relógio ou privado de outra vaga não atravessa a ponte', async () => {
  const { sandbox, one } = await fixture()
  const mutations: ((value: ConfirmedSnapshot) => unknown)[] = [
    (s) => ({ ...s, simulationId: 'a0000000-0000-4000-8000-000000000099' }),
    (s) => ({ ...s, processGeneration: 2 }),
    (s) => ({ ...s, rulesHash: '0'.repeat(64) }),
    (s) => ({ ...s, kernelHash: '0'.repeat(64) }),
    (s) => ({ ...s, privateState: { ...s.privateState, seatEpoch: 2 } }),
    (s) => ({ ...s, privateState: { ...s.privateState, tick: s.publicState.tick + 1 } }),
    (s) => ({ ...s, privateState: { ...s.privateState, revision: s.publicState.revision + 1 } }),
    (s) => ({
      ...s,
      privateState: {
        ...s.privateState,
        entities: s.privateState.entities.map((entity) => ({ ...entity, ownerSlot: 2 })),
      },
    }),
    (s) => ({
      ...s,
      outcomes: [
        {
          playerSlot: 2,
          seatEpoch: 1,
          seq: 1,
          cursor: null,
          operationId: null,
          accepted: true,
          code: null,
        },
      ],
    }),
    (s) => ({
      ...s,
      effects: [
        {
          effectId: `${s.publicState.tick}:p2.1:1`,
          tick: s.publicState.tick,
          recipient: 2,
          seatEpoch: 1,
          kind: 'reaction',
          subjectId: null,
          entityId: null,
          entityGeneration: null,
          value: 1,
        },
      ],
    }),
    (s) => ({ ...s, privateStates: [s.privateState] }),
  ]
  for (const mutate of mutations)
    expect(() => sandbox.decode(wire(mutate(one)))).toThrow(BridgeProtocolError)
})

test('o contexto e as regras são capturados antes da primeira espera', async () => {
  const { context, one } = await fixture()
  const changedContext = { ...context }
  const changedRules = structuredClone(rules)
  const pending = createBridgeCodec(changedContext, changedRules, 'sandbox')
  changedContext.nonce = '0'.repeat(32)
  changedRules.actions.length = 0
  const codec = await pending
  expect(codec.context.nonce).toBe(nonce)
  expect(codec.decode(wire(one)).type).toBe('state')
  for (const changed of [
    { ...context, nonce: 'curto' },
    { ...context, playerSlot: 5 },
    { ...context, seatEpoch: 0 },
    { ...context, rulesHash: '0'.repeat(64) },
    { ...context, token: 'não entra' },
  ])
    await expect(createBridgeCodec(changed, rules, 'host')).rejects.toBeInstanceOf(
      BridgeProtocolError,
    )
})

test('só controles vão no canal contínuo; coleta exige comando e assinatura declarada', async () => {
  const { host } = await fixture()
  expect(host.matchesIntent('input', { action: 'move', values: [1, 0] })).toBe(true)
  expect(host.matchesIntent('input', { action: 'move', values: [2, 0] })).toBe(false)
  expect(host.matchesIntent('input', { action: 'collect', values: [20, 0, 1, 0] })).toBe(false)
  expect(host.matchesIntent('action', { action: 'collect', values: [20, 0, 1, 0] })).toBe(true)
  expect(host.matchesIntent('action', { action: 'collect', values: [20] })).toBe(false)
  expect(host.matchesIntent('action', { action: 'inventada', values: [] })).toBe(false)
  const automatic = rules.actions.find((action) => action.trigger !== 'input')
  if (!automatic) throw new Error('Falta a regra automática da fixture')
  expect(host.matchesIntent('action', { action: automatic.id, values: [] })).toBe(false)
})

test('confirmação de consumo só informa sequência e o estado é capturado sem referências externas', async () => {
  const { host, sandbox, one } = await fixture()
  const acknowledgement = { type: 'state-ack' as const, sequence: 1, body: { stateSequence: 7 } }
  expect(host.decode(sandbox.encode(acknowledgement))).toEqual(acknowledgement)
  expect(() => sandbox.encode({ ...acknowledgement, body: { stateSequence: 0 } })).toThrow(
    BridgeProtocolError,
  )
  expect(() => host.decode(wire({ stateSequence: 7, accepted: true }, 7))).toThrow(
    BridgeProtocolError,
  )
  const original = {
    ...one,
    publicState: { ...one.publicState, entities: [...one.publicState.entities] },
  }
  const captured = host.captureState(original)
  original.publicState.entities.length = 0
  expect(captured).toEqual(one)
})
