import { afterEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createRoomsTransport } from '../../src/infrastructure/colyseus/rooms-transport'
import { SocketAdmission } from '../../src/infrastructure/socket/socket-admission'
import { rawHandshake, refusedHandshake as refused } from '../helpers/raw-handshake'
import { gatewayProofHeaders, INTERNAL_TOKEN } from '../helpers/rooms-app'

/**
 * Revisão da 6.3, achado 1: o Colyseus só chama o `beforeUpgrade` quando `Upgrade` é exatamente
 * `websocket`, mas faz `server.upgrade(req)` em qualquer pedido, e o Bun 1.3.11 responde 101 só
 * com o `Sec-WebSocket-Key`. Sem a prova da borda, nenhum socket pode chegar à lógica do Colyseus
 * (ping, sala ou reserva), venha com o `Upgrade` que vier.
 */
const NODE = 'proc_teste_1'
const stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops.splice(0)) stop()
})

function availablePort(): number {
  const listener = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data() {} } })
  const port = listener.port
  listener.stop(true)
  return port
}

function listening() {
  const port = availablePort()
  const transport = createRoomsTransport({
    admission: new SocketAdmission(INTERNAL_TOKEN),
    processId: () => NODE,
  })
  transport.listen(port, '127.0.0.1')
  stops.push(() => transport.shutdown())
  return port
}

test('sem a prova, nenhum handshake passa, com Upgrade ausente, estranho ou certo', async () => {
  const port = listening()
  const room = randomUUID()
  for (const path of ['/', `/${NODE}/${room}?sessionId=sessao_alheia`]) {
    for (const upgrade of [[], ['connection: Upgrade', 'upgrade: foo']]) {
      const result = await rawHandshake(port, path, upgrade)
      expect({ path, upgrade, refused: refused(result), opcode: result.opcode }).toEqual({
        path,
        upgrade,
        refused: true,
        // Nada do Colyseus (erro de entrada, ping) antes do fechamento.
        opcode: result.status === 101 ? 8 : null,
      })
    }
    const proper = await rawHandshake(port, path, ['connection: Upgrade', 'upgrade: websocket'])
    expect(proper.status).toBe(401)
  }
})

test('com a prova de outro caminho ou de outro sessionId, também não', async () => {
  const port = listening()
  const room = randomUUID()
  const admission = new SocketAdmission(INTERNAL_TOKEN)
  const ticket = admission.issue({
    jti: randomUUID(),
    sub: randomUUID(),
    room,
    gen: 1,
    node: NODE,
    sid: 'sessao_certa',
  })
  const proof = Object.entries(gatewayProofHeaders(ticket)).map(
    ([name, value]) => `${name}: ${value}`,
  )
  for (const path of [
    `/${NODE}/${room}?sessionId=outra_sessao`,
    `/${NODE}/${randomUUID()}?sessionId=sessao_certa`,
    '/',
  ])
    expect(refused(await rawHandshake(port, path, proof))).toBe(true)
})
