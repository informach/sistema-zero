import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/**
 * MP-35 no navegador: quatro iframes com o runtime REAL do Jogo 2D Avançado, a sala local da MP-32
 * e o kernel WASM qualificado. O spec entrega os bytes do kernel em `/kernel.wasm` e as regras de
 * plataforma compiladas pelo compilador real (CLI Bun) em `/rules.json`; nada é simulado aqui.
 *
 * Sem o artefato do kernel o spec FALHA (não pula): construa com
 * `bun run --cwd packages/multiplayer-sim verify:reproducibility`.
 */

const repository = fileURLToPath(new URL('../../../', import.meta.url))
let root: string, server: PreviewServer, url: string, kernel: Buffer, rules: string

function bun(args: string[]) {
  return execFileSync('bun', ['--no-env-file', ...args], {
    cwd: repository,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  })
}

test.beforeAll(async () => {
  test.setTimeout(240_000)
  const verified = JSON.parse(
    bun([resolve(repository, 'scripts/multiplayer/qualified-kernel.ts')]),
  ) as {
    hash: string
  }
  kernel = await readFile(resolve(repository, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
  if (createHash('sha256').update(kernel).digest('hex') !== verified.hash)
    throw new Error('O kernel mudou depois da qualificação.')
  rules = bun([
    resolve(
      repository,
      'packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/game2dAdvanced/compile-cli.ts',
    ),
    verified.hash,
  ])
  root = await mkdtemp(join(tmpdir(), 'sz-mp-advanced-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(
    new URL('./fixtures/multiplayer-adapter-game2d-advanced', import.meta.url),
  )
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
  if (!address || typeof address === 'string') throw new Error('Fixture server is not listening')
  url = `http://127.0.0.1:${address.port}`
})

test.afterAll(async () => {
  if (server)
    await new Promise<void>((done, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : done())),
    )
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-mp-advanced-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Proof {
  status: string
  kernelHash: string | null
  rulesHash: string | null
  live: {
    tick: number
    heroes: Record<string, [number, number] | null>
    platformX: number | null
    replicas: Record<string, number>
    privateShown: Record<string, { entityId: number; ownerSlot: number | null; keys: string[] }[]>
    misplaced: number
    errors: string[]
    shakes: Record<string, number>
  } | null
  liveFailures: string[] | null
  cycles: { cycle: number; kernelInstances: number; entities: number; replicas: number[] }[] | null
  error: string | null
}

const proof = async (page: Page): Promise<Proof> =>
  JSON.parse((await page.getByLabel('Dados da prova').textContent()) ?? '{}')

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await info.attach('prova', {
      body: JSON.stringify(await proof(page)),
      contentType: 'application/json',
    })
})

async function open(page: Page) {
  await page.route('**/kernel.wasm', (route) =>
    route.fulfill({ body: kernel, contentType: 'application/wasm' }),
  )
  await page.route('**/rules.json', (route) =>
    route.fulfill({ body: rules, contentType: 'application/json' }),
  )
  await page.goto(url)
  await expect(page.locator('[data-sz-mp35-status="ready"]')).toBeVisible({ timeout: 60_000 })
  expect((await proof(page)).kernelHash).toBe(createHash('sha256').update(kernel).digest('hex'))
}

async function startLive(page: Page) {
  await page.getByRole('button', { name: 'Partida ao vivo' }).click()
  await expect
    .poll(async () => (await proof(page)).live?.tick ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(20)
}

/** Pixels de uma cor de réplica no canvas do iframe (o herói próprio é amarelo, os outros azuis). */
async function pixelsOf(page: Page, slot: number, rgb: readonly [number, number, number]) {
  const frame = page.frameLocator(`[data-sz-mp-frame="${slot}"]`)
  return frame.locator('canvas').evaluate((canvas: HTMLCanvasElement, color) => {
    const context = canvas.getContext('2d')
    if (!context) return 0
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    let count = 0
    for (let index = 0; index < data.length; index += 4) {
      const distance =
        Math.abs(data[index]! - color[0]) +
        Math.abs(data[index + 1]! - color[1]) +
        Math.abs(data[index + 2]! - color[2])
      if (distance < 24) count++
    }
    return count
  }, rgb)
}

const OWN_HERO = [0xfa, 0xcc, 0x15] as const
const OTHER_HERO = [0x38, 0xbd, 0xf8] as const
const PLATFORM = [0xc7, 0x92, 0x5b] as const

test('partida ao vivo: réplicas pintadas, andar e pular pelo teclado real, plataforma e privado', async ({
  page,
}, info) => {
  test.setTimeout(180_000)
  await open(page)
  await expect(page.getByRole('note')).toContainText('nada vai para a internet')
  await startLive(page)
  for (const slot of [1, 2, 3, 4]) {
    // Cada janela pinta o próprio herói em amarelo, os outros três em azul e a plataforma.
    await expect.poll(() => pixelsOf(page, slot, OWN_HERO), { timeout: 20_000 }).toBeGreaterThan(40)
    await expect.poll(() => pixelsOf(page, slot, OTHER_HERO)).toBeGreaterThan(120)
    await expect.poll(() => pixelsOf(page, slot, PLATFORM)).toBeGreaterThan(40)
  }
  const before = (await proof(page)).live!
  // Observe displacement, rather than two endpoints that can be one full period apart.
  await expect
    .poll(async () => {
      const current = (await proof(page)).live?.platformX
      return current === null || current === undefined || before.platformX === null
        ? 0
        : Math.abs(current - before.platformX)
    })
    .toBeGreaterThan(0.01)
  // Teclado de verdade, no iframe do Jogador 1: anda para a esquerda.
  await page.frameLocator('[data-sz-mp-frame="1"]').locator('canvas').click()
  await page.keyboard.down('ArrowLeft')
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[0] ?? 0, { timeout: 20_000 })
    .toBeLessThan((before.heroes['1']?.[0] ?? 0) - 0.5)
  await page.keyboard.up('ArrowLeft')
  // Pula: sobe pelo kernel e volta ao chão.
  const ground = (await proof(page)).live!.heroes['1']![1]
  await page.keyboard.press('Space')
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[1] ?? 0, {
      timeout: 10_000,
      intervals: [50],
    })
    .toBeGreaterThan(ground + 1)
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[1] ?? 0, { timeout: 10_000 })
    .toBeLessThan(ground + 0.05)
  const after = (await proof(page)).live!
  // Só o herói 1 se mexeu pelo teclado (o 4 anda com a plataforma, por isso fica de fora).
  for (const slot of ['2', '3']) {
    expect(after.heroes[slot]![0]).toBeCloseTo(before.heroes[slot]![0], 2)
  }
  for (const [slot, shown] of Object.entries(after.privateShown)) {
    for (const entity of shown) if (entity.keys.length) expect(entity.ownerSlot).toBe(Number(slot))
    // E o próprio herói de cada janela traz o campo privado do dono.
    const own = shown.find((entity) => entity.entityId === Number(slot))
    expect(own?.keys).toContain('private.token')
  }
  expect(after.misplaced).toBe(0)
  expect(after.errors).toEqual([])
  for (const theme of ['escuro', 'claro']) {
    await page.screenshot({ path: info.outputPath(`mp35-painel-${theme}.png`), fullPage: true })
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp35-status="ready"]')).toBeVisible()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  await expect.poll(async () => (await proof(page)).liveFailures).toEqual([])
  expect((await proof(page)).error).toBeNull()
})

test('acessibilidade: sem violações Axe sérias ou críticas, nos dois temas, com as telas abertas', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await open(page)
  await startLive(page)
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(4)
  for (const theme of ['escuro', 'claro']) {
    const results = await new AxeBuilder({ page }).analyze()
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
      theme,
    ).toEqual([])
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect.poll(async () => (await proof(page)).liveFailures).toEqual([])
  expect((await proof(page)).error).toBeNull()
})

test('cem recomeços e dez encerramentos no navegador: kernel, réplicas, iframes e memória', async ({
  page,
  browserName,
}, info) => {
  test.setTimeout(300_000)
  await open(page)
  const heap = async () => {
    if (browserName !== 'chromium') return null
    const client = await page.context().newCDPSession(page)
    await client.send('Performance.enable')
    await client.send('HeapProfiler.collectGarbage')
    const metrics = await client.send('Performance.getMetrics')
    await client.detach()
    return metrics.metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? null
  }
  const first = await heap()
  await page.getByRole('button', { name: 'Recomeçar cem vezes' }).click()
  await expect
    .poll(async () => (await proof(page)).cycles?.length ?? 0, {
      timeout: 240_000,
      intervals: [2000],
    })
    .toBe(100)
  const { cycles, error } = await proof(page)
  expect(error).toBeNull()
  for (const sample of cycles!) {
    expect(sample.entities).toBeGreaterThan(0)
    expect(sample.kernelInstances).toBe(5)
    expect(sample.replicas).toEqual([
      sample.entities,
      sample.entities,
      sample.entities,
      sample.entities,
    ])
  }
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  const last = await heap()
  const report = {
    jsHeapInicio: first,
    jsHeapFim: last,
    iframes: await page.locator('[data-sz-mp-frame]').count(),
    amostras: cycles!.filter((sample) => sample.cycle % 10 === 0 || sample.cycle === 1),
  }
  await writeFile(info.outputPath('mp35-ciclos.json'), `${JSON.stringify(report, null, 2)}\n`)
  if (first !== null && last !== null) expect(last - first).toBeLessThan(64 * 1024 * 1024)
})
