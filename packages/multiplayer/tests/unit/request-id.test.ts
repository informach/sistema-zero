import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  acceptRequestId,
  correlationId,
  currentRequestId,
  REQUEST_ID_HEADER,
  requestIdHeaders,
  withRequestId,
  withRequestIdField,
} from '../../src/application/observability/request-context'
import { redactingLog } from '../../src/application/privacy/log-redaction'

/**
 * MP-63: o `x-request-id` que a borda repassa liga os registros e os eventos do serviço ao
 * registro da borda (`docs/operacao/multiplayer/incidentes.md`, "correlationId"). A prova com o
 * banco de verdade (o evento da sala com o mesmo id) está em
 * `tests/integration/rotacao-e-incidente.test.ts`.
 */
describe('MP-63: o id do pedido da borda dentro do serviço', () => {
  test('só a forma da borda passa: tamanho e caracteres', () => {
    const uuid = randomUUID()
    expect(acceptRequestId(uuid)).toBe(uuid)
    expect(acceptRequestId(`  ${uuid}  `)).toBe(uuid)
    expect(acceptRequestId('pedido_1.a-b')).toBe('pedido_1.a-b')
    expect(acceptRequestId('a'.repeat(128))).toBe('a'.repeat(128))
    for (const bad of [
      null,
      undefined,
      '',
      'a'.repeat(129),
      'id com espaço',
      'id\r\nx-auth-subject: outro',
      '<script>',
      'id/../x',
      'ção',
    ])
      expect(acceptRequestId(bad)).toBeNull()
  })

  test('o pedido inteiro corre com o id; o evento usa o id quando ele é um UUID', async () => {
    const uuid = randomUUID().toUpperCase()
    await withRequestId(uuid, async () => {
      await Bun.sleep(1)
      expect(currentRequestId()).toBe(uuid)
      expect(correlationId()).toBe(uuid.toLowerCase())
      expect(requestIdHeaders()).toEqual({ [REQUEST_ID_HEADER]: uuid })
    })
    // Id que não é UUID: os registros levam o id, o evento ganha um correlation_id novo.
    await withRequestId('pedido-do-cliente.1', async () => {
      expect(currentRequestId()).toBe('pedido-do-cliente.1')
      const first = correlationId()
      expect(first).toMatch(/^[0-9a-f-]{36}$/)
      expect(correlationId()).not.toBe(first)
    })
    // Fora de pedido, nada muda: correlation_id novo a cada evento, sem cabeçalho.
    expect(currentRequestId()).toBeNull()
    expect(correlationId()).not.toBe(correlationId())
    expect(requestIdHeaders()).toEqual({})
  })

  test('o que o pedido deixou rodando não fala em nome dele depois da resposta', async () => {
    const uuid = randomUUID()
    const later = Promise.withResolvers<string | null>()
    await withRequestId(uuid, async () => {
      setTimeout(() => later.resolve(currentRequestId()), 20)
    })
    expect(await later.promise).toBeNull()
  })

  test('o registro feito durante o pedido leva o requestId, redigido como o resto', async () => {
    const lines: { event: string; details?: Record<string, unknown> }[] = []
    const log = withRequestIdField(redactingLog((event, details) => lines.push({ event, details })))
    const uuid = randomUUID()
    await withRequestId(uuid, async () => {
      log('room.closed', { roomId: 'x' })
      log('sem.detalhes')
    })
    // Um id com cara de segredo (32+ caracteres sem separador) não sai cru.
    await withRequestId('A'.repeat(40), async () => log('room.closed', {}))
    log('fora.do.pedido', { roomId: 'y' })
    expect(lines).toEqual([
      { event: 'room.closed', details: { roomId: 'x', requestId: uuid } },
      { event: 'sem.detalhes', details: { requestId: uuid } },
      { event: 'room.closed', details: { requestId: '[redigido]' } },
      { event: 'fora.do.pedido', details: { roomId: 'y' } },
    ])
  })
})
