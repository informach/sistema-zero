import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'
import { z } from 'zod'

/** Actual mounted PreviewIframe factory, saved project, SDK, opaque documents and real Worker.
 * Local compilation descriptor only; does not qualify online admission or publication. */
const repo = fileURLToPath(new URL('../../../', import.meta.url))
let root: string, server: PreviewServer, origin: string, kernel: Buffer, payload: string
const bun = (args: string[]) =>
  execFileSync('bun', ['--no-env-file', ...args], {
    cwd: repo,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
  })
test.beforeAll(async () => {
  test.setTimeout(240_000)
  const verified = z
    .object({ hash: z.string().regex(/^[a-f0-9]{64}$/) })
    .parse(JSON.parse(bun([resolve(repo, 'scripts/multiplayer/qualified-kernel.ts')])))
  kernel = await readFile(resolve(repo, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
  if (createHash('sha256').update(kernel).digest('hex') !== verified.hash)
    throw new Error('O kernel mudou.')
  payload = bun([
    resolve(repo, 'packages/studio/e2e/fixtures/multiplayer-editor-four/prepare.ts'),
    verified.hash,
  ])
  root = await mkdtemp(join(tmpdir(), 'sz-mp-editor-four-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-editor-four', import.meta.url))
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
    preview: { host: '127.0.0.1', port: 0, strictPort: false },
  })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('Servidor ausente.')
  origin = `http://127.0.0.1:${address.port}`
})
test.afterAll(async () => {
  if (server)
    await new Promise<void>((done, reject) =>
      server.httpServer.close((e) => (e ? reject(e) : done())),
    )
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-mp-editor-four-')
  )
    await rm(root, { recursive: true, force: true })
})
const proofSchema = z.object({
  tick: z.number(),
  active: z.number(),
  instances: z.number(),
  players: z.number(),
  saved: z.number(),
  sourceSaved: z.boolean(),
  kernelHash: z.string().nullable(),
  heroes: z.array(
    z.array(z.object({ owner: z.number().nullable(), x: z.number(), y: z.number() })),
  ),
})
async function facts(page: Page) {
  return proofSchema.parse(
    JSON.parse((await page.getByLabel('Dados públicos da prova').textContent()) ?? '{}'),
  )
}
const authorSchema = z.object({
  slot: z.number(),
  players: z.number(),
  x: z.number(),
  y: z.number(),
  cameraX: z.number(),
  cameraY: z.number(),
  canvas: z.boolean(),
})
async function author(page: Page, slot: number) {
  const raw = await page
    .frameLocator(`iframe[data-player="${slot}"]`)
    .locator('body')
    .evaluate(() => {
      const reader = Reflect.get(window, 'fatosDoAutor')
      if (typeof reader !== 'function')
        throw new Error('A função global do projeto não foi preservada.')
      const value: unknown = reader()
      return value
    })
  return authorSchema.parse(raw)
}
async function open(page: Page) {
  await page.route('**/kernel.wasm', (r) =>
    r.fulfill({ body: kernel, contentType: 'application/wasm' }),
  )
  await page.route('**/project.json', (r) =>
    r.fulfill({ body: payload, contentType: 'application/json' }),
  )
  await page.goto(origin)
  await expect(page.locator('[data-phase="pronto"]')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Começar', exact: true }).click()
  await expect(page.locator('[data-phase="jogando"]')).toBeVisible({ timeout: 30_000 })
  for (const slot of [1, 2, 3, 4])
    await expect(
      page.frameLocator(`iframe[data-player="${slot}"]`).locator('body'),
    ).toHaveAttribute('data-partida', 'pronta')
  const state = await facts(page)
  expect(state).toMatchObject({ active: 4, players: 4, instances: 5, sourceSaved: true })
  expect(state.saved).toBeGreaterThanOrEqual(1)
  expect(state.kernelHash).toBe(createHash('sha256').update(kernel).digest('hex'))
}

test('four saved-project documents bind native sprites and confirm keyboard movement through the Worker', async ({
  page,
}) => {
  await open(page)
  for (const slot of [1, 2, 3, 4])
    expect(await author(page, slot)).toMatchObject({ slot, players: 4, canvas: true })
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThanOrEqual(60)
  const before = await author(page, 1)
  const frame = page.frameLocator('iframe[data-player="1"]')
  await frame.locator('canvas').click()
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(async () => (await author(page, 1)).x).toBeGreaterThan(before.x + 2)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  await page.getByRole('button', { name: 'Conferir partida', exact: true }).click()
  await expect(page.locator('[data-phase="conferindo"]')).toBeVisible()
  const confirmed = await facts(page)
  for (const slot of [1, 2, 3, 4]) {
    const hero = confirmed.heroes[slot - 1]?.find((entity) => entity.owner === slot)
    if (!hero) throw new Error('Personagem confirmado ausente.')
    await expect
      .poll(async () => (await author(page, slot)).x)
      .toBeCloseTo(240 + hero.x * 12 - 8, 4)
    await expect
      .poll(async () => (await author(page, slot)).y)
      .toBeCloseTo(180 - hero.y * 12 - 8, 4)
  }
  // Full-page capture can suspend WebKit while resizing the viewport. Capture the
  // inspected, drained state, not a running tick with a 100 ms external watchdog.
  await page.screenshot({ path: test.info().outputPath('quatro-jogadores.png'), fullPage: true })
})

test('stopping retires all four real transports, frames and kernel instances', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})

test('closing one execution leaves three native documents and the real room working', async ({
  page,
}) => {
  await open(page)
  const before = await facts(page)
  await page.getByRole('button', { name: 'Encerrar Jogador 1', exact: true }).click()
  await expect(page.locator('iframe[data-player="1"]')).toHaveCount(0)
  await expect.poll(async () => (await facts(page)).active).toBe(3)
  await expect.poll(async () => (await facts(page)).players).toBe(3)
  await expect.poll(async () => (await facts(page)).instances).toBe(4)
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(before.tick)
  for (const slot of [2, 3, 4])
    await expect.poll(async () => (await author(page, slot)).players).toBe(3)
  const second = await author(page, 2)
  await page.frameLocator('iframe[data-player="2"]').locator('canvas').click()
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(async () => (await author(page, 2)).x).toBeGreaterThan(second.x + 2)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})
