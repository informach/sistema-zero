import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/** One physical Pyodide execution, four real kernel players. This does not qualify four frames. */
const repository = fileURLToPath(new URL('../../../', import.meta.url))
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.PYTHON_AUTHORING_BENCH_PORT ?? '5303')
let root: string, server: PreviewServer, kernel: Buffer, hash: string
let configuration: string, project: string, payload: string
const bun = (args: string[]) =>
  execFileSync('bun', ['--no-env-file', ...args], {
    cwd: repository,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  })

test.beforeAll(async () => {
  const qualified = JSON.parse(bun(['scripts/multiplayer/qualified-kernel.ts'])) as { hash: string }
  kernel = await readFile(resolve(repository, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
  hash = createHash('sha256').update(kernel).digest('hex')
  expect(hash).toBe(qualified.hash)
  payload = bun([
    'packages/studio/e2e-runtime/fixtures/multiplayer-python-authoring/compile.ts',
    hash,
  ])
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/project/classic-turtleDrawing`),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  configuration = await responses[0]!.text()
  project = await responses[1]!.text()
  root = await mkdtemp(join(tmpdir(), 'sz-python-authoring-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-authoring', import.meta.url))
  await build({
    configFile,
    root: fixture,
    logLevel: 'warn',
    build: { outDir: root, emptyOutDir: true, target: 'esnext' },
  })
  server = await preview({
    configFile,
    root: fixture,
    build: { outDir: root },
    preview: { host: '127.0.0.1', port: benchPort, strictPort: true },
  })
})

test.afterAll(async () => {
  if (server)
    await new Promise<void>((done, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : done())),
    )
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-python-authoring-')
  )
    await rm(root, { recursive: true, force: true })
})

type Proof = {
  status: string
  error: string | null
  author: {
    slot: number
    players: number
    refusedForeign: boolean
    positions: Record<string, [number, number]>
  } | null
  turtles: Record<string, [number, number, number]>
  room: { liveKernelInstances: number; tick: number } | null
}
const proof = async (page: Page): Promise<Proof> =>
  JSON.parse((await page.getByLabel('Dados da prova').textContent({ timeout: 2000 })) ?? '{}')
async function pythonFrame(page: Page): Promise<Frame> {
  const element = await page.getByTitle('Tela do Jogador 1').elementHandle()
  const frame = await element?.contentFrame()
  if (!frame) throw new Error('No isolated Python Frame')
  return frame
}

test('actual authored turtles bind through protected Frame and Worker, enforce ownership and release on stop', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/project.json', (route) => route.fulfill(json(project)))
  await page.route('**/payload.json', (route) => route.fulfill(json(payload)))
  await page.route('**/kernel.sha256', (route) =>
    route.fulfill({ status: 200, contentType: 'text/plain', body: hash }),
  )
  await page.route('**/kernel.wasm', (route) =>
    route.fulfill({ status: 200, contentType: 'application/wasm', body: kernel }),
  )
  await page.goto(`http://127.0.0.1:${benchPort}`)
  await expect
    .poll(async () => {
      const current = await proof(page)
      return current.error ?? current.status
    })
    .toBe('ready')
  await page.getByRole('button', { name: 'Começar', exact: true }).click()
  await expect
    .poll(
      async () => {
        const current = await proof(page)
        return current.error ?? current.status
      },
      { timeout: 120_000, intervals: [500] },
    )
    .toBe('live')
  const first = await proof(page)
  expect(first.author).toMatchObject({ slot: 1, players: 4, refusedForeign: true })
  expect(first.room?.liveKernelInstances).toBe(5)
  const frame = await pythonFrame(page)
  // These four colors exist only on the author's real Turtle objects, never in the host palette.
  await expect
    .poll(() =>
      frame.evaluate(() => {
        const canvas = document.querySelector('canvas')
        if (!canvas) return []
        const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
        return [
          [171, 18, 52],
          [220, 18, 85],
          [17, 34, 170],
          [17, 170, 34],
        ].map((rgb) => {
          let count = 0
          for (let i = 0; i < pixels.length; i += 4)
            if (
              pixels[i] === rgb[0] &&
              pixels[i + 1] === rgb[1] &&
              pixels[i + 2] === rgb[2] &&
              pixels[i + 3] === 255
            )
              count++
          return count > 8
        })
      }),
    )
    .toEqual([true, true, true, true])
  const before = (await proof(page)).turtles
  await frame.locator('canvas').click({ position: { x: 5, y: 5 } })
  await page.keyboard.down('ArrowRight')
  await expect
    .poll(async () => (await proof(page)).turtles['1']?.[0])
    .toBeGreaterThan(before['1']![0] + 0.1)
  await page.keyboard.up('ArrowRight')
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await expect.poll(async () => (await proof(page)).status).toBe('confirmed')
  const settled = await proof(page)
  for (const slot of ['2', '3', '4']) expect(settled.turtles[slot]).toEqual(before[slot])
  // Callback runs on the real Python interpreter after a native graphics checkpoint.
  await frame.locator('canvas').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('p')
  await expect
    .poll(async () => (await proof(page)).author?.positions['1']?.[0])
    .toBeCloseTo(settled.turtles['1']![0] * 20, 3)
  const live = await proof(page)
  await info.attach('real-python-kernel-and-author', {
    body: JSON.stringify({ hash, live }),
    contentType: 'application/json',
  })
  await info.attach('real-authored-glyphs', {
    body: await frame.locator('canvas').screenshot(),
    contentType: 'image/png',
  })
  await page.getByRole('button', { name: 'Parar', exact: true }).click()
  await expect.poll(async () => (await proof(page)).status).toBe('stopped')
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect.poll(() => page.workers().length).toBe(0)
  expect(errors).toEqual([])
})
