// Executa apenas um servidor Next standalone descartável, sem cookies ou credenciais de ambiente.
const assert = require('node:assert/strict')
const { createHash, randomBytes } = require('node:crypto')
const { writeFileSync } = require('node:fs')
const http = require('node:http')
const inspector = require('node:inspector')
const net = require('node:net')
const path = require('node:path')
const { performance } = require('node:perf_hooks')

const [entry, receipt, scenario = 'login'] = process.argv.slice(2)
assert(entry && path.isAbsolute(entry) && entry.endsWith('/server.js'))
assert(receipt && path.isAbsolute(receipt))
assert(['login', 'api'].includes(scenario))
assert(!process.env.RAILWAY_ENVIRONMENT_ID, 'Executar somente no runner descartável de QA.')
const profiler = new inspector.Session()
profiler.connect()
const post = (method, params = {}) =>
  new Promise((resolve, reject) =>
    profiler.post(method, params, (error, value) => (error ? reject(error) : resolve(value))),
  )

async function run() {
  let unexpectedGatewayRequests = 0
  const gateway = http.createServer((_request, response) => {
    unexpectedGatewayRequests++
    response.writeHead(503).end()
  })
  await new Promise((resolve) => gateway.listen(0, '127.0.0.1', resolve))
  const gatewayOrigin = `http://127.0.0.1:${gateway.address().port}`
  process.env.GATEWAY_URL = gatewayOrigin
  process.env.JWT_JWKS_URL = `${gatewayOrigin}/.well-known/jwks.json`
  process.env.JWT_ISSUER = 'isolated-qa-issuer'
  process.env.JWT_AUDIENCE = 'isolated-qa-audience'
  process.env.MEMBER_SHELL_HMAC_SECRET = randomBytes(32).toString('hex')
  process.env.CREATION_CLEANUP_CRON_SECRET = randomBytes(32).toString('hex')
  delete process.env.JWT_HS256_SECRET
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
    const invalidLogin = scenario === 'api' && i > 0 && !entry.includes('/community-kids/')
    const requestPath =
      scenario === 'login' ? '/login' : invalidLogin ? '/api/auth/login' : '/api/healthz'
    const requestStart = performance.now()
    const response = await fetch(`http://127.0.0.1:${port}${requestPath}`, {
      signal: AbortSignal.timeout(20000),
      redirect: 'manual',
      cache: 'no-store',
      ...(invalidLogin
        ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' }
        : {}),
    })
    const headersMs = Math.round(performance.now() - requestStart)
    const html = await response.text()
    assert.equal(response.status, invalidLogin ? 400 : 200)
    const main = scenario === 'login' ? html.match(/<main[\s\S]*?<\/main>/)?.[0] : html
    assert(main, 'Conferir o conteúdo da resposta, sem scripts do build.')
    readings.push({
      path: requestPath,
      status: response.status,
      headersMs,
      totalMs: Math.round(performance.now() - requestStart),
      bytes: Buffer.byteLength(html),
      mainSha256: createHash('sha256').update(main).digest('hex'),
      cacheControl: response.headers.get('cache-control'),
    })
  }
  const { profile } = await post('Profiler.stop')
  assert.equal(unexpectedGatewayRequests, 0, 'A entrada anônima não deve consultar o Gateway/JWKS.')
  await new Promise((resolve) => gateway.close(resolve))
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
        scenario,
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
