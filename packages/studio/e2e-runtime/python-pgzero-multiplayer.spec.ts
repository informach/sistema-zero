import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/**
 * MP-40 no navegador: quatro execuções REAIS do Python (quadro isolado do servidor de provas,
 * Worker com Pyodide, renderizador Pygame Zero), cada uma com o jogo individual da criança, e a
 * partida da sala local da MP-32 com o kernel WASM qualificado, entregue a cada tela pela
 * assinatura completa de confirmações. A página da bancada (Vite) é outra origem, liberada no
 * servidor por PYTHON_PROBE_PARENT_ORIGINS_JSON; o spec entrega a ela a configuração e o esqueleto
 * do projeto do servidor, as regras pelo compilador real (CLI Bun) e os bytes do kernel. Prova de
 * PIXELS das duas superfícies de cada quadro (a tela do jogo e a camada da partida) e da captura.
 * Sem o kernel o spec FALHA (não pula).
 */

const repository = fileURLToPath(new URL('../../../', import.meta.url))
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MP40_BENCH_PORT ?? '5300')
const SCALE = 32
const BACKGROUND: [number, number, number] = [20, 24, 60]
const CHILD: [number, number, number] = [15, 118, 110]
const STAR: [number, number, number] = [250, 204, 21]
let root: string, server: PreviewServer, url: string, kernel: Buffer, kernelHash: string
let rules: string, configuration: string, project: string

function bun(args: string[]) {
  return execFileSync('bun', ['--no-env-file', ...args], {
    cwd: repository,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  })
}

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const verified = JSON.parse(
    bun([resolve(repository, 'scripts/multiplayer/qualified-kernel.ts')]),
  ) as { hash: string }
  kernel = await readFile(resolve(repository, '.cache/multiplayer-sim/multiplayer_sim.wasm'))
  kernelHash = createHash('sha256').update(kernel).digest('hex')
  if (kernelHash !== verified.hash) throw new Error('O kernel mudou depois da qualificação.')
  rules = bun([
    resolve(
      repository,
      'packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/compile-cli.ts',
    ),
    verified.hash,
  ])
  configuration = await (await fetch(`${probe}/configuration`)).text()
  project = await (await fetch(`${probe}/project/classic-pgzeroGame`)).text()
  root = await mkdtemp(join(tmpdir(), 'sz-mp-pgzero-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-pgzero', import.meta.url))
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
  url = `http://127.0.0.1:${benchPort}`
})

test.afterAll(async () => {
  if (server)
    await new Promise<void>((done, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : done())),
    )
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-mp-pgzero-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Proof {
  status: string
  kernelHash: string | null
  live: {
    tick: number
    ships: Record<string, [number, number]>
    turbo: Record<string, boolean>
    stars: [number, number][]
    progress: number
    sessions: Record<string, string>
    shown: Record<string, { replicas: number; layer: number; intents: number } | null>
    personal: Record<string, { camera: string } | null>
    confirmations: Record<string, number>
    errors: string[]
  } | null
  cycles:
    | {
        cycle: number
        kernelInstances: number
        replicas: number[]
        entities: number[]
        frames: number
        reran: number | null
      }[]
    | null
  error: string | null
}

const proof = async (page: Page): Promise<Proof> =>
  JSON.parse((await page.getByLabel('Dados da prova').textContent({ timeout: 2000 })) ?? '{}')

async function open(page: Page) {
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/project.json', (route) => route.fulfill(json(project)))
  await page.route('**/rules.json', (route) => route.fulfill(json(rules)))
  await page.route('**/kernel.sha256', (route) =>
    route.fulfill({ status: 200, contentType: 'text/plain', body: kernelHash }),
  )
  await page.route('**/kernel.wasm', (route) =>
    route.fulfill({ status: 200, contentType: 'application/wasm', body: kernel }),
  )
  await page.goto(url)
  await expect.poll(async () => (await proof(page)).status, { timeout: 60_000 }).toBe('ready')
}

async function live(page: Page) {
  await page.getByRole('button', { name: 'Partida ao vivo' }).click()
  await expect
    .poll(
      async () => {
        const current = await proof(page)
        if (current.error) return current.error
        return current.status === 'live' &&
          Object.values(current.live?.sessions ?? {}).filter((state) => state === 'running')
            .length === 4
          ? 'live'
          : current.status
      },
      { timeout: 180_000, intervals: [1000] },
    )
    .toBe('live')
}

async function frameOf(page: Page, slot: number): Promise<Frame> {
  const handle = await page.locator(`[data-sz-mp-frame="${slot}"]`).elementHandle()
  const frame = await handle?.contentFrame()
  if (!frame) throw new Error(`Sem o quadro do Jogador ${slot}.`)
  return frame
}

/** Kernel → pixel do jogo (640 × 480, origem no canto, y desce). */
const toGame = ([x, y]: readonly number[]) => [320 + x! * SCALE, 240 - y! * SCALE] as const

/**
 * A cor de um pixel do jogo numa das superfícies do quadro: 0 é a tela do jogo da criança (o que
 * o `get_at` e a captura leem), 1 é a camada da partida. `null` se a camada não pintou ali.
 */
async function pixel(page: Page, slot: number, surface: 0 | 1, x: number, y: number) {
  const frame = await frameOf(page, slot)
  return frame.evaluate(
    ([index, px, py]) => {
      const canvas = document.querySelectorAll('canvas')[index]
      if (!canvas) return null
      const ratio = canvas.width / 640
      const data = canvas
        .getContext('2d')!
        .getImageData(Math.round(px * ratio), Math.round(py * ratio), 1, 1).data
      return data[3] === 0 ? null : [data[0]!, data[1]!, data[2]!]
    },
    [surface, x, y] as const,
  )
}

/** A captura da capa de uma tela (o que a miniatura mostraria), lida no mesmo ponto do jogo. */
async function capturePixel(page: Page, slot: number, x: number, y: number) {
  return page.evaluate(
    async ([each, px, py]) => {
      const bench = (globalThis as unknown as { mp40: { capture(slot: number): Promise<string> } })
        .mp40
      const dataUrl = await bench.capture(each)
      if (!dataUrl) return null
      const image = new Image()
      image.src = dataUrl
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      const ratio = image.width / 640
      const data = context.getImageData(Math.round(px * ratio), Math.round(py * ratio), 1, 1).data
      return [data[0]!, data[1]!, data[2]!]
    },
    [slot, x, y] as const,
  )
}

const near = (actual: number[] | null, expected: readonly number[], tolerance = 3) =>
  !!actual && actual.every((value, index) => Math.abs(value - expected[index]!) <= tolerance)

/** Clica na tela do jogo do quadro (foco do teclado) e aperta uma tecla de verdade. */
async function press(page: Page, slot: number, key: string, holdMs = 0) {
  const frame = await frameOf(page, slot)
  await frame
    .locator('canvas')
    .first()
    .click({ position: { x: 5, y: 5 } })
  if (holdMs) {
    await page.keyboard.down(key)
    await page.waitForTimeout(holdMs)
    await page.keyboard.up(key)
  } else await page.keyboard.press(key)
}

/** Segura o dedo (o ponteiro) num ponto do jogo da tela `slot` e solta. */
async function touch(page: Page, slot: number, x: number, y: number, holdMs: number) {
  const frame = await frameOf(page, slot)
  const box = await frame.locator('canvas').first().boundingBox()
  if (!box) throw new Error('Sem a tela do jogo.')
  // A tela do jogo é 4:3 dentro do quadro (object-fit: contain): o ponto cai no mesmo pixel.
  const fit = Math.min(box.width / 640, box.height / 480)
  const left = box.x + (box.width - 640 * fit) / 2
  const top = box.y + (box.height - 480 * fit) / 2
  await page.mouse.move(left + x * fit, top + y * fit)
  await page.mouse.down()
  await page.waitForTimeout(holdMs)
  await page.mouse.up()
}

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await info.attach('prova', {
      body: JSON.stringify(await proof(page).catch((error) => ({ error: String(error) }))),
      contentType: 'application/json',
    })
})

test('partida ao vivo no Pyodide real: teclado, toque, camada própria, captura sem a partida e jogo da criança intacto', async ({
  page,
}, info) => {
  test.setTimeout(600_000)
  await open(page)
  await live(page)
  const evidence: Record<string, unknown> = {}
  let current = (await proof(page)).live!
  // A primeira estrela fica sob o placar. A segunda fica livre: a leitura mede
  // os pixels do ator, sem misturar o fundo translúcido do HUD.
  const star = current.stars[1]!
  const [starX, starY] = toGame(star)
  for (const slot of [1, 2, 3, 4]) {
    // O jogo da criança: o retângulo dela no canto, na tela do jogo.
    await expect.poll(() => pixel(page, slot, 0, 590, 430), { timeout: 60_000 }).toEqual(CHILD)
    // A estrela da partida aparece na camada, nunca na tela do jogo (o get_at lê esta).
    await expect.poll(() => pixel(page, slot, 1, starX + 3, starY + 3)).toEqual(STAR)
    expect(await pixel(page, slot, 0, starX + 3, starY + 3)).toEqual(BACKGROUND)
  }
  // A nave do Jogador 1 na camada das quatro telas, onde o kernel diz.
  const [shipX, shipY] = toGame(current.ships['1']!)
  for (const slot of [1, 2, 3, 4]) {
    await expect.poll(() => pixel(page, slot, 1, shipX, shipY)).not.toBeNull()
    expect(await pixel(page, slot, 0, shipX, shipY)).toEqual(BACKGROUND)
  }
  // A captura (capa e miniatura) leva só o jogo da criança: nem a estrela nem as naves.
  expect(near(await capturePixel(page, 1, starX + 3, starY + 3), BACKGROUND)).toBe(true)
  expect(near(await capturePixel(page, 1, shipX, shipY), BACKGROUND)).toBe(true)
  expect(near(await capturePixel(page, 1, 590, 430), CHILD)).toBe(true)
  // Teclado real no quadro do Jogador 1: a nave dele anda para a direita; a 2 não se mexe.
  const ship2 = current.ships['2']
  await press(page, 1, 'ArrowRight', 700)
  await expect
    .poll(async () => (await proof(page)).live!.ships['1']![0], { timeout: 10_000 })
    .toBeGreaterThan(-5.5)
  current = (await proof(page)).live!
  expect(current.ships['2']).toEqual(ship2)
  // O toque na tela 3: a nave dela vai na direção do dedo (para cima e à direita).
  const ship3 = current.ships['3']!
  const [s3x, s3y] = toGame(ship3)
  await touch(page, 3, s3x + 120, s3y - 80, 700)
  await expect
    .poll(async () => (await proof(page)).live!.ships['3']![0], { timeout: 10_000 })
    .toBeGreaterThan(ship3[0] + 0.3)
  current = (await proof(page)).live!
  expect(current.ships['3']![1]).toBeGreaterThan(ship3[1])
  // Nenhuma tela mandou mais de 30 intenções por segundo (no máximo um pouco de folga de borda).
  for (const each of Object.values(current.shown)) expect(each?.intents ?? 0).toBeLessThan(120)
  // As quatro telas mostram a nave 1 onde o kernel a deixou.
  const [movedX, movedY] = toGame(current.ships['1']!)
  for (const slot of [2, 3, 4])
    await expect.poll(() => pixel(page, slot, 1, movedX, movedY)).not.toBeNull()
  // Câmera pessoal: só a tela 1 aproxima; nenhum comando sai.
  await press(page, 1, 'c')
  await expect.poll(async () => (await proof(page)).live?.personal['1']?.camera).toBe('seguir')
  expect((await proof(page)).live!.personal['2']?.camera).toBe('quadro')
  await expect(page.locator('[data-sz-mp40-personal="1"]')).toHaveText('Câmera: seguir')
  // O placar da camada também em texto, para leitores de tela, dentro do quadro.
  await expect((await frameOf(page, 1)).getByRole('status')).toContainText('Câmera: seguir')
  await press(page, 1, 'c')
  // Sem teclado: o botão da tela troca a câmera e liga o turbo (pela mesma fila limitada).
  await page.getByRole('button', { name: 'Câmera do Jogador 2' }).click()
  await expect.poll(async () => (await proof(page)).live?.personal['2']?.camera).toBe('seguir')
  await page.getByRole('button', { name: 'Câmera do Jogador 2' }).click()
  await page.getByRole('button', { name: 'Turbo do Jogador 2' }).click()
  await expect
    .poll(async () => (await proof(page)).live?.turbo['2'], { timeout: 10_000 })
    .toBe(true)
  // O jogo da criança continua o mesmo (o retângulo dela).
  for (const slot of [1, 2, 3, 4]) expect(await pixel(page, slot, 0, 590, 430)).toEqual(CHILD)
  current = (await proof(page)).live!
  expect(current.errors).toEqual([])
  for (const slot of ['1', '2', '3', '4']) expect(current.confirmations[slot]).toBeGreaterThan(10)
  evidence.estrela = { kernel: star, jogo: [starX, starY], cor: STAR }
  evidence.final = current
  await writeFile(info.outputPath('mp40-pixels.json'), `${JSON.stringify(evidence, null, 2)}\n`)
  for (const theme of ['escuro', 'claro'] as const) {
    if (theme === 'claro') await page.getByRole('button', { name: 'Tema claro' }).click()
    await page.screenshot({ path: info.outputPath(`mp40-painel-${theme}.png`), fullPage: true })
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
})

test('parar e rodar de novo reconstrói sem duplicar; o erro do Python solta só aquela tela', async ({
  page,
}) => {
  test.setTimeout(600_000)
  await open(page)
  await live(page)
  await press(page, 2, 'ArrowDown', 400)
  // As intenções já enviadas ainda chegam ao kernel depois de soltar a tecla: a nave 2 só para
  // alguns ticks depois. A posição de referência é a da nave parada (duas leituras iguais).
  let settled = ''
  await expect
    .poll(
      async () => {
        const seen = JSON.stringify((await proof(page)).live?.ships['2'])
        const stopped = seen === settled
        settled = seen
        return stopped
      },
      { timeout: 10_000, intervals: [500] },
    )
    .toBe(true)
  const before = (await proof(page)).live!
  // A tela 3 roda o programa de novo: execução nova, a partida volta inteira, uma vez só.
  await page.evaluate(() =>
    (globalThis as unknown as { mp40: { rerun(slot: number): Promise<void> } }).mp40.rerun(3),
  )
  await expect
    .poll(async () => (await proof(page)).live?.sessions['3'], { timeout: 120_000 })
    .toBe('running')
  await expect.poll(async () => (await proof(page)).live?.shown['3']?.replicas).toBe(8)
  const [x2, y2] = toGame(before.ships['2']!)
  await expect.poll(() => pixel(page, 3, 1, x2, y2), { timeout: 30_000 }).not.toBeNull()
  // A tela 4 roda um programa que quebra: só ela sai da partida.
  await page.evaluate(() =>
    (
      globalThis as unknown as { mp40: { rerun(slot: number, failing: boolean): Promise<void> } }
    ).mp40.rerun(4, true),
  )
  await expect
    .poll(async () => (await proof(page)).live?.sessions['4'], { timeout: 120_000 })
    .toBe('failed')
  expect((await proof(page)).live!.shown['4']).toBeNull()
  await press(page, 1, 'ArrowUp', 400)
  await expect
    .poll(async () => (await proof(page)).live!.ships['1']![1], { timeout: 10_000 })
    .toBeGreaterThan(3)
  // E volta: a execução nova recebe a partida inteira.
  await page.evaluate(() =>
    (globalThis as unknown as { mp40: { rerun(slot: number): Promise<void> } }).mp40.rerun(4),
  )
  await expect
    .poll(async () => (await proof(page)).live?.sessions['4'], { timeout: 120_000 })
    .toBe('running')
  await expect.poll(async () => (await proof(page)).live?.shown['4']?.replicas).toBe(8)
  expect((await proof(page)).live!.errors).toEqual([])
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
})

test('acessibilidade: sem violações Axe sérias ou críticas, nos dois temas, com as telas abertas', async ({
  page,
}) => {
  test.setTimeout(400_000)
  await open(page)
  await live(page)
  for (const theme of ['escuro', 'claro']) {
    if (theme === 'claro') await page.getByRole('button', { name: 'Tema claro' }).click()
    const results = await new AxeBuilder({ page }).analyze()
    expect(
      results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
      theme,
    ).toEqual([])
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
})

test('cem ciclos de movimento, botão, reinício e nova carga no navegador: kernel, réplicas, quadros e memória', async ({
  page,
}, info) => {
  test.setTimeout(1_800_000)
  await open(page)
  const client = await page.context().newCDPSession(page)
  const heap = async () => {
    await client.send('Performance.enable')
    await client.send('HeapProfiler.collectGarbage')
    const metrics = await client.send('Performance.getMetrics')
    return metrics.metrics.find((metric) => metric.name === 'JSHeapUsedSize')?.value ?? null
  }
  const first = await heap()
  await page.getByRole('button', { name: 'Recomeçar cem vezes' }).click()
  await expect
    .poll(
      async () => {
        const current = await proof(page)
        return current.error ?? current.cycles?.length ?? current.status
      },
      { timeout: 1_700_000, intervals: [3000] },
    )
    .toBe(100)
  const { cycles } = await proof(page)
  for (const sample of cycles!) {
    expect(sample.kernelInstances).toBe(5)
    expect(sample.replicas).toEqual(sample.entities)
    expect(sample.frames).toBe(4)
  }
  expect(cycles!.filter((sample) => sample.reran !== null)).toHaveLength(10)
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
  const last = await heap()
  const report = {
    jsHeapInicio: first,
    jsHeapFim: last,
    quadros: await page.locator('[data-sz-mp-frame]').count(),
    amostras: cycles!.filter((sample) => sample.cycle % 10 === 0 || sample.cycle === 1),
  }
  await writeFile(info.outputPath('mp40-ciclos.json'), `${JSON.stringify(report, null, 2)}\n`)
  if (first !== null && last !== null) expect(last - first).toBeLessThan(64 * 1024 * 1024)
})
