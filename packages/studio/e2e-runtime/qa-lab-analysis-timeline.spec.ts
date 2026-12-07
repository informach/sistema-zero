import { writeFile } from 'node:fs/promises'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/** QA só: linha do tempo do início do quadro de análise do laboratório, por navegador. */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5307')
let root: string, server: PreviewServer
let configuration: string, distribution: string, project: string
test.beforeAll(async () => {
  test.setTimeout(300_000)
  const r = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    fetch(`${probe}/project/classic-turtleDrawing`),
  ])
  ;[configuration, distribution, project] = await Promise.all(r.map((x) => x.text()))
  root = await mkdtemp(join(tmpdir(), 'sz-python-lab-diag-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-lab', import.meta.url))
  await build({ configFile, root: fixture, logLevel: 'warn', build: { outDir: root, emptyOutDir: true, target: 'esnext' } })
  server = await preview({ configFile, root: fixture, build: { outDir: root }, preview: { host: '127.0.0.1', port: benchPort, strictPort: true } })
})
test.afterAll(async () => {
  await new Promise<void>((d) => server.httpServer.close(() => d()))
  await rm(root, { recursive: true, force: true })
})

test('linha do tempo do analisador', async ({ page }, info) => {
  const browserName = info.project.name
  test.setTimeout(180_000)
  const t0 = Date.now()
  const events: unknown[] = []
  const at = () => Date.now() - t0
  const short = (u: string) => u.replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').slice(0, 140)
  page.on('console', (m) => events.push({ t: at(), kind: 'console', type: m.type(), frame: short(m.location().url ?? ''), text: m.text().slice(0, 500) }))
  page.on('pageerror', (e) => events.push({ t: at(), kind: 'pageerror', text: String(e).slice(0, 500) }))
  page.on('frameattached', (f) => events.push({ t: at(), kind: 'frameattached', url: short(f.url()) }))
  page.on('framenavigated', (f) => events.push({ t: at(), kind: 'framenavigated', url: short(f.url()) }))
  page.on('worker', (w) => {
    events.push({ t: at(), kind: 'worker', url: short(w.url()) })
    w.on('console', (m) => events.push({ t: at(), kind: 'worker-console', text: m.text().slice(0, 500) }))
    w.on('close', () => events.push({ t: at(), kind: 'worker-close', url: short(w.url()) }))
  })
  page.on('request', (r) => events.push({ t: at(), kind: 'request', url: short(r.url()), frame: short(r.frame()?.url?.() ?? '') }))
  page.on('requestfinished', (r) => events.push({ t: at(), kind: 'finished', url: short(r.url()), status: 0 }))
  page.on('requestfailed', (r) => events.push({ t: at(), kind: 'failed', url: short(r.url()), error: r.failure()?.errorText }))
  await page.addInitScript(() => {
    addEventListener('message', (e) => {
      const data = e.data as { type?: unknown } | null
      if (data && typeof data === 'object' && typeof data.type === 'string')
        console.log(`[parent-message] ${data.type} origin=${e.origin}`)
    })
  })
  const runtime = JSON.parse(configuration).providerFrameURL as string
  for (const name of ['analysis.html', 'frame.html', 'analysis-frame.mjs']) {
    const url = new URL(name, runtime).href
    const probeResult = await page.evaluate(async (target) => {
      const out: Record<string, unknown> = {}
      for (const encoding of ['default', 'identity']) {
        try {
          const response = await fetch(target, encoding === 'identity' ? { headers: { 'Accept-Encoding': 'identity' } } : {})
          const body = await response.arrayBuffer()
          out[encoding] = { status: response.status, length: response.headers.get('content-length'), encoding: response.headers.get('content-encoding'), type: response.headers.get('content-type'), bytes: body.byteLength }
        } catch (error) {
          out[encoding] = String(error)
        }
      }
      return out
    }, url).catch((error) => String(error))
    events.push({ t: at(), kind: 'fetch-probe', name, result: probeResult })
  }
  // Abrir o quadro direto, no topo, como documento (sem sandbox nem pai).
  const top = await page.context().newPage()
  const topErrors: string[] = []
  top.on('requestfailed', (r) => topErrors.push(`${r.url().slice(-40)} ${r.failure()?.errorText}`))
  const topResponse = await top.goto(new URL('analysis.html', runtime).href).catch((error) => String(error))
  events.push({ t: at(), kind: 'top-level', result: typeof topResponse === 'string' ? topResponse : { status: topResponse?.status(), headers: topResponse?.headers() }, topErrors })
  await top.close()
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (r) => r.fulfill(json(configuration)))
  await page.route('**/distribution', (r) => r.fulfill(json(distribution)))
  await page.route('**/project.json', (r) => r.fulfill(json(project)))
  await page.goto(`http://127.0.0.1:${benchPort}/?mode=bridge`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  events.push({ t: at(), kind: 'click-open' })
  await page.getByRole('button', { name: 'Abrir as quatro telas', exact: true }).click()
  const status = page.locator('[role="status"][data-phase]')
  await expect.poll(async () => status.getAttribute('data-phase'), { timeout: 120_000, intervals: [250] }).toMatch(/playing|failed/)
  events.push({ t: at(), kind: 'end', phase: await status.getAttribute('data-phase'), text: await status.textContent() })
  // Estado do quadro de análise, se existir (o Playwright avalia em quadro de outra origem).
  for (const frame of page.frames())
    if (frame.url().includes('analysis.html'))
      events.push({ t: at(), kind: 'analysis-frame', url: short(frame.url()), resources: await frame.evaluate(() => performance.getEntriesByType('resource').map((e) => ({ n: e.name.slice(-80), s: Math.round(e.startTime), d: Math.round(e.duration) }))).catch((e) => String(e)) })
  const file = info.outputPath(`timeline-${browserName}.json`)
  await writeFile(file, JSON.stringify(events, null, 1))
  await info.attach(`timeline-${browserName}`, { path: file, contentType: 'application/json' })
  console.log(`TIMELINE ${browserName} ${JSON.stringify(events)}`)
})
