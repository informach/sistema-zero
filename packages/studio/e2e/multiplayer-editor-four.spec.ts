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
const semanticPayloads = new Map<string, string>()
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
  for (const mode of ['cooperative', 'turn-based', 'hostile'])
    semanticPayloads.set(
      mode,
      bun([
        resolve(repo, 'packages/studio/e2e/fixtures/multiplayer-editor-four/prepare.ts'),
        verified.hash,
        mode,
      ]),
    )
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
  restarts: z.number(),
  retiredByRoom: z.number(),
  active: z.number(),
  instances: z.number(),
  players: z.number(),
  saved: z.number(),
  sourceSaved: z.boolean(),
  editorProject: z.string().nullable(),
  kernelHash: z.string().nullable(),
  publicState: z
    .object({
      round: z.number(),
      finished: z.boolean(),
      winner: z.number().nullable(),
      currentPlayer: z.number().nullable(),
      teams: z.array(
        z.object({ teamId: z.string(), players: z.array(z.number()), score: z.number() }),
      ),
      entities: z.array(
        z.object({
          definitionId: z.string(),
          ownerSlot: z.number().nullable(),
          playerBinding: z.boolean(),
        }),
      ),
    })
    .nullable(),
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
  width: z.number().positive(),
  height: z.number().positive(),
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
async function inspectNativeConfirmation(page: Page) {
  await page.getByRole('button', { name: 'Conferir partida', exact: true }).click()
  await expect(page.locator('[data-phase="conferindo"]')).toBeVisible()
  const confirmed = await facts(page)
  for (const slot of [1, 2, 3, 4]) {
    const hero = confirmed.heroes[slot - 1]?.find((entity) => entity.owner === slot)
    if (!hero) throw new Error('Personagem confirmado ausente.')
    await expect
      .poll(async () => (await author(page, slot)).x)
      .toBeCloseTo((await author(page, slot)).width / 2 + hero.x * 12 - 8, 4)
    await expect
      .poll(async () => (await author(page, slot)).y)
      .toBeCloseTo((await author(page, slot)).height / 2 - hero.y * 12 - 8, 4)
  }
}
async function open(page: Page, mode?: string, start = true) {
  await page.route('**/kernel.wasm', (r) =>
    r.fulfill({ body: kernel, contentType: 'application/wasm' }),
  )
  await page.route('**/project.json', (r) =>
    r.fulfill({
      body: mode ? semanticPayloads.get(mode) : payload,
      contentType: 'application/json',
    }),
  )
  await page.goto(origin)
  await expect(page.locator('[data-phase="pronto"]')).toBeVisible({ timeout: 60_000 })
  if (!start) return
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
  await inspectNativeConfirmation(page)
  // Full-page capture can suspend WebKit while resizing the viewport. Capture the
  // inspected, drained state, not a running tick with a 100 ms external watchdog.
  await page.screenshot({ path: test.info().outputPath('quatro-jogadores.png'), fullPage: true })
})

const operationsSchema = z.object({
  slot: z.number(),
  count: z.number(),
  players: z.array(z.object({ slot: z.number(), connected: z.boolean() })),
  counter: z.number(),
  score: z.number(),
  current: z.number().nullable(),
  mine: z.boolean(),
  secretDenied: z.boolean(),
  result: z
    .object({
      round: z.number(),
      winner: z.number().nullable(),
      winnerSeatEpoch: z.number().nullable(),
    })
    .nullable(),
  events: z.object({
    started: z.number(),
    joined: z.number(),
    left: z.number(),
    changed: z.array(z.number()),
    completed: z.number(),
  }),
})
async function operations(page: Page, slot: number) {
  return operationsSchema.parse(
    await page
      .frameLocator(`iframe[data-player="${slot}"]`)
      .locator('body')
      .evaluate(() => {
        const reader = Reflect.get(window, 'fatosDasOperacoes')
        if (typeof reader !== 'function') throw new Error('Programa autoral ausente.')
        const value: unknown = reader()
        return value
      }),
  )
}
async function request(page: Page, slot: number, name: string) {
  return page
    .frameLocator(`iframe[data-player="${slot}"]`)
    .locator('body')
    .evaluate((_body, name) => {
      const send = Reflect.get(window, 'pedirOperacao')
      if (typeof send !== 'function') throw new Error('Pedido autoral ausente.')
      const value: unknown = send(name)
      return value
    }, name)
}

test('authored cooperation declarations produce shared state, points, objective and native authority through the saved factory', async ({
  page,
}) => {
  await open(page, 'cooperative')
  for (const slot of [1, 2, 3, 4]) {
    const state = await operations(page, slot)
    expect(state).toMatchObject({
      slot,
      count: 4,
      counter: 0,
      score: 0,
      secretDenied: true,
      result: null,
      events: { started: 1, completed: 0 },
    })
    expect(state.players).toEqual([1, 2, 3, 4].map((slot) => ({ slot, connected: true })))
  }
  // The acknowledgment is transport admission only. Effects below must be confirmed by the kernel.
  expect(await request(page, 2, 'prepare')).toBe(true)
  for (const slot of [1, 2, 3, 4])
    await expect
      .poll(async () => ({
        counter: (await operations(page, slot)).counter,
        score: (await operations(page, slot)).score,
      }))
      .toEqual({ counter: 4, score: 5 })
  const prepared = (await facts(page)).publicState
  expect(prepared?.teams.find((t) => t.teamId === 'family')?.players).toEqual([1, 2])
  expect(
    prepared?.entities.filter((e) => e.definitionId === 'spark' && e.ownerSlot === 2),
  ).toHaveLength(1)
  expect(
    prepared?.entities.filter(
      (e) => e.definitionId === 'hero' && e.ownerSlot === 2 && e.playerBinding,
    ),
  ).toHaveLength(1)
  const local = z.object({ before: z.number(), after: z.number() }).parse(
    await page
      .frameLocator('iframe[data-player="2"]')
      .locator('body')
      .evaluate(() => {
        const write = Reflect.get(window, 'tentarMoverLocalmente')
        if (typeof write !== 'function') throw new Error('Tentativa autoral ausente.')
        const value: unknown = write()
        return value
      }),
  )
  expect(local.after).toBe(local.before)
  expect(await request(page, 2, 'award')).toBe(true)
  for (const slot of [1, 2, 3, 4]) {
    await expect
      .poll(async () => ({
        counter: (await operations(page, slot)).counter,
        score: (await operations(page, slot)).score,
        completed: (await operations(page, slot)).events.completed,
      }))
      .toEqual({ counter: 5, score: 7, completed: 1 })
    expect((await operations(page, slot)).events.changed).toEqual([4, 5])
  }
  await page.getByRole('button', { name: 'Encerrar Jogador 1', exact: true }).click()
  for (const slot of [2, 3, 4])
    await expect
      .poll(async () => ({
        count: (await operations(page, slot)).count,
        left: (await operations(page, slot)).events.left,
      }))
      .toEqual({ count: 3, left: 1 })
  await page.getByRole('button', { name: 'Reabrir vaga 1', exact: true }).click()
  // The requested seat waits for the rules' safe checkpoint. An unfinished round
  // must not admit it merely because the host queued a join.
  const queuedAt = (await facts(page)).tick
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(queuedAt + 5)
  expect((await operations(page, 2)).count).toBe(3)
  expect((await operations(page, 2)).events.joined).toBe(0)
  expect(await request(page, 2, 'end')).toBe(true)
  for (const slot of [2, 3, 4])
    await expect
      .poll(async () => ({
        count: (await operations(page, slot)).count,
        joined: (await operations(page, slot)).events.joined,
      }))
      .toEqual({ count: 4, joined: 1 })
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
})

test('authored turns are kernel confirmed, refuse the wrong player and preserve round lifecycle and winner', async ({
  page,
}) => {
  await open(page, 'turn-based')
  for (const slot of [1, 2, 3, 4]) {
    const state = await operations(page, slot)
    expect(state).toMatchObject({ current: 1, mine: slot === 1, result: null })
  }
  // A request from the wrong player can be admitted to the transport, but cannot pass the turn.
  const tick = (await facts(page)).tick
  await request(page, 3, 'pass')
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(tick + 5)
  expect((await operations(page, 3)).current).toBe(1)
  expect(await request(page, 1, 'pass')).toBe(true)
  for (const slot of [1, 2, 3, 4])
    await expect
      .poll(async () => ({
        current: (await operations(page, slot)).current,
        mine: (await operations(page, slot)).mine,
      }))
      .toEqual({ current: 2, mine: slot === 2 })
  expect(await request(page, 2, 'end')).toBe(true)
  await expect
    .poll(async () => (await operations(page, 2)).result)
    .toEqual({ round: 1, winner: null, winnerSeatEpoch: null })
  expect(await request(page, 2, 'restart')).toBe(true)
  await expect.poll(async () => (await facts(page)).publicState?.round).toBe(2)
  await expect.poll(async () => (await operations(page, 1)).mine).toBe(true)
  expect((await operations(page, 1)).result).toBeNull()
  expect(await request(page, 1, 'win')).toBe(true)
  for (const slot of [1, 2, 3, 4])
    await expect
      .poll(async () => (await operations(page, slot)).result)
      .toEqual({ round: 2, winner: 1, winnerSeatEpoch: 1 })
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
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
  for (const slot of [1, 2, 3, 4])
    expect(await author(page, slot)).toMatchObject({ slot, players: 4, canvas: true })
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

test('changing the editor project revokes all old document capabilities without silently leaving their room', async ({
  page,
}) => {
  await open(page)
  const before = await facts(page)
  for (const slot of [1, 2, 3, 4])
    expect(await author(page, slot)).toMatchObject({ slot, players: 4, canvas: true })
  await page.getByRole('button', { name: 'Trocar o projeto', exact: true }).click()
  await expect
    .poll(async () => (await facts(page)).editorProject)
    .toBe(`${before.editorProject}-outro-projeto`)
  await expect.poll(async () => (await facts(page)).active).toBe(0)
  // Document replacement is not a player's explicit departure. The room keeps its
  // four seats until the simulator owner decides to close it.
  expect(await facts(page)).toMatchObject({ players: 4, instances: 5 })
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(before.tick)
  for (const slot of [1, 2, 3, 4])
    await expect
      .poll(async () =>
        page
          .frameLocator(`iframe[data-player="${slot}"]`)
          .locator('body')
          .evaluate(() => {
            const read = Reflect.get(window, 'fatosDoAutor')
            if (typeof read !== 'function')
              throw new Error('O documento antigo desapareceu antes da prova.')
            try {
              read()
              return false
            } catch (error) {
              return error instanceof Error && error.name === 'AuthoringStateError'
            }
          }),
      )
      .toBe(true)
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})

test('author prototype hooks cannot capture native bindings and forged proxies are refused before property reads', async ({
  page,
}) => {
  await open(page, 'hostile')
  const attackSchema = z.object({
    detector: z.boolean(),
    calls: z.number(),
    captures: z.number(),
    proxyReads: z.number(),
    forgedDenied: z.boolean(),
  })
  async function inspect(slot: number) {
    return attackSchema.parse(
      await page
        .frameLocator(`iframe[data-player="${slot}"]`)
        .locator('body')
        .evaluate(() => {
          const inspect = Reflect.get(window, 'conferirAtaque')
          if (typeof inspect !== 'function') throw new Error('O ataque autoral não foi instalado.')
          const value: unknown = inspect()
          return value
        }),
    )
  }
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThanOrEqual(60)
  for (const slot of [1, 2, 3, 4]) {
    expect(await author(page, slot)).toMatchObject({ slot, players: 4, canvas: true })
    const observed = await inspect(slot)
    expect(observed).toMatchObject({
      detector: true,
      captures: 0,
      proxyReads: 0,
      forgedDenied: true,
    })
    expect(observed.calls).toBeGreaterThan(0)
  }
  const before = await author(page, 1)
  await page.frameLocator('iframe[data-player="1"]').locator('canvas').click()
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(async () => (await author(page, 1)).x).toBeGreaterThan(before.x + 2)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  await page.getByRole('button', { name: 'Conferir partida', exact: true }).click()
  await expect(page.locator('[data-phase="conferindo"]')).toBeVisible()
  for (const slot of [1, 2, 3, 4])
    expect(await inspect(slot)).toMatchObject({ captures: 0, proxyReads: 0, forgedDenied: true })
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})

test.describe('native touch surface', () => {
  test.use({ hasTouch: true })
  test('trusted touch actions and held directional input follow the confirmed path and release', async ({
    page,
    browserName,
  }) => {
    await open(page, 'cooperative')
    const frame = page.frameLocator('iframe[data-player="1"]')
    const right = frame.getByRole('button', { name: 'Mover para a direita', exact: true })
    await expect(right).toBeVisible()
    const before = await author(page, 1)
    await right.scrollIntoViewIfNeeded()
    const box = await right.boundingBox()
    if (!box) throw new Error('Direcional fora da tela.')
    // Playwright's cross-browser touchscreen API exposes tap, not a held finger.
    // Chromium covers a held trusted touch through its documented native input protocol;
    // Firefox/WebKit cover a held real mouse pointer and trusted touch actions below.
    if (browserName === 'chromium') {
      const device = await page.context().newCDPSession(page)
      await device.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }],
      })
      try {
        await expect(frame.locator('body')).toHaveAttribute('data-toque-real', 'true')
        await expect.poll(async () => (await author(page, 1)).x).toBeGreaterThan(before.x + 2)
      } finally {
        await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await device.detach()
      }
    } else {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      try {
        await expect.poll(async () => (await author(page, 1)).x).toBeGreaterThan(before.x + 2)
      } finally {
        await page.mouse.up()
      }
    }
    const settleTick = (await facts(page)).tick
    await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(settleTick + 12)
    const released = await author(page, 1)
    const releasedTick = (await facts(page)).tick
    await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(releasedTick + 12)
    expect((await author(page, 1)).x).toBeCloseTo(released.x, 4)
    await frame.getByRole('button', { name: 'Ação B', exact: true }).tap()
    await expect(frame.locator('body')).toHaveAttribute('data-toque-real', 'true')
    for (const slot of [1, 2, 3, 4])
      await expect
        .poll(async () => ({
          score: (await operations(page, slot)).score,
          counter: (await operations(page, slot)).counter,
          completed: (await operations(page, slot)).events.completed,
        }))
        .toEqual({ score: 2, counter: 1, completed: 1 })
    // A later tick must not repeat the action from the native click following pointerup.
    const actionTick = (await facts(page)).tick
    await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(actionTick + 12)
    expect((await operations(page, 1)).score).toBe(2)
    const size = await right.boundingBox()
    expect(size?.width).toBeGreaterThanOrEqual(48)
    expect(size?.height).toBeGreaterThanOrEqual(48)
    // Other bodies can move because the kernel resolves real collisions. All four native
    // poses must match their confirmed recipient, rather than assuming other bodies stay still.
    await inspectNativeConfirmation(page)
    await page.screenshot({
      path: test.info().outputPath('controles-kids-toque.png'),
      fullPage: true,
    })
    await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
    await expect(page.locator('[data-phase="parado"]')).toBeVisible()
    expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
  })
})

test('each saved document refuses foreign controls, server secrets and parent access while its own controls stay valid', async ({
  page,
}) => {
  await open(page, 'cooperative')
  const refusedSchema = z.object({
    foreignControls: z.boolean(),
    foreignCamera: z.boolean(),
    serverSecret: z.boolean(),
    parentDocument: z.boolean(),
    internalKeys: z.array(z.string()),
  })
  for (const slot of [1, 2, 3, 4]) {
    const refused = refusedSchema.parse(
      await page
        .frameLocator(`iframe[data-player="${slot}"]`)
        .locator('body')
        .evaluate(() => {
          const api = Reflect.get(window, 'mp')
          const engine: unknown = Reflect.get(window, 'SZGame2D')
          if (!engine || typeof engine !== 'object') throw new Error('Motor ausente.')
          const createSprite = Reflect.get(engine, 'createSprite')
          const destroySprite = Reflect.get(engine, 'destroySprite')
          if (typeof createSprite !== 'function' || typeof destroySprite !== 'function')
            throw new Error('API do motor ausente.')
          const foreign = Reflect.apply(createSprite, engine, [{ w: 16, h: 16 }])
          const other = api.myPlayer() === 4 ? 1 : api.myPlayer() + 1
          api.bindPlayer(foreign, other) // Rendering another player is permitted.
          const controlPlayer = api.usePlayerControls.bind(api)
          let foreignControls = false,
            foreignCamera = false,
            serverSecret = false,
            parentDocument = false
          try {
            controlPlayer(foreign)
          } catch {
            foreignControls = true
          }
          try {
            api.followPlayer(foreign)
          } catch {
            foreignCamera = true
          }
          try {
            api.sharedValue('secret-clock')
          } catch {
            serverSecret = true
          }
          try {
            void window.parent.document.body
          } catch {
            parentDocument = true
          }
          Reflect.apply(destroySprite, engine, [foreign])
          const internalKeys = ['context', 'state', 'connection', 'port', 'sink', 'initial'].filter(
            (key) => Reflect.has(api, key),
          )
          return { foreignControls, foreignCamera, serverSecret, parentDocument, internalKeys }
        }),
    )
    expect(refused).toEqual({
      foreignControls: true,
      foreignCamera: true,
      serverSecret: true,
      parentDocument: true,
      internalKeys: [],
    })
  }
  const before = await author(page, 1)
  await page.frameLocator('iframe[data-player="1"]').locator('canvas').click()
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(async () => (await author(page, 1)).x).toBeGreaterThan(before.x + 2)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  await inspectNativeConfirmation(page)
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})

test('one hundred saved-factory room restarts revoke old transports and retain exactly four native documents', async ({
  page,
}) => {
  test.setTimeout(600_000)
  await page.addInitScript(() => {
    const counts = { message: 0, otherListeners: 0, ports: 0, portsClosed: 0, intervals: 0, timeouts: 0, raf: 0 }
    Object.defineProperty(window, '__szDiag', { value: counts })
    const add = EventTarget.prototype.addEventListener
    const remove = EventTarget.prototype.removeEventListener
    EventTarget.prototype.addEventListener = function (type, ...rest) {
      if (this === window) type === 'message' ? counts.message++ : counts.otherListeners++
      return add.call(this, type, ...rest)
    }
    EventTarget.prototype.removeEventListener = function (type, ...rest) {
      if (this === window) type === 'message' ? counts.message-- : counts.otherListeners--
      return remove.call(this, type, ...rest)
    }
    const Channel = window.MessageChannel
    window.MessageChannel = class extends Channel {
      constructor() {
        super()
        counts.ports += 2
      }
    }
    const close = MessagePort.prototype.close
    MessagePort.prototype.close = function () {
      counts.portsClosed++
      return close.call(this)
    }
    const si = window.setInterval, ci = window.clearInterval, st = window.setTimeout, ct = window.clearTimeout
    const live = new Set()
    window.setInterval = (...a) => { const id = si(...a); live.add(id); counts.intervals = live.size; return id }
    window.clearInterval = (id) => { live.delete(id); counts.intervals = live.size; return ci(id) }
    let pendingTimeouts = 0
    window.setTimeout = (fn, ...a) => { pendingTimeouts++; counts.timeouts = pendingTimeouts; return st((...x) => { pendingTimeouts--; counts.timeouts = pendingTimeouts; typeof fn === 'function' && fn(...x) }, ...a) }
    window.clearTimeout = (id) => ct(id)
    const raf = window.requestAnimationFrame
    let pendingRaf = 0
    window.requestAnimationFrame = (cb) => { pendingRaf++; counts.raf = pendingRaf; return raf((t) => { pendingRaf--; counts.raf = pendingRaf; cb(t) }) }
  })
  await open(page)
  const resources = async () => {
    const parent = await page.evaluate(() => ({
      dom: document.querySelectorAll('*').length,
      iframes: document.querySelectorAll('iframe').length,
      ...(window as unknown as { __szDiag: Record<string, number> }).__szDiag,
    }))
    const frames = page.frames()
    const children = await Promise.all(
      frames
        .filter((f) => f !== page.mainFrame())
        .map((f) =>
          f
            .evaluate(() => (window as unknown as { __szDiag?: Record<string, number> }).__szDiag ?? null)
            .catch(() => 'inacessível'),
        ),
    )
    return { frames: frames.length, workers: page.workers().length, parent, children }
  }
  // Diagnóstico registrado ANTES de qualquer prazo: o ciclo e a fase em andamento, a duração de
  // cada fase e os últimos fatos públicos confirmados. A falha nunca lê o DOM depois do timeout.
  const started = Date.now()
  const phases: Record<string, number> = {}
  const progress = { cycle: 0, phase: 'abrir', since: started, lastFacts: '' }
  const enter = (phase: string) => {
    const now = Date.now()
    phases[progress.phase] = (phases[progress.phase] ?? 0) + now - progress.since
    progress.phase = phase
    progress.since = now
  }
  const report = (label: string) =>
    console.log(
      label,
      JSON.stringify({
        browser: test.info().project.name,
        cycle: progress.cycle,
        phase: progress.phase,
        elapsedMs: Date.now() - started,
        phaseMs: phases,
        lastFacts: progress.lastFacts,
      }),
    )
  page.on('close', () => report('ROOM_RESTART_PAGE_CLOSED'))
  for (let cycle = 1; cycle <= 100; cycle++) {
    progress.cycle = cycle
    try {
      enter('clicar-recomecar')
      await page.getByRole('button', { name: 'Recomeçar a sala', exact: true }).click()
      enter('esperar-jogando')
      await expect(page.locator('[data-phase="jogando"]')).toBeVisible({ timeout: 30_000 })
      enter('contar-quadros')
      await expect(page.locator('iframe[data-player]')).toHaveCount(4)
      enter('documentos-prontos')
      // Independent reads of mounted documents; all checks finish before the next reset.
      await Promise.all(
        [1, 2, 3, 4].map(async (slot) => {
          await expect(
            page.frameLocator(`iframe[data-player="${slot}"]`).locator('body'),
          ).toHaveAttribute('data-partida', 'pronta')
          expect(await author(page, slot)).toMatchObject({ slot, players: 4, canvas: true })
        }),
      )
      enter('fatos-da-sala')
      const current = await facts(page)
      progress.lastFacts = JSON.stringify(current)
      expect(current).toMatchObject({
        restarts: cycle,
        retiredByRoom: cycle * 4,
        active: 4,
        players: 4,
        instances: 5,
        sourceSaved: true,
      })
      enter('entre-ciclos')
      if (cycle % 10 === 0) {
        report('ROOM_RESTART_PROGRESS')
        console.log('ROOM_RESTART_RESOURCES', cycle, JSON.stringify(await resources()))
      }
    } catch (error) {
      report('ROOM_RESTART_FAILURE')
      throw new Error(`Recomeço ${cycle} (${progress.phase}): ${String(error).slice(0, 240)}`)
    }
  }
  report('ROOM_RESTART_DONE')
  const before = await author(page, 1)
  await page.frameLocator('iframe[data-player="1"]').locator('canvas').click()
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(async () => (await author(page, 1)).x).toBeGreaterThan(before.x + 2)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})

test('the independent supervisor stops a non-yielding calculation while the page remains usable', async ({
  page,
}) => {
  await open(page, undefined, false)
  await page.getByRole('button', { name: 'Conferir proteção do calculador', exact: true }).click()
  await expect(page.getByLabel('Prova do prazo')).not.toBeEmpty()
  const result = z
    .object({ reason: z.literal('RUNTIME_BUDGET_EXCEEDED'), elapsed: z.number() })
    .parse(JSON.parse((await page.getByLabel('Prova do prazo').textContent()) ?? '{}'))
  expect(result.elapsed).toBeGreaterThanOrEqual(100)
  expect(result.elapsed).toBeLessThan(1_000)
  // A fresh real room must still work after the independent fault fixture has been terminated.
  await page.getByRole('button', { name: 'Começar', exact: true }).click()
  await expect(page.locator('[data-phase="jogando"]')).toBeVisible({ timeout: 30_000 })
  await expect.poll(async () => (await facts(page)).tick).toBeGreaterThan(2)
  expect(await facts(page)).toMatchObject({ active: 4, instances: 5 })
  await page.getByRole('button', { name: 'Parar a partida', exact: true }).click()
  await expect(page.locator('[data-phase="parado"]')).toBeVisible()
  expect(await facts(page)).toMatchObject({ active: 0, instances: 0 })
})

test('a supervisor module that cannot load fails closed and releases its native worker', async ({
  page,
}) => {
  await open(page, undefined, false)
  let blocked = false
  await page.route('**/*room-supervisor*', (route) => {
    blocked = true
    return route.abort()
  })
  await page.getByRole('button', { name: 'Começar', exact: true }).click()
  await expect(page.locator('[data-phase="falhou"]')).toBeVisible({ timeout: 10_000 })
  expect(blocked).toBe(true)
  await expect(page.locator('iframe[data-player]')).toHaveCount(0)
  await expect.poll(() => page.workers().length).toBe(0)
})

test('QA: troca de quatro iframes com o documento salvo, sem sala, mede o WebKit', async ({
  page,
}) => {
  test.setTimeout(900_000)
  await open(page)
  const srcdoc = await page
    .locator('iframe[data-player="1"]')
    .evaluate((frame) => (frame as HTMLIFrameElement).srcdoc)
  console.log("IFRAME_DOC_LENGTH", srcdoc.length, (srcdoc.match(/<script/g) ?? []).length)
  const inert = `<!doctype html><script>/*${"x".repeat(srcdoc.length)}*/</script>`
  const variants = [
    { name: "salvo-com-scripts", doc: srcdoc, scripts: true },
    { name: "salvo-sem-scripts", doc: srcdoc, scripts: false },
    { name: "script-inerte-mesmo-tamanho", doc: inert, scripts: true },
  ]
  for (const variant of variants) {
    const timings = await page.evaluate(
      async ({ doc, scripts, cycles }) => {
        const out: number[] = []
        const start = performance.now()
        for (let cycle = 1; cycle <= cycles; cycle++) {
          const frames = [1, 2, 3, 4].map(() => {
            const frame = document.createElement("iframe")
            frame.sandbox.add(scripts ? "allow-scripts" : "allow-forms")
            frame.width = "480"
            frame.height = "360"
            const loaded = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }))
            frame.srcdoc = doc
            document.body.append(frame)
            return { frame, loaded }
          })
          await Promise.all(frames.map((f) => f.loaded))
          await new Promise((resolve) => setTimeout(resolve, 200))
          for (const f of frames) f.frame.remove()
          if (cycle % 10 === 0) out.push(Math.round(performance.now() - start))
        }
        return out
      },
      { doc: variant.doc, scripts: variant.scripts, cycles: 100 },
    )
    console.log("IFRAME_CHURN", test.info().project.name, variant.name, JSON.stringify(timings))
  }

})
