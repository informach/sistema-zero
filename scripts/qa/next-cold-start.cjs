// Executa apenas um servidor Next standalone descartável, sem cookies ou credenciais de ambiente.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { writeFileSync } = require('node:fs')
const inspector = require('node:inspector')
const net = require('node:net')
const path = require('node:path')
const { performance } = require('node:perf_hooks')

const [entry, receipt] = process.argv.slice(2)
assert(entry && path.isAbsolute(entry) && entry.endsWith('/server.js'))
assert(receipt && path.isAbsolute(receipt))
assert(!process.env.RAILWAY_ENVIRONMENT_ID, 'Executar somente no runner descartável de QA.')
const profiler = new inspector.Session()
profiler.connect()
const post = (method, params = {}) =>
  new Promise((resolve, reject) =>
    profiler.post(method, params, (error, value) => (error ? reject(error) : resolve(value))),
  )

async function run() {
  const reservation = net.createServer()
  await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve))
  const port = reservation.address().port
  await new Promise((resolve) => reservation.close(resolve))
  process.env.PORT = String(port)
  process.env.HOSTNAME = '127.0.0.1'
  process.env.NODE_ENV = 'production'
  const initialMemory = process.memoryUsage().rss
  await post('Profiler.enable')
  await post('Profiler.setSamplingInterval', { interval: 1000 })
  await post('Profiler.start')
  const started = performance.now()
  require(entry)
  let listening = false
  while (performance.now() - started < 15000) {
    listening = await new Promise((resolve) => {
      const socket = net.connect(port, '127.0.0.1')
      socket.once('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.once('error', () => resolve(false))
    })
    if (listening) break
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  assert(listening, 'O servidor isolado precisa abrir sua porta.')
  const startupMs = Math.round(performance.now() - started)
  const readings = []
  for (let i = 0; i < 3; i++) {
    const requestStart = performance.now()
    const response = await fetch(`http://127.0.0.1:${port}/login`, {
      signal: AbortSignal.timeout(20000),
      redirect: 'manual',
      cache: 'no-store',
    })
    const headersMs = Math.round(performance.now() - requestStart)
    const html = await response.text()
    assert.equal(response.status, 200)
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0]
    assert(main, 'Conferir o conteúdo da página de entrada, sem scripts do build.')
    readings.push({
      status: response.status,
      headersMs,
      totalMs: Math.round(performance.now() - requestStart),
      bytes: Buffer.byteLength(html),
      mainSha256: createHash('sha256').update(main).digest('hex'),
      cacheControl: response.headers.get('cache-control'),
    })
  }
  const { profile } = await post('Profiler.stop')
  const nodes = new Map(profile.nodes.map((node) => [node.id, node]))
  const counts = new Map()
  for (let i = 0; i < profile.samples.length; i++) {
    const id = profile.samples[i]
    counts.set(id, (counts.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0))
  }
  const hotspots = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([id, us]) => {
      const frame = nodes.get(id).callFrame
      return { ms: Math.round(us / 1000), function: frame.functionName, module: frame.url }
    })
  writeFileSync(
    receipt,
    JSON.stringify(
      {
        runtime: process.version,
        startupMs,
        readings,
        initialMemory,
        finalMemory: process.memoryUsage().rss,
        durationMs: Math.round((profile.endTime - profile.startTime) / 1000),
        hotspots,
      },
      null,
      2,
    ),
  )
  profiler.disconnect()
}

run().then(
  () => process.exit(0),
  (error) => {
    console.error(error)
    process.exit(1)
  },
)
