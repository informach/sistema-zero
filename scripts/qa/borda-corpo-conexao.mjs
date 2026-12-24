// Reprodução e medida do defeito da borda de 23/12/2026 (docs/qa/borda-corpo-conexao-20261223.md).
// Só o Bun, sem o monorepo:
//   bun scripts/qa/borda-corpo-conexao.mjs reproduzir   # 403 sem ler o corpo, pedido seguinte 400
//   bun scripts/qa/borda-corpo-conexao.mjs lado         # mostra o que o fetch manda na conexão
//   bun scripts/qa/borda-corpo-conexao.mjs medir        # stream x corpo lido x keepalive:false
import net from 'node:net'

const encoder = new TextEncoder()

/** Corpo em stream em dois pedaços com pausa: o upstream responde antes do segundo. */
function twoPieces(bytes, pauseMs = 5) {
  return new ReadableStream({
    async start(controller) {
      const half = Math.max(1, Math.floor(bytes.byteLength / 2))
      controller.enqueue(bytes.slice(0, half))
      await Bun.sleep(pauseMs)
      controller.enqueue(bytes.slice(half))
      controller.close()
    },
  })
}

async function reproduzir() {
  const upstream = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      if (new URL(request.url).pathname === '/recusa')
        return Response.json({ error: 'FORBIDDEN' }, { status: 403 })
      return Response.json({ length: (await request.arrayBuffer()).byteLength })
    },
  })
  const base = `http://127.0.0.1:${upstream.port}`
  const variants = {
    stream: (bytes) => ({ body: twoPieces(bytes), duplex: 'half' }),
    'stream+keepalive:false': (bytes) => ({
      body: twoPieces(bytes),
      duplex: 'half',
      keepalive: false,
    }),
    bytes: (bytes) => ({ body: bytes }),
  }
  for (const [name, init] of Object.entries(variants)) {
    for (const size of [64, 3 * 1024 * 1024]) {
      let broken = 0
      for (let round = 0; round < 15; round++) {
        const refused = await fetch(`${base}/recusa`, {
          method: 'POST',
          ...init(new Uint8Array(size)),
        })
        await refused.text()
        const next = await fetch(`${base}/seguinte`, { method: 'POST', body: '{}' })
        await next.text()
        if (next.status !== 200) broken++
      }
      console.log(
        `${name.padEnd(24)} corpo ${String(size).padStart(8)} B: ${broken}/15 seguintes quebrados`,
      )
    }
  }
  upstream.stop(true)
}

async function lado() {
  const received = []
  const server = net.createServer((socket) => {
    let answered = false
    socket.on('data', (data) => {
      received.push(data.toString('latin1'))
      if (!answered) {
        answered = true
        socket.write('HTTP/1.1 403 Forbidden\r\nContent-Length: 2\r\n\r\nno')
      } else if (data.toString('latin1').includes('/seguinte'))
        socket.write('HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok')
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const first = await fetch(`http://127.0.0.1:${port}/recusa`, {
    method: 'POST',
    body: twoPieces(encoder.encode('helloworld'), 100),
    duplex: 'half',
  })
  await first.text()
  await Bun.sleep(300)
  await (await fetch(`http://127.0.0.1:${port}/seguinte`)).text()
  // O segundo pedaço ("world") e o terminador "0\r\n\r\n" nunca saem; o GET vai na mesma conexão.
  console.log(JSON.stringify(received, null, 2))
  server.close()
}

async function medir() {
  const upstream = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(request) {
      return Response.json({ length: (await request.arrayBuffer()).byteLength })
    },
  })
  const target = `http://127.0.0.1:${upstream.port}/x`
  const proxy = (mode) =>
    Bun.serve({
      port: 0,
      hostname: '127.0.0.1',
      maxRequestBodySize: 16 * 1024 * 1024,
      async fetch(request) {
        const body = request.body
        const init = { method: 'POST', headers: { 'content-type': 'application/octet-stream' } }
        if (mode === 'corpo lido')
          init.body = new Uint8Array(await new Response(body).arrayBuffer())
        else Object.assign(init, { body, duplex: 'half', keepalive: mode === 'stream' })
        const response = await fetch(target, init)
        return new Response(response.body, { status: response.status })
      },
    })
  for (const [size, rounds] of [
    [1024, 400],
    [64 * 1024, 200],
    [5 * 1024 * 1024, 30],
  ]) {
    for (const mode of [
      'stream',
      'corpo lido',
      'keepalive:false',
      'stream',
      'corpo lido',
      'keepalive:false',
    ]) {
      const server = proxy(mode)
      const payload = new Uint8Array(size).fill(7)
      const times = []
      for (let i = 0; i < rounds; i++) {
        const started = performance.now()
        await (
          await fetch(`http://127.0.0.1:${server.port}/`, { method: 'POST', body: payload })
        ).text()
        times.push(performance.now() - started)
      }
      server.stop(true)
      times.sort((a, b) => a - b)
      const at = (q) => times[Math.floor(q * (times.length - 1))].toFixed(2)
      console.log(
        `${mode.padEnd(16)} ${String(size).padStart(8)} B  p50 ${at(0.5)} ms  p95 ${at(0.95)} ms`,
      )
    }
  }
  upstream.stop(true)
}

const modes = { reproduzir, lado, medir }
const mode = modes[process.argv[2] ?? 'reproduzir']
if (!mode) throw new Error('modo: reproduzir | lado | medir')
await mode()
process.exit(0)
