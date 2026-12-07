import { writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/** QA só: prova de controle do Python comum (sem Multiplayer) no mesmo servidor de provas. */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5307')
let root: string, server: PreviewServer
let configuration: string, distribution: string, project: string
test.beforeAll(async () => {
  test.setTimeout(300_000)
  const r = await Promise.all([fetch(`${probe}/configuration`), fetch(`${probe}/distribution`), fetch(`${probe}/project/classic-turtleDrawing`)])
  ;[configuration, distribution, project] = await Promise.all(r.map((x) => x.text()))
  root = await mkdtemp(join(tmpdir(), 'sz-python-ctl-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-lab', import.meta.url))
  await build({ configFile, root: fixture, logLevel: 'warn', build: { outDir: root, emptyOutDir: true, target: 'esnext' } })
  // `estudio`: os cabeçalhos medidos no editor clássico (sem COEP); `pro`: os do /estudio/pro
  // (COEP credentialless), para guardar a falha conhecida do Firefox.
  const coep = process.env.QA_HOST === 'pro' ? 'credentialless' : 'unsafe-none'
  server = await preview({ configFile, root: fixture, build: { outDir: root }, preview: { host: '127.0.0.1', port: benchPort, strictPort: true, headers: { 'Cross-Origin-Embedder-Policy': coep } } })
})
test.afterAll(async () => {
  await new Promise<void>((d) => server.httpServer.close(() => d()))
  await rm(root, { recursive: true, force: true })
})

test('controle: Python comum de um jogador', async ({ page, browserName }, info) => {
  test.setTimeout(300_000)
  test.fail(
    process.env.QA_HOST === 'pro' && browserName === 'firefox',
    'Falha conhecida: host com COEP credentialless (o /estudio/pro) e Firefox sem iframe credentialless (blockedByCOEP).',
  )
  const name = info.project.name
  const failed: string[] = []
  page.on('requestfailed', (r) => failed.push(`${r.url().split('/').pop()} ${r.failure()?.errorText}`))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (r) => r.fulfill(json(configuration)))
  await page.route('**/distribution', (r) => r.fulfill(json(distribution)))
  await page.route('**/project.json', (r) => r.fulfill(json(project)))
  await page.goto(`http://127.0.0.1:${benchPort}/?mode=bridge`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  type Bench = { labBench: { controlAnalysis(h: boolean): Promise<unknown>; controlRun(): Promise<unknown> } }
  const pro = process.env.QA_HOST === 'pro'
  const hidden = await page.evaluate(() => (globalThis as unknown as Bench).labBench.controlAnalysis(true))
  // No Pro basta o analisador do editor de blocos (o oculto); o resto repetiria os 35 s.
  const visible = pro ? null : await page.evaluate(() => (globalThis as unknown as Bench).labBench.controlAnalysis(false))
  const run = pro ? null : await page.evaluate(() => (globalThis as unknown as Bench).labBench.controlRun())
  let drew: unknown = null
  const element = await page.locator('iframe[title="Controle Python"]').elementHandle().catch(() => null)
  const frame = await element?.contentFrame()
  const colors = async () =>
    frame ? await frame.evaluate(() => {
      let colors = 0
      for (const canvas of document.querySelectorAll('canvas')) {
        const data = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data
        if (!data) continue
        const set = new Set<number>()
        for (let i = 0; i < data.length; i += 16) set.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!)
        colors = Math.max(colors, set.size)
      }
      return colors
    }).catch(() => 0) : 0
  if (frame) {
    // O desenho do Turtle chega alguns quadros depois de a execução começar.
    await expect.poll(colors, { timeout: 30_000 }).toBeGreaterThan(1).catch(() => {})
    drew = await colors()
  }
  const result = { name, hidden, visible, run, drew, failed }
  console.log(`CONTROL ${JSON.stringify(result)}`)
  const file = info.outputPath(`control-${name}.json`)
  await writeFile(file, JSON.stringify(result, null, 1))
  await info.attach(`control-${name}`, { path: file, contentType: 'application/json' })
  expect(hidden).toMatchObject({ ok: true })
  if (pro) return
  expect(visible).toMatchObject({ ok: true })
  expect(['running', 'completed']).toContain((run as { status: string }).status)
  expect(typeof drew === 'number' && drew > 1).toBe(true)
})
