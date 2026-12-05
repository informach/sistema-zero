import { execFileSync } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { z } from 'zod'

// Own the fixture under both its dedicated config and the canonical playground suite.
// Relative page URLs would silently address the playground when normal CI discovers this spec.
const FixtureSchema = z.strictObject({
  document: z.string().min(1),
  parentHTML: z.string().min(1),
  publicHeroes: z.array(z.tuple([z.number(), z.number(), z.number()])).length(4),
})
let server: Server
let origin: string

test.beforeAll(async () => {
  let fixture: z.infer<typeof FixtureSchema> | undefined
  server = createServer((request, response) => {
    if (!fixture) {
      response.writeHead(503).end()
      return
    }
    const path = new URL(request.url ?? '/', origin).pathname
    if (path === '/public-heroes') {
      response
        .writeHead(200, { 'Content-Type': 'application/json' })
        .end(JSON.stringify(fixture.publicHeroes))
    } else if (path === '/' || path === '/game') {
      response
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        .end(path === '/game' ? fixture.document : fixture.parentHTML)
    } else response.writeHead(404).end()
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve())
  })
  const address = server.address()
  if (!address || typeof address === 'string')
    throw new Error('A bancada não abriu uma porta local.')
  origin = `http://127.0.0.1:${address.port}`
  const source = execFileSync(
    'bun',
    ['--no-env-file', 'e2e/fixtures/multiplayer-classic-prelude/serve.ts', '--document', origin],
    {
      cwd: fileURLToPath(new URL('../', import.meta.url)),
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
    },
  )
  fixture = FixtureSchema.parse(JSON.parse(source))
})

test.afterAll(async () => {
  if (server)
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    )
})

/** Packaging gate only. No editor, room admission or online publication claim. */
test('the SDK exists before authored head scripts and keeps the real body canvas connected', async ({
  page,
}) => {
  await page.goto(origin)
  const frame = page.frameLocator('iframe')
  await expect(frame.getByRole('button', { name: 'Meu botão' })).toBeVisible()
  const facts = await frame
    .locator('body')
    .evaluate(() => (window as unknown as { CLASSIC_FACTS: unknown }).CLASSIC_FACTS)
  expect(facts).toEqual({
    sdkAtHead: 'object',
    connected: true,
    sameCanvas: true,
    width: 480,
    height: 360,
    privateBootstrapAbsent: true,
  })
  await frame.getByRole('button', { name: 'Meu botão' }).click()
  await expect(frame.locator('body')).toHaveAttribute('data-clicked', 'true')
  await expect
    .poll(() =>
      frame
        .locator('canvas')
        .evaluate((canvas: HTMLCanvasElement) => [
          ...canvas
            .getContext('2d')!
            .getImageData(
              Math.floor((15 * canvas.width) / 480),
              Math.floor((15 * canvas.height) / 360),
              1,
              1,
            ).data,
        ]),
    )
    .toEqual([255, 0, 0, 255])
})

test('confirmed heroes survive authored clear and reproject against the resized logical stage', async ({
  page,
}) => {
  const response = await page.request.get(`${origin}/public-heroes`)
  expect(response.ok()).toBe(true)
  const positions: [number, number, number][] = await response.json()
  expect(positions).toHaveLength(4)
  await page.goto(origin)
  const frame = page.frameLocator('iframe')
  await expect(frame.getByRole('button', { name: 'Mudar palco' })).toBeVisible()
  const colors = (width: number, height: number) =>
    frame.locator('canvas').evaluate(
      (canvas: HTMLCanvasElement, expected) => {
        const context = canvas.getContext('2d')
        if (!context) throw new Error('The real canvas context is missing')
        // Independent center projection, using only public kernel positions and the documented 12 px/unit.
        return expected.positions.map(([x, y]) => [
          ...context.getImageData(
            Math.floor(((expected.width / 2 + x * 12) * canvas.width) / expected.width),
            Math.floor(((expected.height / 2 - y * 12) * canvas.height) / expected.height),
            1,
            1,
          ).data,
        ])
      },
      { positions, width, height },
    )
  await expect
    .poll(() => colors(480, 360))
    .toEqual(Array.from({ length: 4 }, () => [56, 189, 248, 255]))
  await frame.getByRole('button', { name: 'Mudar palco' }).click()
  await expect
    .poll(() => colors(640, 400))
    .toEqual(Array.from({ length: 4 }, () => [56, 189, 248, 255]))
})
