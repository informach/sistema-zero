import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

if (process.env.GITHUB_ACTIONS !== 'true') throw Error('Full proof runs in GitHub Actions only')
const output = resolve('.cache/lg06/full-scene')
await mkdir(output, { recursive: true })
const build = await Bun.build({
  entrypoints: [resolve('src/testing/moldaFullScenario.browser.ts')],
  target: 'browser',
  format: 'esm',
  external: ['@napi-rs/canvas'],
})
if (!build.success || build.outputs.length !== 1)
  throw new AggregateError(build.logs, 'Full scene bundle')
const bundle = await build.outputs[0]!.text()
Bun.serve({
  hostname: '127.0.0.1',
  port: 5418,
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (path === '/proof.js')
      return new Response(bundle, { headers: { 'Content-Type': 'text/javascript' } })
    if (path === '/result' && request.method === 'POST') {
      const result = await request.json()
      await writeFile(output + '/result.json', JSON.stringify(result, null, 2))
      return Response.json({ stored: true })
    }
    if (path !== '/') return new Response('Not found', { status: 404 })
    return new Response(
      '<!doctype html><html><body><script type="module">import { provarCenarioCompleto } from "/proof.js"; provarCenarioCompleto().then(async result => { await fetch("/result",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(result)}); window.fullSceneProof=result }).catch(error => window.fullSceneError=String(error)+"\\n"+error.stack)</script></body></html>',
      { headers: { 'Content-Type': 'text/html' } },
    )
  },
})
