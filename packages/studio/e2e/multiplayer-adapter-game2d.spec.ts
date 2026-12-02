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
 * MP-33 no navegador: o núcleo do harness com quatro iframes do Jogo 2D real, a sala local da
 * MP-32 e o kernel WASM qualificado. O spec entrega os bytes do kernel em `/kernel.wasm` e as
 * regras compiladas pelo compilador real (CLI Bun) em `/rules.json`; nada é simulado aqui.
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
    resolve(repository, 'packages/studio/tests/multiplayer/compile-fixtures.ts'),
    verified.hash,
  ])
  root = await mkdtemp(join(tmpdir(), 'sz-mp-adapter-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-adapter-game2d', import.meta.url))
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
    basename(root).startsWith('sz-mp-adapter-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Check {
  name: string
  scenario: string
  passed: boolean
  detail: string | null
}
interface Proof {
  status: string
  kernelHash: string | null
  evidences: {
    mode: string
    passed: boolean
    environment: string
    scope: string
    checks: Check[]
    stateHashes: Record<string, { kernel: string; presentation: string }>
    artifactHashes: Record<string, string>
    pending: string[]
  }[]
  cycles: {
    samples: {
      cycle: number
      kind: string
      kernelInstances: number
      entities: number
      replicas: number[]
      listenerDelta: number[]
    }[]
    failures: string[]
  } | null
  liveFailures: string[] | null
  live: {
    tick: number
    heroes: Record<string, [number, number] | null>
    privateShown: Record<string, { entityId: number; ownerSlot: number | null; keys: string[] }[]>
    replicas: Record<string, number>
  } | null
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
  await page.goto(`${url}?engine=${encodeURIComponent(test.info().project.name)}`)
  await expect(page.locator('[data-sz-mp33-status="ready"]')).toBeVisible({ timeout: 60_000 })
  expect((await proof(page)).kernelHash).toBe(createHash('sha256').update(kernel).digest('hex'))
}

/**
 * Pixels pintados no canvas de um iframe, fora do fundo do palco e fora do sprite de cenário do
 * jogo individual (64×24 em x 16, y 320): sobram as réplicas da partida.
 */
async function paintedPixels(page: Page, slot: number) {
  const frame = page.frameLocator(`[data-sz-mp-frame="${slot}"]`)
  return frame.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d')
    if (!context) return 0
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    let painted = 0
    for (let index = 0; index < data.length; index += 4) {
      const x = (index / 4) % canvas.width
      const y = Math.floor(index / 4 / canvas.width)
      if (x >= 14 && x < 82 && y >= 318 && y < 346) continue
      const [r, g, b] = [data[index]!, data[index + 1]!, data[index + 2]!]
      // O fundo do palco é #11172a.
      if (Math.abs(r - 0x11) + Math.abs(g - 0x17) + Math.abs(b - 0x2a) > 60) painted++
    }
    return painted
  })
}

test('o harness aprova o Jogo 2D nos três modos, com o runtime real no Chromium', async ({
  page,
}, info) => {
  test.setTimeout(300_000)
  await open(page)
  await expect(page.getByRole('note')).toContainText('nada vai para a internet')
  await page.getByRole('button', { name: 'Verificar os três modos' }).click()
  await expect
    .poll(async () => (await proof(page)).evidences.length, { timeout: 240_000, intervals: [2000] })
    .toBe(3)
  await expect(page.locator('[data-sz-mp33-status="ready"]')).toBeVisible({ timeout: 60_000 })
  const { evidences, error } = await proof(page)
  expect(error).toBeNull()
  const failures = evidences.flatMap((evidence) =>
    evidence.checks
      .filter((check) => !check.passed)
      .map((check) => `${evidence.mode}/${check.scenario}/${check.name}: ${check.detail}`),
  )
  expect(failures).toEqual([])
  for (const evidence of evidences) {
    expect(evidence).toMatchObject({ passed: true, environment: info.project.name, scope: 'local' })
    expect(evidence.pending.length).toBeGreaterThan(0)
  }
  const summary = evidences.map((evidence) => ({
    engineId: 'game-2d',
    mode: evidence.mode,
    target: 'browser',
    environment: evidence.environment,
    scope: evidence.scope,
    passed: evidence.passed,
    checks: evidence.checks.length,
    stateHashes: evidence.stateHashes,
    artifactHashes: evidence.artifactHashes,
    pending: evidence.pending,
  }))
  await writeFile(info.outputPath('mp33-evidencias.json'), `${JSON.stringify(summary, null, 2)}\n`)
})

test('partida ao vivo: canvas pintados, teclado só move o próprio herói, privado só na própria janela', async ({
  page,
}, info) => {
  test.setTimeout(180_000)
  await open(page)
  await page.getByRole('button', { name: 'Partida ao vivo' }).click()
  await expect
    .poll(async () => (await proof(page)).live?.tick ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(20)
  for (const slot of [1, 2, 3, 4]) {
    await expect.poll(() => paintedPixels(page, slot), { timeout: 20_000 }).toBeGreaterThan(200)
  }
  const before = (await proof(page)).live!
  // Teclado de verdade, no iframe do Jogador 1.
  await page.frameLocator('[data-sz-mp-frame="1"]').locator('canvas').click()
  await page.keyboard.down('ArrowLeft')
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[0] ?? 0, { timeout: 20_000 })
    .toBeLessThan((before.heroes['1']?.[0] ?? 0) - 0.5)
  await page.keyboard.up('ArrowLeft')
  const after = (await proof(page)).live!
  for (const slot of ['2', '3', '4'])
    expect(after.heroes[slot]).toEqual(before.heroes[slot] ?? null)
  // O campo privado do herói chega só à janela do dono.
  for (const [slot, shown] of Object.entries(after.privateShown)) {
    for (const entity of shown) if (entity.keys.length) expect(entity.ownerSlot).toBe(Number(slot))
  }
  expect(after.privateShown['1']!.some((entity) => entity.keys.includes('private.token'))).toBe(
    true,
  )
  for (const theme of ['escuro', 'claro']) {
    await page.screenshot({ path: info.outputPath(`mp33-painel-${theme}.png`), fullPage: true })
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp33-status="ready"]')).toBeVisible()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  // As checagens do harness valeram também durante a partida ao vivo.
  await expect.poll(async () => (await proof(page)).liveFailures).toEqual([])
  expect((await proof(page)).error).toBeNull()
})

test('acessibilidade: sem violações Axe sérias ou críticas, nos dois temas, com as telas abertas', async ({
  page,
}) => {
  test.setTimeout(120_000)
  await open(page)
  await page.getByRole('button', { name: 'Partida ao vivo' }).click()
  await expect.poll(async () => (await proof(page)).live?.tick ?? 0).toBeGreaterThan(5)
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(4)
  for (const theme of ['escuro', 'claro']) {
    // Inclui os quatro iframes do jogo (canvas do palco e a descrição para leitor de tela).
    const results = await new AxeBuilder({ page }).analyze()
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
      theme,
    ).toEqual([])
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp33-status="ready"]')).toBeVisible()
})

test('cem recomeços e dez encerramentos no navegador: réplicas, listeners, kernel e memória', async ({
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
    .poll(async () => (await proof(page)).cycles?.samples.length ?? 0, {
      timeout: 240_000,
      intervals: [2000],
    })
    .toBe(100)
  const { cycles } = await proof(page)
  expect(cycles!.failures).toEqual([])
  const listeners = cycles!.samples[0]!.listenerDelta
  for (const sample of cycles!.samples) {
    expect(sample.kernelInstances).toBe(5)
    expect(sample.replicas).toEqual([
      sample.entities,
      sample.entities,
      sample.entities,
      sample.entities,
    ])
    expect(sample.listenerDelta).toEqual(listeners)
  }
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  expect(page.workers()).toHaveLength(0)
  const last = await heap()
  const report = {
    jsHeapInicio: first,
    jsHeapFim: last,
    workers: page.workers().length,
    iframes: await page.locator('[data-sz-mp-frame]').count(),
    amostras: cycles!.samples.filter((sample) => sample.cycle % 10 === 0 || sample.cycle === 1),
  }
  await writeFile(info.outputPath('mp33-ciclos.json'), `${JSON.stringify(report, null, 2)}\n`)
  if (first !== null && last !== null) expect(last - first).toBeLessThan(64 * 1024 * 1024)
})
