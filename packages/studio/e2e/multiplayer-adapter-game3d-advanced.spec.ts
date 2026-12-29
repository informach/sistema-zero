import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, type Route, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/**
 * MP-37 no navegador: quatro iframes com o runtime REAL do Jogo 3D Avançado em WebGL, o projeto
 * da criança (moldes com modelos .glb), a sala local da MP-32 e o kernel WASM qualificado. O spec
 * entrega os bytes do kernel em `/kernel.wasm`, as regras compiladas pelo compilador real (CLI
 * Bun) em `/rules.json` e o Three do repositório em `/vendor/` (sem internet). Os leitores de
 * modelo de cada tela chegam por um endereço próprio: o spec os atrasa (Jogador 2 e 3) e recusa
 * os do Jogador 4, que fica com os cubos de reserva; nada disso pode mudar o estado do kernel.
 *
 * Prova de PIXELS (o Bun prova cena e transformações). Sem o artefato do kernel o spec FALHA (não
 * pula): construa com `bun run --cwd packages/multiplayer-sim verify:reproducibility`.
 */

const repository = fileURLToPath(new URL('../../../', import.meta.url))
const threeRoot = dirname(dirname(createRequire(import.meta.url).resolve('three')))
let root: string, server: PreviewServer, url: string, kernel: Buffer, rules: string

/** Atraso dos leitores de modelo de cada tela, em ms (`null`: recusados). */
const ADDON_DELAY: Readonly<Record<string, number | null>> = { 1: 0, 2: 1500, 3: 4000, 4: null }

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
  ) as { hash: string }
  kernel = await readFile(resolve(repository, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
  if (createHash('sha256').update(kernel).digest('hex') !== verified.hash)
    throw new Error('O kernel mudou depois da qualificação.')
  rules = bun([
    resolve(
      repository,
      'packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/compile-cli.ts',
    ),
    verified.hash,
  ])
  root = await mkdtemp(join(tmpdir(), 'sz-mp-game3d-advanced-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(
    new URL('./fixtures/multiplayer-adapter-game3d-advanced', import.meta.url),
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
    basename(root).startsWith('sz-mp-game3d-advanced-')
  )
    await rm(root, { recursive: true, force: true })
})

type Point = [number, number, number]
interface Proof {
  status: string
  kernelHash: string | null
  rulesHash: string | null
  live: {
    tick: number
    heroes: Record<string, Point | null>
    lives: Record<string, number | null>
    bullets: number
    replicas: Record<string, number>
    entities: Record<string, number>
    misplaced: number
    diverged: number
    cameras: Record<string, number[]>
    modelLoaded: Record<string, boolean>
    hud: Record<string, string>
    warnings: Record<string, string[]>
    errors: string[]
  } | null
  liveFailures: string[] | null
  cycleBaseline: { postProcessing: false; geometries: number[]; textures: number[] } | null
  cycles:
    | {
        cycle: number
        kernelInstances: number
        replicas: number[]
        entities: number[]
        heroGeneration: number
        geometries: number[]
        textures: number[]
        listeners: number[]
      }[]
    | null
  error: string | null
}

const proof = async (page: Page): Promise<Proof> =>
  JSON.parse((await page.getByLabel('Dados da prova').textContent({ timeout: 2000 })) ?? '{}')

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await info.attach('prova', {
      body: JSON.stringify(
        await proof(page).catch((error) => ({ diagnosticError: String(error), url: page.url() })),
      ),
      contentType: 'application/json',
    })
})

const TYPES: Readonly<Record<string, string>> = { '.js': 'text/javascript' }

async function serveThree(route: Route, relative: string) {
  const file = resolve(threeRoot, relative)
  if (!file.startsWith(threeRoot)) return route.fulfill({ status: 404, body: 'fora do three' })
  try {
    const body = await readFile(file)
    return route.fulfill({
      body,
      contentType: TYPES[file.slice(file.lastIndexOf('.'))] ?? 'application/octet-stream',
    })
  } catch {
    return route.fulfill({ status: 404, body: 'não existe' })
  }
}

async function open(page: Page) {
  await page.route('**/kernel.wasm', (route) =>
    route.fulfill({ body: kernel, contentType: 'application/wasm' }),
  )
  await page.route('**/rules.json', (route) =>
    route.fulfill({ body: rules, contentType: 'application/json' }),
  )
  await page.route('**/vendor/three/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/vendor\/three\//, '')
    return serveThree(route, path)
  })
  await page.route('**/vendor/three-addons/**', async (route) => {
    const match = /^\/vendor\/three-addons\/(\d)\/(.+)$/.exec(
      new URL(route.request().url()).pathname,
    )
    if (!match) return route.fulfill({ status: 404, body: 'endereço inválido' })
    const delay = ADDON_DELAY[match[1]!]
    if (delay === null) return route.abort('failed')
    if (delay) await new Promise((done) => setTimeout(done, delay))
    return serveThree(route, `examples/jsm/${match[2]}`)
  })
  await page.goto(url)
  await expect(page.locator('[data-sz-mp37-status="ready"]')).toBeVisible({ timeout: 60_000 })
  expect((await proof(page)).kernelHash).toBe(createHash('sha256').update(kernel).digest('hex'))
}

async function startLive(page: Page) {
  await page.getByRole('button', { name: 'Partida ao vivo' }).click()
  await expect
    .poll(async () => (await proof(page)).live?.tick ?? 0, { timeout: 60_000 })
    .toBeGreaterThan(20)
}

type Rgb = readonly [number, number, number]
interface PixelCounts {
  own: number
  other: number
  mold: number
  head: number
  total: number
}

/**
 * Pixels renderizados de cada tela, pela captura do compositor. O anel do próprio herói é
 * amarelo, o dos outros azul; o corpo dos heróis é o laranja do MOLDE da criança.
 */
async function pixelsOf(page: Page, slot: number): Promise<PixelCounts> {
  const png = await page.locator(`[data-sz-mp-frame="${slot}"]`).screenshot()
  return page.evaluate(
    async (src) => {
      const image = new Image()
      image.src = src
      await image.decode()
      const copy = document.createElement('canvas')
      copy.width = image.width
      copy.height = image.height
      const context = copy.getContext('2d')!
      context.drawImage(image, 0, 0)
      const data = context.getImageData(0, 0, copy.width, copy.height).data
      const counts = { own: 0, other: 0, mold: 0, head: 0, total: copy.width * copy.height }
      for (let index = 0; index < data.length; index += 4) {
        const [r, g, b] = [data[index]!, data[index + 1]!, data[index + 2]!] as Rgb
        // Amarelo do anel próprio (#facc15): vermelho e verde altos, azul baixo.
        if (r > 120 && g > 90 && b < 0.35 * g && g > 0.7 * r) counts.own++
        // Azul do anel dos outros (#38bdf8): azul dominante, verde médio, vermelho baixo.
        else if (b > 140 && g > 0.55 * b && r < 0.5 * b) counts.other++
        // Laranja do molde do herói (#f97316): vermelho alto, verde médio, azul baixo.
        else if (r > 150 && g > 0.25 * r && g < 0.62 * r && b < 0.3 * r) counts.mold++
        // Cabeça do molde do herói (#fde68a): amarelo-claro, azul bem abaixo do verde.
        else if (r > 190 && g > 160 && b > 70 && b < g - 45 && r > g) counts.head++
      }
      return counts
    },
    `data:image/png;base64,${png.toString('base64')}`,
  )
}

test('partida ao vivo: moldes renderizados, teclado real, tiro, câmera própria, pausa e GLB atrasado', async ({
  page,
}, info) => {
  test.setTimeout(300_000)
  await open(page)
  await expect(page.getByRole('note')).toContainText('nada vai para a internet')
  await startLive(page)
  // As quatro telas chegam à partida (os modelos atrasados seguram o começo de 2 e 3).
  await expect
    .poll(async () => (await proof(page)).live!.modelLoaded, { timeout: 60_000 })
    .toEqual({ '1': true, '2': true, '3': true, '4': false })
  for (const slot of [1, 2, 3, 4]) {
    await expect
      .poll(async () => (await pixelsOf(page, slot)).own, { timeout: 30_000 })
      .toBeGreaterThan(40)
  }
  const counts = await Promise.all([1, 2, 3, 4].map((slot) => pixelsOf(page, slot)))
  expect(counts.reduce((total, each) => total + each.other, 0)).toBeGreaterThan(40)
  // A cabeça do molde da criança aparece em toda tela; o corpo laranja é o cubo de reserva, que só
  // a tela 4 (leitor de modelos recusado) mantém.
  for (const each of counts) expect(each.head).toBeGreaterThan(10)
  expect(counts[3]!.mold).toBeGreaterThan(200)
  await writeFile(info.outputPath('mp37-pixels.json'), `${JSON.stringify(counts, null, 2)}\n`)

  const before = (await proof(page)).live!
  // Teclado de verdade, no iframe do Jogador 1: anda para a esquerda e a câmera dele acompanha.
  await page.frameLocator('[data-sz-mp-frame="1"]').locator('canvas').click()
  await page.keyboard.down('ArrowLeft')
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[0] ?? 0, { timeout: 20_000 })
    .toBeLessThan((before.heroes['1']?.[0] ?? 0) - 1)
  await page.keyboard.up('ArrowLeft')
  await expect
    .poll(async () => {
      const live = (await proof(page)).live!
      return Math.abs((live.cameras['1']?.[0] ?? 0) - (live.heroes['1']?.[0] ?? 99))
    })
    .toBeLessThan(0.01)
  const after = (await proof(page)).live!
  for (const slot of ['2', '3']) {
    expect(after.heroes[slot]![0]).toBeCloseTo(before.heroes[slot]![0], 2)
    expect(after.cameras[slot]).toEqual(before.cameras[slot])
  }
  // Volta para a linha do herói 2 e atira (Enter): a bala nasce, acerta e a vida desce.
  await page.keyboard.down('ArrowRight')
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[0] ?? -99, { timeout: 20_000 })
    .toBeGreaterThan(-4.2)
  await page.keyboard.up('ArrowRight')
  const lifeBefore = (await proof(page)).live!.lives['2'] ?? 3
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => (await proof(page)).live!.lives['2'] ?? 3, { timeout: 20_000 })
    .toBeLessThan(lifeBefore)
  await expect.poll(async () => (await proof(page)).live!.hud['3']).toBe('Acerto de bala!')

  // Pausa de quem hospeda pelo ciclo de vida real (pauseMethod do GAME_3D_ADVANCED_LIFECYCLE).
  const frameOne = page.locator('[data-sz-mp-frame="1"]')
  const runtime = (method: 'pause' | 'resume') =>
    frameOne.evaluate((element: HTMLIFrameElement, name) => {
      const api = (element.contentWindow as unknown as Record<string, Record<string, () => void>>)
        .SZGameKit3D
      api?.[name]?.()
    }, method)
  // O herói 1 voltou encostado no herói 2: depois de soltar a tecla, as duas cápsulas ainda se
  // separam no kernel por umas trinta voltas (a correção de contato; ver "pausa de quem hospeda"
  // em `game3dAdvancedKernel.test.ts`). Esse movimento é do mundo compartilhado, e a pausa de uma
  // tela não para a sala. Antes de pausar, o herói precisa estar em repouso no kernel: a mesma
  // posição em duas fotos de voltas diferentes (o sinal é a volta do kernel, não um tempo).
  let settledAt: { tick: number; x: number } | null = null
  await expect
    .poll(
      async () => {
        const live = (await proof(page)).live!
        const x = live.heroes['1']![0]
        const resting = settledAt !== null && live.tick > settledAt.tick && x === settledAt.x
        settledAt = { tick: live.tick, x }
        return resting
      },
      { timeout: 20_000 },
    )
    .toBe(true)
  await runtime('pause')
  const pausedAt = (await proof(page)).live!
  const paused = pausedAt.heroes['1']![0]
  await page.keyboard.down('ArrowLeft')
  // Pausado, a tecla não chega ao kernel enquanto ele anda pelo menos vinte voltas.
  await expect
    .poll(async () => (await proof(page)).live!.tick, { timeout: 20_000 })
    .toBeGreaterThan(pausedAt.tick + 20)
  expect((await proof(page)).live!.heroes['1']![0]).toBeCloseTo(paused, 3)
  await page.keyboard.up('ArrowLeft')
  await runtime('resume')
  await page.keyboard.down('ArrowLeft')
  await expect
    .poll(async () => (await proof(page)).live!.heroes['1']?.[0] ?? 0, { timeout: 10_000 })
    .toBeLessThan(paused - 0.5)
  await page.keyboard.up('ArrowLeft')

  const final = (await proof(page)).live!
  expect(final.misplaced).toBe(0)
  expect(final.diverged).toBe(0)
  expect(final.errors).toEqual([])
  for (const slot of ['1', '2', '3', '4']) expect(final.replicas[slot]).toBe(final.entities[slot])
  // O orçamento de render pode ligar o modo leve (quatro telas em WebGL de software): é um aviso
  // de desempenho do motor, não um erro do jogo. Qualquer outro aviso reprova.
  const unexpected = (slot: string) =>
    final.warnings[slot]!.filter((text) => !text.includes('modo leve ligado'))
  for (const slot of ['1', '2', '3']) expect(unexpected(slot)).toEqual([])
  expect(unexpected('4').every((text) => text.includes('leitor de modelos'))).toBe(true)
  expect(final.warnings['4']!.some((text) => text.includes('leitor de modelos'))).toBe(true)
  for (const theme of ['escuro', 'claro']) {
    await page.screenshot({ path: info.outputPath(`mp37-painel-${theme}.png`), fullPage: true })
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp37-status="ready"]')).toBeVisible()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  await expect.poll(async () => (await proof(page)).liveFailures).toEqual([])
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
})

test('cem ciclos de pool, respawn e recomeço no navegador: kernel, réplicas, GPU e memória', async ({
  page,
  browserName,
}, info) => {
  test.setTimeout(600_000)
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
    .poll(
      async () => {
        const current = await proof(page)
        return current.error !== null || current.cycles?.length === 100
      },
      { timeout: 560_000, intervals: [2000] },
    )
    .toBe(true)
  const { cycles, error, cycleBaseline } = await proof(page)
  expect(error).toBeNull()
  if (!cycleBaseline) throw new Error('A medição inicial da GPU não foi produzida.')
  expect(cycleBaseline.postProcessing).toBe(false)
  const { geometries, textures } = cycleBaseline
  expect(geometries.every((count) => count > 0)).toBe(true)
  for (const sample of cycles!) {
    expect(sample.kernelInstances).toBe(5)
    expect(sample.replicas).toEqual(sample.entities)
    // A cada cinco voltas três balas recriam o herói 2 (outra geração).
    if (sample.cycle % 5 === 0) expect(sample.heroGeneration).toBeGreaterThan(1)
    expect(sample.listeners).toEqual([4, 4, 4, 4])
    sample.geometries.forEach((count, index) => {
      expect(count, `volta ${sample.cycle}, tela ${index + 1}`).toBeLessThanOrEqual(
        geometries[index]!,
      )
    })
    sample.textures.forEach((count, index) => {
      expect(count, `volta ${sample.cycle}, tela ${index + 1}`).toBeLessThanOrEqual(
        textures[index]!,
      )
    })
  }
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  const last = await heap()
  const report = {
    cycleBaseline,
    jsHeapInicio: first,
    jsHeapFim: last,
    iframes: await page.locator('[data-sz-mp-frame]').count(),
    amostras: cycles!.filter((sample) => sample.cycle % 10 === 0 || sample.cycle === 1),
  }
  await writeFile(info.outputPath('mp37-ciclos.json'), `${JSON.stringify(report, null, 2)}\n`)
  if (first !== null && last !== null) expect(last - first).toBeLessThan(64 * 1024 * 1024)
})
