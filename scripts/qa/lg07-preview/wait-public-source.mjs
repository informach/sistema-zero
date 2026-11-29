import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
assert.equal(process.env.GITHUB_ACTIONS, 'true')
const request = JSON.parse(await fs.readFile(new URL('./request.json', import.meta.url), 'utf8'))
assert.equal(request.target, 'production')
assert.equal(request.mode, 'public')
const config = request.environments.production
assert.match(config.functionalSource, /^[a-f0-9]{40}$/)
assert.equal(config.origins.length, 4)
const pending = new Set(config.origins)
const deadline = Date.now() + 20 * 60 * 1000
while (pending.size && Date.now() < deadline) {
  for (const origin of [...pending]) {
    try {
      const response = await fetch(origin + '/login', { redirect: 'error', signal: AbortSignal.timeout(12000) })
      const html = await response.text()
      const sources = [...new Set([...html.matchAll(/[?&]dpl=([a-f0-9]{40})/g)].map(x => x[1]))]
      if (response.status === 200 && sources.length === 1 && sources[0] === config.functionalSource) {
        pending.delete(origin)
        console.log(JSON.stringify({ status: 'QUALIFIED_SOURCE_VISIBLE', origin, source: sources[0] }))
      }
    } catch { /* Readiness only. All actual assertions remain in public-shell.mjs. */ }
  }
  if (pending.size) {
    console.log(JSON.stringify({ status: 'WAITING_FOR_DEPLOYMENT', pending: [...pending] }))
    await new Promise(resolve => setTimeout(resolve, 15000))
  }
}
assert.equal(pending.size, 0, 'Qualified source not visible before readiness deadline')
