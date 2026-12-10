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
 * MP-38 no navegador: quatro iframes com o runtime REAL do Mundo 3D em WebGL, o mundo da criança
 * (a pessoa com o modelo .glb do Molda), a sala local da MP-32 e o kernel WASM qualificado. O spec
 * entrega os bytes do kernel em `/kernel.wasm`, as regras da sala com o mapa publicado (a foto do
 * mundo, pelo compilador real numa CLI Bun) em `/rules.json` e o Three do repositório em `/vendor/`
 * (sem internet). Os leitores de modelo de cada tela chegam por um endereço próprio: o spec os
 * atrasa (Jogador 2 e 3) e recusa os do Jogador 4, que fica com o boneco; nada disso pode mudar o
 * estado do kernel.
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
      'packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/world3d/compile-cli.ts',
    ),
    verified.hash,
  ])
  root = await mkdtemp(join(tmpdir(), 'sz-mp-world3d-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-adapter-world3d', import.meta.url))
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
    basename(root).startsWith('sz-mp-world3d-')
  )
    await rm(root, { recursive: true, force: true })
})

type Point = [number, number, number]
interface Proof {
  status: string
  kernelHash: string | null
  rulesHash: string | null
  terrainHash: string | null
  live: {
    tick: number
    avatars: Record<string, Point | null>
    lives: Record<string, number | null>
    flags: number
    stones: number
    replicas: Record<string, number>
    entities: Record<string, number>
    misplaced: number
    diverged: number
    cameras: Record<string, number[]>
    modelLoaded: Record<string, boolean>
    suspended: Record<string, boolean>
    personal: Record<string, { camera: string; tool: string | null; selected: number | null }>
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
        flags: number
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
  await expect(page.locator('[data-sz-mp38-status="ready"]')).toBeVisible({ timeout: 60_000 })
  const current = await proof(page)
  expect(current.kernelHash).toBe(createHash('sha256').update(kernel).digest('hex'))
  expect(current.terrainHash).toMatch(/^[0-9a-f]{64}$/)
}

async function startLive(page: Page) {
  await page.getByRole('button', { name: 'Partida ao vivo' }).click()
  await expect
    .poll(async () => (await proof(page)).live?.tick ?? 0, { timeout: 90_000 })
    .toBeGreaterThan(20)
}

/** Chama uma API de quem hospeda no runtime da tela. */
function runtime(page: Page, slot: number, method: string) {
  return page
    .locator(`[data-sz-mp-frame="${slot}"]`)
    .evaluate((element: HTMLIFrameElement, name) => {
      const api = (
        element.contentWindow as unknown as Record<string, Record<string, () => unknown>>
      ).SZWorld3D
      return api?.[name]?.()
    }, method)
}

/** Liga ou desliga a camada de apresentação da tela (só para medir os pixels dela). */
function layerVisible(page: Page, slot: number, visible: boolean) {
  return page
    .locator(`[data-sz-mp-frame="${slot}"]`)
    .evaluate(async (element: HTMLIFrameElement, on) => {
      const win = element.contentWindow as unknown as Window & {
        SZWorld3D: {
          currentScene(): { scene: { getObjectByName(name: string): { visible: boolean } | null } }
        }
      }
      const layer = win.SZWorld3D.currentScene().scene.getObjectByName('sz-apresentacao')
      if (layer) layer.visible = on
      await new Promise((done) =>
        win.requestAnimationFrame(() => win.requestAnimationFrame(() => done(null))),
      )
    }, visible)
}

interface PixelCounts {
  /** Pixels que a camada de réplicas desenha (com ela menos sem ela). */
  replicas: number
  /** Desses, os do amarelo do anel próprio (#facc15). */
  own: number
  /** Desses, os do azul dos outros avatares e anéis (#38bdf8). */
  other: number
  total: number
  /** As cores mais comuns entre os pixels das réplicas (para o relatório). */
  colors: Array<[string, number]>
}

/**
 * Os pixels das réplicas de uma tela: o mundo pausado (nada anima), uma captura com a camada e
 * outra sem; o que muda é o que a camada desenha.
 */
async function replicaPixels(page: Page, slot: number): Promise<PixelCounts> {
  await runtime(page, slot, 'pause')
  const frame = page.locator(`[data-sz-mp-frame="${slot}"]`)
  try {
    await page.waitForTimeout(300)
    const shown = await frame.screenshot()
    await layerVisible(page, slot, false)
    const hidden = await frame.screenshot()
    await layerVisible(page, slot, true)
    return await page.evaluate(
      async ([a, b]) => {
        const read = async (src: string) => {
          const image = new Image()
          image.src = src
          await image.decode()
          const copy = document.createElement('canvas')
          copy.width = image.width
          copy.height = image.height
          const context = copy.getContext('2d')!
          context.drawImage(image, 0, 0)
          return context.getImageData(0, 0, copy.width, copy.height)
        }
        const [withLayer, without] = [await read(a!), await read(b!)]
        const counts = {
          replicas: 0,
          own: 0,
          other: 0,
          total: withLayer.width * withLayer.height,
          colors: [] as Array<[string, number]>,
        }
        const histogram = new Map<string, number>()
        for (let index = 0; index < withLayer.data.length; index += 4) {
          const r = withLayer.data[index]!
          const g = withLayer.data[index + 1]!
          const bl = withLayer.data[index + 2]!
          const delta =
            Math.abs(r - without.data[index]!) +
            Math.abs(g - without.data[index + 1]!) +
            Math.abs(bl - without.data[index + 2]!)
          if (delta < 40) continue
          counts.replicas++
          const bucket = [r, g, bl].map((value) => (value >> 5) << 5).join(',')
          histogram.set(bucket, (histogram.get(bucket) ?? 0) + 1)
          // Pelo matiz, não pelo brilho: a luz do mundo escurece as cores (o amarelo chega perto de
          // 100,70,10 e o azul de 10,70,110 na floresta).
          if (r > 50 && g > 0.45 * r && g < 1.1 * r && bl < 0.35 * g) counts.own++
          else if (bl > 50 && g > 0.4 * bl && g < 0.95 * bl && r < 0.4 * bl) counts.other++
        }
        counts.colors = [...histogram].sort((a, b) => b[1] - a[1]).slice(0, 8)
        return counts
      },
      [
        `data:image/png;base64,${shown.toString('base64')}`,
        `data:image/png;base64,${hidden.toString('base64')}`,
      ],
    )
  } finally {
    await runtime(page, slot, 'resume')
  }
}

test('partida ao vivo: avatares renderizados, teclado real, ferramentas, câmera pessoal, pausa e GLB atrasado', async ({
  page,
}, info) => {
  test.setTimeout(360_000)
  await open(page)
  await expect(page.getByRole('note')).toContainText('nada vai para a internet')
  await startLive(page)
  // As quatro telas chegam à partida (o modelo atrasado segura o começo de 2 e 3; a 4 fica com o
  // boneco, porque o leitor de modelos dela foi recusado).
  await expect
    .poll(async () => (await proof(page)).live!.modelLoaded, { timeout: 90_000 })
    .toEqual({ '1': true, '2': true, '3': true, '4': false })
  expect((await proof(page)).live!.suspended).toEqual({
    '1': true,
    '2': true,
    '3': true,
    '4': true,
  })
  const counts: PixelCounts[] = []
  for (const slot of [1, 2, 3, 4]) counts.push(await replicaPixels(page, slot))
  await writeFile(info.outputPath('mp38-pixels.json'), `${JSON.stringify(counts, null, 2)}\n`)
  counts.forEach((each, index) => {
    expect(each.replicas, `tela ${index + 1}`).toBeGreaterThan(400)
    expect(each.own, `tela ${index + 1}`).toBeGreaterThan(30)
  })
  expect(counts.reduce((total, each) => total + each.other, 0)).toBeGreaterThan(30)

  const before = (await proof(page)).live!
  // Teclado de verdade, no iframe do Jogador 1: anda para a esquerda e a câmera dele acompanha.
  // O clique no iframe dá o foco à tela (a capa "clique para começar" do mundo cobre o canvas).
  await page.locator('[data-sz-mp-frame="1"]').click()
  await page.keyboard.down('ArrowLeft')
  await expect
    .poll(async () => (await proof(page)).live!.avatars['1']?.[0] ?? 0, { timeout: 20_000 })
    .toBeLessThan((before.avatars['1']?.[0] ?? 0) - 1)
  await page.keyboard.up('ArrowLeft')
  await expect
    .poll(async () => {
      const live = (await proof(page)).live!
      const camera = live.cameras['1'] ?? [99, 99, 99]
      const avatar = live.avatars['1'] ?? [0, 0, 0]
      return Math.hypot(camera[0]! - avatar[0], camera[2]! - avatar[2])
    })
    .toBeLessThan(8)
  const after = (await proof(page)).live!
  for (const slot of ['2', '3']) {
    expect(after.avatars[slot]![0]).toBeCloseTo(before.avatars[slot]![0], 2)
    expect(after.cameras[slot]).toEqual(before.cameras[slot])
  }

  // Ferramenta pessoal: 2 escolhe a bandeira e o E a finca (o delta da partida).
  await page.keyboard.press('Digit2')
  await expect.poll(async () => (await proof(page)).live!.personal['1']?.tool).toBe('Bandeira')
  const flags = (await proof(page)).live!.flags
  await page.keyboard.press('KeyE')
  await expect.poll(async () => (await proof(page)).live!.flags).toBe(flags + 1)
  // Câmera pessoal: C passa para "topo" só nesta tela.
  await page.keyboard.press('KeyC')
  await expect.poll(async () => (await proof(page)).live!.personal['1']?.camera).toBe('topo')
  await expect
    .poll(async () => {
      const live = (await proof(page)).live!
      return (live.cameras['1']?.[1] ?? 0) - (live.avatars['1']?.[1] ?? 0)
    })
    .toBeGreaterThan(15)
  for (const slot of ['2', '3', '4'])
    expect((await proof(page)).live!.personal[slot]?.camera).toBe('seguir')

  // Pausa de quem hospeda pelo ciclo de vida real (pauseMethod do WORLD_3D_LIFECYCLE).
  await runtime(page, 1, 'pause')
  const paused = (await proof(page)).live!.avatars['1']![0]
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(800)
  expect((await proof(page)).live!.avatars['1']![0]).toBeCloseTo(paused, 3)
  await page.keyboard.up('ArrowLeft')
  await runtime(page, 1, 'resume')
  await page.keyboard.down('ArrowLeft')
  await expect
    .poll(async () => (await proof(page)).live!.avatars['1']?.[0] ?? 0, { timeout: 10_000 })
    .toBeLessThan(paused - 0.5)
  await page.keyboard.up('ArrowLeft')

  const final = (await proof(page)).live!
  expect(final.misplaced).toBe(0)
  expect(final.diverged).toBe(0)
  expect(final.errors).toEqual([])
  for (const slot of ['1', '2', '3', '4']) expect(final.replicas[slot]).toBe(final.entities[slot])
  // O orçamento de render pode ligar o modo leve/turbo (quatro telas em WebGL de software): é um
  // aviso de desempenho do motor, não um erro do jogo. Qualquer outro aviso reprova; a tela 4 só
  // pode avisar do modelo que não abriu.
  const unexpected = (slot: string) =>
    final.warnings[slot]!.filter((text) => !/modo (leve|turbo) ligado/.test(text))
  for (const slot of ['1', '2', '3']) expect(unexpected(slot)).toEqual([])
  expect(unexpected('4').every((text) => /modelo/.test(text))).toBe(true)
  for (const theme of ['escuro', 'claro']) {
    await page.screenshot({ path: info.outputPath(`mp38-painel-${theme}.png`), fullPage: true })
    if (theme === 'escuro') await page.getByRole('button', { name: 'Tema claro' }).click()
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp38-status="ready"]')).toBeVisible()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  await expect.poll(async () => (await proof(page)).liveFailures, { timeout: 30_000 }).toEqual([])
})

test('acessibilidade: sem violações Axe sérias ou críticas, nos dois temas, com as telas abertas', async ({
  page,
}) => {
  test.setTimeout(180_000)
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
  await expect.poll(async () => (await proof(page)).liveFailures, { timeout: 30_000 }).toEqual([])
})

test('cem ciclos de deltas, reinício e nova carga no navegador: kernel, réplicas, GPU e memória', async ({
  page,
  browserName,
}, info) => {
  test.setTimeout(900_000)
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
      { timeout: 860_000, intervals: [2000] },
    )
    .toBe(true)
  const { cycles, error, cycleBaseline } = await proof(page)
  expect(error).toBeNull()
  if (!cycleBaseline) throw new Error('A medição inicial da GPU não foi produzida.')
  // Recursos comparados sob a mesma configuração gráfica (sem bloom nem vinheta).
  expect(cycleBaseline.postProcessing).toBe(false)
  const { geometries, textures } = cycleBaseline
  expect(geometries.every((count) => count > 0)).toBe(true)
  for (const sample of cycles!) {
    expect(sample.kernelInstances).toBe(5)
    expect(sample.replicas).toEqual(sample.entities)
    // As bandeiras da volta anterior nunca sobram: cada recomeço volta ao mundo publicado.
    expect(sample.flags).toBe(2)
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
  await writeFile(info.outputPath('mp38-ciclos.json'), `${JSON.stringify(report, null, 2)}\n`)
  if (first !== null && last !== null) expect(last - first).toBeLessThan(64 * 1024 * 1024)
})
