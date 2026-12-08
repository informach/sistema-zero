import { randomUUID } from 'node:crypto'

/** Handshake TCP cru; devolve a linha de status e o primeiro quadro que o servidor mandar. */
export async function rawHandshake(port: number, path: string, headers: string[] = []) {
  const received = Promise.withResolvers<Buffer>()
  let buffer = Buffer.alloc(0)
  const socket = await Bun.connect({
    hostname: '127.0.0.1',
    port,
    socket: {
      data(_socket, data) {
        buffer = Buffer.concat([buffer, Buffer.from(data)])
        const end = buffer.indexOf('\r\n\r\n')
        if (end >= 0 && buffer.length >= end + 4 + 4) received.resolve(buffer)
        else if (end >= 0 && !buffer.subarray(0, end).toString().includes(' 101 '))
          received.resolve(buffer)
      },
      close() {
        received.resolve(buffer)
      },
    },
  })
  socket.write(
    [
      `GET ${path} HTTP/1.1`,
      'host: 127.0.0.1',
      'sec-websocket-version: 13',
      `sec-websocket-key: ${Buffer.from(randomUUID().slice(0, 16)).toString('base64')}`,
      ...headers,
      '',
      '',
    ].join('\r\n'),
  )
  const timeout = setTimeout(() => received.resolve(buffer), 3_000)
  const bytes = await received.promise
  clearTimeout(timeout)
  socket.end()
  const end = bytes.indexOf('\r\n\r\n')
  const status = Number(/^HTTP\/1\.1 (\d{3})/.exec(bytes.toString())?.[1] ?? 0)
  const frame = end >= 0 ? bytes.subarray(end + 4) : Buffer.alloc(0)
  return {
    status,
    /** Opcode do primeiro quadro (8 = fechamento, 2 = binário do Colyseus). */
    opcode: frame.length ? (frame[0] ?? 0) & 0x0f : null,
    closeCode: frame.length >= 4 && ((frame[0] ?? 0) & 0x0f) === 8 ? frame.readUInt16BE(2) : null,
  }
}

/** Recusado antes do handshake (401) ou aberto e fechado na hora por falta de prova (1008). */
export const refusedHandshake = (result: Awaited<ReturnType<typeof rawHandshake>>) =>
  result.status === 401 || (result.status === 101 && result.closeCode === 1008)
