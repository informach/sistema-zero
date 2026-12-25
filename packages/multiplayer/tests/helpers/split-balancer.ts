import type { Socket } from 'bun'
import { availablePort } from './gateway-process'

/**
 * Um balanceador TCP de teste no lugar do nome do serviço do Railway (`multiplayer.railway.internal`,
 * que espalha as conexões entre as réplicas). Escolhe o destino de cada conexão pelo primeiro pedido
 * dela: upgrade de WebSocket vai a `upgrade`, o resto a `http`. É o pior caso fixo do nome espalhado:
 * a pergunta HTTP e o socket da mesma admissão caem em réplicas diferentes.
 */
export async function startSplitBalancer(ports: { http: number; upgrade: number }) {
  const port = await availablePort()
  let upgrades = 0

  interface Side {
    peer: Socket<Side> | Socket<undefined> | null
    pending: Uint8Array[]
    /** Do cliente para o destino, à espera do `drain` do destino. */
    queued: Uint8Array[]
    /** Do destino para o cliente, à espera do `drain` do cliente. */
    back: Uint8Array[]
    decided: boolean
  }

  /** Escreve tudo, guardando o que o socket não aceitou para o `drain`. */
  function send(socket: Socket<unknown>, queued: Uint8Array[], chunk: Uint8Array) {
    if (queued.length) {
      queued.push(chunk)
      return
    }
    const written = socket.write(chunk)
    if (written < chunk.byteLength) queued.push(chunk.subarray(Math.max(0, written)))
  }
  function flush(socket: Socket<unknown>, queued: Uint8Array[]) {
    while (queued.length) {
      const chunk = queued[0]!
      const written = socket.write(chunk)
      if (written < chunk.byteLength) {
        queued[0] = chunk.subarray(Math.max(0, written))
        return
      }
      queued.shift()
    }
  }

  const server = Bun.listen<Side>({
    hostname: '127.0.0.1',
    port,
    socket: {
      open(client) {
        client.data = { peer: null, pending: [], queued: [], back: [], decided: false }
      },
      async data(client, chunk) {
        const side = client.data
        const copy = new Uint8Array(chunk)
        if (side.peer) {
          send(side.peer as Socket<unknown>, side.queued, copy)
          return
        }
        side.pending.push(copy)
        if (side.decided) return
        side.decided = true
        const head = Buffer.concat(side.pending).toString('latin1').toLowerCase()
        const isUpgrade = /\r\nupgrade:\s*websocket/.test(head)
        if (isUpgrade) upgrades++
        try {
          const upstream = await Bun.connect<undefined>({
            hostname: '127.0.0.1',
            port: isUpgrade ? ports.upgrade : ports.http,
            socket: {
              data(_upstream, reply) {
                send(client as Socket<unknown>, side.back, new Uint8Array(reply))
              },
              drain(upstream) {
                flush(upstream as Socket<unknown>, side.queued)
              },
              close() {
                client.end()
              },
              error() {
                client.end()
              },
            },
          })
          side.peer = upstream
          for (const pending of side.pending.splice(0))
            send(upstream as Socket<unknown>, side.queued, pending)
        } catch {
          client.end()
        }
      },
      drain(client) {
        flush(client as Socket<unknown>, client.data.back)
      },
      close(client) {
        client.data.peer?.end()
      },
      error(client) {
        client.data.peer?.end()
      },
    },
  })

  return {
    url: `http://127.0.0.1:${port}`,
    /** Quantas conexões de upgrade de WebSocket passaram por aqui. */
    upgrades: () => upgrades,
    stop: () => server.stop(true),
  }
}
