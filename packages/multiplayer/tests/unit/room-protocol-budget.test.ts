import { describe, expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import {
  parseRoomClientMessage,
  ROOM_CLIENT_MESSAGES,
} from '@sistemazero/multiplayer-client/room-protocol'
import { planDelivery } from '../../src/infrastructure/colyseus/authoritative-room'
import {
  ConnectionBudget,
  MAX_PROTOCOL_VIOLATIONS,
  RoomOutputBudget,
  SLOW_CONNECTION_MS,
} from '../../src/infrastructure/colyseus/connection-budget'

const command = {
  operationId: 'a0000000-0000-4000-8000-000000000001',
  expectedRevision: 0,
  action: 'collect',
  entityId: 10,
  values: [10, 0, 1, 0],
  viewTick: 3,
}

describe('protocolo da sala', () => {
  test('controle e ação no formato aceitam; vaga, época, semente ou regra do cliente não', () => {
    expect(
      parseRoomClientMessage(ROOM_CLIENT_MESSAGES.input, {
        seq: 1,
        tick: 1,
        action: 'move',
        values: [0, 1],
      }).ok,
    ).toBe(true)
    expect(parseRoomClientMessage(ROOM_CLIENT_MESSAGES.command, command).ok).toBe(true)
    for (const extra of ['playerSlot', 'seatEpoch', 'seed', 'rules', 'kernelHash'])
      expect(
        parseRoomClientMessage(ROOM_CLIENT_MESSAGES.command, { ...command, [extra]: 1 }).ok,
      ).toBe(false)
    expect(
      parseRoomClientMessage(ROOM_CLIENT_MESSAGES.input, {
        seq: 1,
        tick: 1,
        action: 'move',
        values: [0, 1],
        playerSlot: 2,
      }).ok,
    ).toBe(false)
  })
  test('identificador fora do formato do kernel, tick negativo e tipo desconhecido são recusados', () => {
    expect(
      parseRoomClientMessage(ROOM_CLIENT_MESSAGES.command, {
        ...command,
        operationId: 'A0000000-0000-4000-8000-000000000001',
      }).ok,
    ).toBe(false)
    expect(
      parseRoomClientMessage(ROOM_CLIENT_MESSAGES.command, { ...command, viewTick: -1 }).ok,
    ).toBe(false)
    expect(parseRoomClientMessage('mp.set-score', { value: 999 }).ok).toBe(false)
    expect(parseRoomClientMessage(7, {}).ok).toBe(false)
    expect(parseRoomClientMessage(ROOM_CLIENT_MESSAGES.start, { force: true }).ok).toBe(false)
    expect(parseRoomClientMessage(ROOM_CLIENT_MESSAGES.start, {}).ok).toBe(true)
  })
})

describe('orçamentos da conexão', () => {
  test('controles: rajada de 10 e 30 por segundo; o excesso é descartado e contado', () => {
    const budget = new ConnectionBudget(0)
    const burst = Array.from({ length: limits.inputBurst + 5 }, () => budget.input(0))
    expect(burst.filter(Boolean)).toHaveLength(limits.inputBurst)
    expect(budget.dropped).toBe(5)
    expect(budget.input(1000 / limits.inputsPerPlayerPerSecond)).toBe(true)
  })
  test('ações: rajada de 5 e 5 por segundo', () => {
    const budget = new ConnectionBudget(0)
    expect(Array.from({ length: 7 }, () => budget.action(0)).filter(Boolean)).toHaveLength(
      limits.controlActionBurst,
    )
    expect(budget.action(200)).toBe(true)
  })
  test('mensagens fora do protocolo: a conexão sai só depois do teto', () => {
    const budget = new ConnectionBudget(0)
    for (let n = 0; n < MAX_PROTOCOL_VIOLATIONS; n++) expect(budget.violation()).toBe(false)
    expect(budget.violation()).toBe(true)
  })
  test('cliente lento: sem estado novo acima da fila; sai se continuar lento', () => {
    const budget = new ConnectionBudget(0)
    const full = limits.maxConnectionSendQueueBytes + 1
    expect(budget.sendQueue(10, 0)).toBe('ok')
    expect(budget.sendQueue(full, 100)).toBe('skip')
    expect(budget.sendQueue(full, 100 + SLOW_CONNECTION_MS)).toBe('skip')
    expect(budget.sendQueue(10, 200 + SLOW_CONNECTION_MS)).toBe('ok')
    expect(budget.sendQueue(full, 300 + SLOW_CONNECTION_MS)).toBe('skip')
    expect(budget.sendQueue(full, 301 + 2 * SLOW_CONNECTION_MS)).toBe('drop')
  })
  test('saída da sala: 512 KiB de rajada e 256 KiB por segundo', () => {
    const output = new RoomOutputBudget(0)
    expect(output.spend(limits.roomOutputBurstBytes, 0)).toBe(true)
    expect(output.spend(1, 0)).toBe(false)
    expect(output.spend(limits.roomOutputBytesPerSecond, 1000)).toBe(true)
  })
})

describe('plano de entrega do estado confirmado', () => {
  test('estado maior que a rajada de saída nunca fica parado em silêncio: é estouro de orçamento', () => {
    const fits = () => true
    expect(
      planDelivery({ bytes: limits.roomOutputBurstBytes + 1, queue: 'ok', fitsOutput: fits }),
    ).toBe('too-large')
    expect(planDelivery({ bytes: 1_000, queue: 'ok', fitsOutput: fits })).toBe('send')
    expect(planDelivery({ bytes: 1_000, queue: 'skip', fitsOutput: fits })).toBe('skip')
    expect(planDelivery({ bytes: 1_000, queue: 'drop', fitsOutput: fits })).toBe('drop')
    expect(planDelivery({ bytes: 1_000, queue: 'ok', fitsOutput: () => false })).toBe('skip')
  })
})
