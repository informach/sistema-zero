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
 * MP-32 no navegador: o painel real, a sala real num Worker real e o kernel WASM real. O spec só
 * entrega os bytes do kernel qualificado em `/kernel.wasm`; nada da sala é simulado aqui.
 *
 * Sem o artefato o spec FALHA (não pula): construa com
 * `bun run --cwd packages/multiplayer-sim verify:reproducibility`.
 */

const repository = fileURLToPath(new URL('../../../', import.meta.url))
let root: string, server: PreviewServer, url: string, kernel: Buffer

async function qualifiedKernel(): Promise<Buffer> {
  const verified = JSON.parse(
    execFileSync(
      'bun',
      ['--no-env-file', resolve(repository, 'scripts/multiplayer/qualified-kernel.ts')],
      { cwd: repository, encoding: 'utf8', windowsHide: true },
    ),
  ) as { hash: string }
  const bytes = await readFile(resolve(repository, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (hash !== verified.hash) throw new Error('O kernel mudou depois da qualificação.')
  return bytes
}

test.beforeAll(async () => {
  test.setTimeout(180_000)
  kernel = await qualifiedKernel()
  root = await mkdtemp(join(tmpdir(), 'sz-mp-simulator-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-simulator', import.meta.url))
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
    basename(root).startsWith('sz-mp-simulator-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Proof {
  scenario: string
  kernelHash: string | null
  snapshot: {
    stats: {
      status: string
      generation: number
      tick: number
      players: number[]
      liveKernelInstances: number
      queues: {
        inputs: Record<string, number>
        commands: number
        pendingActions: number
        downlinkMessages: Record<string, number>
        downlinkBytes: Record<string, number>
      }
    }
    views: Record<
      string,
      {
        slot: number
        tick: number
        confirmed: {
          publicState: {
            entities: {
              entityId: number
              ownerSlot: number | null
              fields: { fieldId: string }[]
            }[]
          }
          privateState: {
            playerSlot: number
            lastInputSeq: number | null
            entities: {
              ownerSlot: number | null
              definitionId: string
              fields: { fieldId: string; value: unknown }[]
            }[]
          }
        } | null
        actions: { action: string; state: string }[]
      }
    >
  } | null
}

const proof = async (page: Page): Promise<Proof> =>
  JSON.parse((await page.getByLabel('Dados da prova').textContent()) ?? '{}')

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await info.attach('estado-da-sala', {
      body: JSON.stringify(await proof(page)),
      contentType: 'application/json',
    })
})

async function open(page: Page) {
  await page.route('**/kernel.wasm', (route) =>
    route.fulfill({ body: kernel, contentType: 'application/wasm' }),
  )
  await page.goto(url)
  await expect(page.locator('[data-sz-mp-status="lobby"]')).toBeVisible({ timeout: 30_000 })
  await expect.poll(async () => (await proof(page)).snapshot?.stats.players ?? []).toEqual([1, 2])
}

async function start(page: Page) {
  await page.getByRole('button', { name: 'Começar' }).click()
  await expect(page.locator('[data-sz-mp-status="running"]')).toBeVisible({ timeout: 30_000 })
}

const lastInput = async (page: Page, slot: number) =>
  (await proof(page)).snapshot?.views[slot]?.confirmed?.privateState.lastInputSeq ?? null

test('painel real com o kernel real: entrar, começar, mover pelo teclado, pausar e recomeçar', async ({
  page,
}) => {
  await open(page)
  await expect(page.getByRole('note')).toContainText('nada vai para a internet')
  expect((await proof(page)).kernelHash).toBe(createHash('sha256').update(kernel).digest('hex'))
  await page.getByRole('button', { name: 'Entrar: Jogador 3' }).click()
  await expect.poll(async () => (await proof(page)).snapshot?.stats.players).toEqual([1, 2, 3])
  await start(page)
  expect((await proof(page)).snapshot?.stats.liveKernelInstances).toBe(4)

  // Teclado: o foco vai para o painel e as teclas 1 a 4 trocam o jogador controlado.
  await page.locator('[data-sz-mp-focus="1"]').focus()
  await page.keyboard.press('2')
  await expect(page.locator('[data-sz-mp-focus="2"]')).toHaveAttribute('aria-pressed', 'true')
  expect(await lastInput(page, 2)).toBeNull()
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => lastInput(page, 2), { timeout: 10_000 }).not.toBeNull()
  await page.keyboard.up('ArrowRight')
  // Só o jogador 2 mandou controle.
  expect(await lastInput(page, 1)).toBeNull()
  expect(await lastInput(page, 3)).toBeNull()

  // Pausar e continuar pelo teclado.
  await page.getByRole('button', { name: 'Pausar' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-sz-mp-status="paused"]')).toBeVisible()
  const paused = (await proof(page)).snapshot!.stats.tick
  await page.waitForTimeout(500)
  expect((await proof(page)).snapshot!.stats.tick).toBe(paused)
  await page.getByRole('button', { name: 'Continuar' }).focus()
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => (await proof(page)).snapshot!.stats.tick)
    .toBeGreaterThan(paused + 5)

  const generation = (await proof(page)).snapshot!.stats.generation
  await page.getByRole('button', { name: 'Recomeçar' }).click()
  await expect.poll(async () => (await proof(page)).snapshot!.stats.generation).toBe(generation + 1)
  await expect(page.locator('[data-sz-mp-status="running"]')).toBeVisible()
  expect(await lastInput(page, 2)).toBeNull()
})

/** Velocidade horizontal confirmada do personagem de uma vaga (entidade dona da vaga com corpo). */
const speed = async (page: Page, slot: number) => {
  const view = (await proof(page)).snapshot?.views[slot]
  const own = view?.confirmed?.publicState.entities.find(
    (entity) =>
      entity.ownerSlot === slot && Array.isArray((entity as { velocity?: number[] }).velocity),
  ) as { velocity: number[] } | undefined
  return own ? Math.abs(own.velocity[0]!) : null
}

test('soltar a tecla para o personagem, mesmo com o foco fora do painel', async ({ page }) => {
  await open(page)
  await start(page)
  await page.locator('[data-sz-mp-focus="1"]').focus()
  await page.keyboard.press('2')
  await page.keyboard.down('ArrowRight')
  await expect.poll(() => speed(page, 2), { timeout: 10_000 }).toBeGreaterThan(0)
  // O foco sai do painel antes de soltar a tecla.
  await page.getByRole('button', { name: 'Cartas ocultas' }).focus()
  await page.keyboard.up('ArrowRight')
  await expect.poll(() => speed(page, 2), { timeout: 10_000 }).toBe(0)
  // Um toque de teclado no direcional anda um passo e para sozinho.
  const before = (await lastInput(page, 2)) ?? 0
  await page.locator('[data-sz-mp-pad="right"]').focus()
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => (await lastInput(page, 2)) ?? 0, { timeout: 10_000 })
    .toBeGreaterThan(before)
  await expect.poll(() => speed(page, 2), { timeout: 10_000 }).toBe(0)
})

test('entrar no meio da partida não para a sala', async ({ page }) => {
  await open(page)
  await start(page)
  const tick = (await proof(page)).snapshot!.stats.tick
  await page.getByRole('button', { name: 'Entrar: Jogador 3' }).click()
  // O 2D desta sala só admite no lobby: o pedido espera, sem ocupar vaga e sem parar a sala.
  await expect
    .poll(async () => (await proof(page)).snapshot?.stats.tick ?? 0)
    .toBeGreaterThan(tick + 30)
  expect((await proof(page)).snapshot!.stats.status).toBe('running')
  await expect(page.locator('[data-sz-mp-seat="3"]')).toContainText('Esperando para entrar')
})

test('entrar na janela de ponto seguro: o novo jogador ganha visão e a sala segue', async ({
  page,
}) => {
  await open(page)
  await page.getByRole('button', { name: 'Blocos 3D' }).click()
  await expect.poll(async () => (await proof(page)).scenario).toBe('voxel')
  await expect(page.locator('[data-sz-mp-status="lobby"]')).toBeVisible({ timeout: 30_000 })
  await expect.poll(async () => (await proof(page)).snapshot?.stats.players ?? []).toEqual([1, 2])
  await start(page)
  // A fase cooperativa admite nos primeiros 30 ticks (1 s).
  await page.getByRole('button', { name: 'Entrar: Jogador 3' }).click()
  await expect.poll(async () => (await proof(page)).snapshot?.stats.players).toEqual([1, 2, 3])
  await expect
    .poll(async () => (await proof(page)).snapshot?.views[3]?.confirmed?.privateState.playerSlot, {
      timeout: 15_000,
    })
    .toBe(3)
  expect((await proof(page)).snapshot!.stats.status).toBe('running')
  expect((await proof(page)).snapshot!.stats.liveKernelInstances).toBe(4)
})

test.describe('toque', () => {
  test.skip(
    ({ browserName }) => browserName === 'firefox',
    'O Firefox do Playwright não oferece contexto de toque.',
  )
  test.use({ hasTouch: true })
  test('tocar escolhe o jogador, o direcional move e o botão pede a ação', async ({
    page,
    browserName,
  }) => {
    await open(page)
    await start(page)
    await page.locator('[data-sz-mp-focus="2"]').tap()
    await expect(page.locator('[data-sz-mp-focus="2"]')).toHaveAttribute('aria-pressed', 'true')
    // Segurar o direcional com um toque de verdade (eventos de toque do Chromium, não sintéticos).
    const pad = page.locator('[data-sz-mp-pad="right"]')
    await pad.scrollIntoViewIfNeeded()
    const box = (await pad.boundingBox())!
    if (browserName === 'chromium') {
      const touch = await page.context().newCDPSession(page)
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
      await expect(pad).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(() => lastInput(page, 2), { timeout: 10_000 }).not.toBeNull()
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await touch.detach()
    } else {
      // Native WebKit touchscreen input, without a Chromium-only CDP channel.
      await pad.tap()
      await expect.poll(() => lastInput(page, 2), { timeout: 10_000 }).not.toBeNull()
    }
    await expect(pad).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: 'Fazer "fire"' }).tap()
    await expect
      .poll(async () => (await proof(page)).snapshot?.views[2]?.actions.at(-1)?.state)
      .toMatch(/accepted|refused/)
    // A ação confirmável foi respondida pelo kernel (o primeiro resultado vale).
    expect((await proof(page)).snapshot?.views[2]?.actions.at(-1)?.action).toBe('fire')
  })
})

test('cartas ocultas: cada janela mostra só a carta da própria vaga', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Cartas ocultas' }).click()
  await expect(page.locator('[data-sz-mp-status="lobby"]')).toBeVisible({ timeout: 30_000 })
  await expect.poll(async () => (await proof(page)).scenario).toBe('cards')
  await page.getByRole('button', { name: 'Entrar: Jogador 3' }).click()
  await page.getByRole('button', { name: 'Entrar: Jogador 4' }).click()
  await start(page)
  for (const slot of [1, 2, 3, 4])
    await expect(page.locator(`[data-sz-mp-private="${slot}"]`)).toContainText(
      /Só você vê: Carta \d/,
    )
  const { snapshot } = await proof(page)
  for (const slot of ['1', '2', '3', '4']) {
    const view = snapshot!.views[slot]!
    expect(view.confirmed!.privateState.playerSlot).toBe(Number(slot))
    // Os dados privados de cada janela são só da própria vaga...
    for (const entity of view.confirmed!.privateState.entities)
      expect(entity.ownerSlot).toBe(Number(slot))
    // ...e no estado público nenhuma mão mostra a carta.
    for (const entity of view.confirmed!.publicState.entities)
      expect(entity.fields.some((field) => field.fieldId === 'card')).toBe(false)
    // Cada janela tem uma linha privada só (a própria carta).
    await expect(page.locator(`[data-sz-mp-seat="${slot}"] [data-sz-mp-private]`)).toHaveCount(1)
  }
  const text = JSON.stringify(snapshot)
  expect(/authoritativeFrame|checkpoint|privateStates|diagnostics|seed|deck-count/.test(text)).toBe(
    false,
  )
})

test('acessibilidade: sem violações Axe sérias ou críticas, nos dois temas', async ({ page }) => {
  await open(page)
  await start(page)
  // Audit a stable screen: Axe itself can block the page while the Worker keeps running.
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await expect(page.locator('[data-sz-mp-status="paused"]')).toBeVisible()
  for (const theme of ['escuro', 'claro']) {
    const results = await new AxeBuilder({ page }).include('[data-sz-mp-simulator]').analyze()
    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    )
    expect(blocking, theme).toEqual([])
    await page.screenshot({
      path: test.info().outputPath(`painel-${theme}.png`),
      fullPage: true,
    })
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
})

test('a mensagem de falha mantém contraste nos dois temas', async ({ page }) => {
  await open(page)
  await start(page)
  // Deliver a Worker failure to the real supervisor. This exercises the actual
  // failure UI and termination path without substituting the room or its kernel.
  await page.evaluate(() => {
    Worker.prototype.postMessage = new Proxy(Worker.prototype.postMessage, {
      apply(post, worker: Worker, args) {
        if ((args[0] as { method?: string })?.method === 'step') {
          worker.dispatchEvent(new ErrorEvent('error', { cancelable: true, message: 'QA: Worker' }))
          return
        }
        return Reflect.apply(post, worker, args)
      },
    })
  })
  await expect(page.locator('[data-sz-mp-status="failed"]')).toBeVisible()
  for (const theme of ['escuro', 'claro']) {
    const results = await new AxeBuilder({ page }).include('[data-sz-mp-simulator]').analyze()
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
      theme,
    ).toEqual([])
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
})

test('100 ciclos de recomeçar e 10 de encerrar: Workers, filas e memória voltam ao normal', async ({
  page,
  browserName,
}, testInfo) => {
  test.setTimeout(900_000)
  await open(page)
  await start(page)
  const measure = async (label: string) => {
    let metrics: { metrics: { name: string; value: number }[] } | null = null
    if (browserName === 'chromium') {
      const client = await page.context().newCDPSession(page)
      await client.send('Performance.enable')
      await client.send('HeapProfiler.collectGarbage')
      metrics = await client.send('Performance.getMetrics').catch(() => null)
      await client.detach()
    }
    return {
      label,
      workers: page.workers().length,
      memoryBytes: await page.evaluate(() => window.szMeasureMemory?.() ?? null),
      pageHeapBytes:
        metrics?.metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? null,
      stats: (await proof(page)).snapshot?.stats ?? null,
    }
  }
  await page.waitForTimeout(500)
  const samples = [await measure('início')]
  for (let cycle = 1; cycle <= 100; cycle++) {
    const generation = (await proof(page)).snapshot!.stats.generation
    await page.getByRole('button', { name: 'Recomeçar' }).click()
    await expect
      .poll(async () => (await proof(page)).snapshot?.stats.generation, { timeout: 30_000 })
      .toBe(generation + 1)
    await expect(page.locator('[data-sz-mp-status="running"]')).toBeVisible({ timeout: 30_000 })
    const stats = (await proof(page)).snapshot!.stats
    expect(stats.liveKernelInstances).toBe(3)
    expect(stats.queues.commands + stats.queues.pendingActions).toBe(0)
    expect(Object.values(stats.queues.inputs).every((n) => n === 0)).toBe(true)
    if (cycle % 25 === 0) samples.push(await measure(`depois de ${cycle} recomeços`))
  }
  for (let cycle = 1; cycle <= 10; cycle++) {
    await page.getByRole('button', { name: 'Encerrar' }).click()
    await expect(page.getByRole('button', { name: 'Abrir de novo' })).toBeVisible()
    await expect.poll(() => page.workers().length).toBe(0)
    await page.getByRole('button', { name: 'Abrir de novo' }).click()
    await expect(page.locator('[data-sz-mp-status="lobby"]')).toBeVisible({ timeout: 30_000 })
    await start(page)
  }
  await page.waitForTimeout(500)
  samples.push(await measure('depois de 10 encerramentos'))
  await writeFile(
    testInfo.outputPath('mp32-navegador.json'),
    `${JSON.stringify(samples, null, 2)}\n`,
  )
  await testInfo.attach('mp32-navegador.json', {
    body: JSON.stringify(samples, null, 2),
    contentType: 'application/json',
  })
  // One supervisor owns one calculator. Both disappear on close above; neither accumulates.
  for (const sample of samples) {
    expect(sample.workers).toBeGreaterThanOrEqual(1)
    expect(sample.workers).toBeLessThanOrEqual(2)
    expect(sample.stats?.liveKernelInstances).toBe(3)
  }
  const first = samples[0]!
  const last = samples.at(-1)!
  // Optional page-memory readings do not measure the Worker's WASM allocations.
  // Worker termination and the real Bun lifecycle tests cover those resources.
  if (first.memoryBytes !== null && last.memoryBytes !== null)
    expect(last.memoryBytes - first.memoryBytes).toBeLessThan(2 * 5 * 32 * 1024 * 1024)
  if (first.pageHeapBytes !== null && last.pageHeapBytes !== null)
    expect(last.pageHeapBytes - first.pageHeapBytes).toBeLessThan(32 * 1024 * 1024)
})
