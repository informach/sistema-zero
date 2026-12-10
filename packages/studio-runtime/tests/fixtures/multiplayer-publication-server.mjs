import { access, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { publishReadyFile } from './atomic-readiness.mjs'

const [workerPath, configPath, readyPath, stopPath] = process.argv.slice(2)
const require = createRequire(import.meta.url)
const { Miniflare, convertV4MiniflareOptions } = createRequire(
  require.resolve('wrangler/package.json'),
)('miniflare')
const config = JSON.parse(await readFile(configPath, 'utf8'))
if (typeof config.token !== 'string' || config.token.length < 32)
  throw new Error('Credencial sintética inválida.')
const mf = new Miniflare(
  convertV4MiniflareOptions({
    host: '127.0.0.1',
    port: 0,
    inspectorPort: 0,
    modules: true,
    script: await readFile(workerPath, 'utf8'),
    compatibilityDate: '2026-07-01',
    compatibilityFlags: ['nodejs_compat'],
    bindings: { INTERNAL_TOKEN: config.token },
    r2Buckets: ['PRO_ARTIFACTS'],
    ratelimits: { BUILD_RATE_LIMITER: { namespace_id: '100', simple: { limit: 100, period: 60 } } },
  }),
)
try {
  const url = await mf.ready
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
    throw new Error('O Worker de teste não está em loopback.')
  await publishReadyFile(readyPath, { url: url.origin })
  for (;;) {
    try {
      await access(stopPath)
      break
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 25))
  }
} finally {
  await mf.dispose()
}
