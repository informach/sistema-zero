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
 * MP-39 no navegador: quatro execuções REAIS do Python (quadro isolado do servidor de provas,
 * Worker com Pyodide, renderizador Turtle), cada uma com o programa individual da criança, e a
 * partida da sala local da MP-32 com o kernel WASM qualificado. A página da bancada (Vite) é outra
 * origem, liberada no servidor por PYTHON_PROBE_PARENT_ORIGINS_JSON; o spec entrega a ela a
 * configuração e o esqueleto do projeto do servidor, as regras pelo compilador real (CLI Bun) e os
 * bytes do kernel. Prova de PIXELS do canvas de cada quadro. Sem o kernel o spec FALHA (não pula).
 */

const repository = fileURLToPath(new URL('../../../', import.meta.url))
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MP39_BENCH_PORT ?? '5299')
const PALETTE = ['#ef4444', '#f59e0b', '#16a34a', '#2563eb']
const CHILD: [number, number, number] = [15, 118, 110]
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
      'packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/turtle/compile-cli.ts',
    ),
    verified.hash,
  ])
  configuration = await (await fetch(`${probe}/configuration`)).text()
  project = await (await fetch(`${probe}/project/classic-turtleDrawing`)).text()
  root = await mkdtemp(join(tmpdir(), 'sz-mp-turtle-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-turtle', import.meta.url))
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
    basename(root).startsWith('sz-mp-turtle-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Proof {
  status: string
  kernelHash: string | null
  live: {
    tick: number
    points: number
    drawing: { line: number; color: string; points: [number, number][] }[]
    turtles: Record<string, [number, number]>
    sessions: Record<string, string>
    shown: Record<string, { points: number; replicas: number; layer: number } | null>
    personal: Record<string, { camera: string; selected: number | null } | null>
    errors: string[]
  } | null
  cycles:
    | {
        cycle: number
        kernelInstances: number
        replicas: number[]
        entities: number[]
        points: number[]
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

/** A cor de um ponto do canvas, em coordenadas da tela do Turtle (origem no centro, y desce). */
async function pixel(page: Page, slot: number, x: number, y: number) {
  const frame = await frameOf(page, slot)
  return frame.evaluate(
    ([px, py]) => {
      const canvas = document.querySelector('canvas')
      if (!canvas) return null
      const context = canvas.getContext('2d')!
      const data = context.getImageData(
        Math.round(canvas.width / 2 + px),
        Math.round(canvas.height / 2 + py),
        1,
        1,
      ).data
      return [data[0]!, data[1]!, data[2]!]
    },
    [x, y] as const,
  )
}

const rgb = (hex: string) =>
  [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16))

/** Clica no canvas do quadro (foco do teclado) e aperta uma tecla de verdade. */
async function press(page: Page, slot: number, key: string, holdMs = 0) {
  const frame = await frameOf(page, slot)
  await frame.locator('canvas').click({ position: { x: 5, y: 5 } })
  if (holdMs) {
    await page.keyboard.down(key)
    await page.waitForTimeout(holdMs)
    await page.keyboard.up(key)
  } else await page.keyboard.press(key)
}

async function points(page: Page, count: number) {
  await expect.poll(async () => (await proof(page)).live?.points, { timeout: 20_000 }).toBe(count)
  // Todas as telas mostram o mesmo número de pontos que o kernel.
  await expect
    .poll(
      async () => {
        const shown = (await proof(page)).live?.shown ?? {}
        return Object.values(shown).every((each) => each === null || each.points === count)
      },
      { timeout: 10_000 },
    )
    .toBe(true)
}

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus)
    await info.attach('prova', {
      body: JSON.stringify(await proof(page).catch((error) => ({ error: String(error) }))),
      contentType: 'application/json',
    })
})

test('partida ao vivo no Pyodide real: teclado, desenho compartilhado nas quatro telas, programa da criança intacto', async ({
  page,
}, info) => {
  test.setTimeout(600_000)
  await open(page)
  await live(page)
  const evidence: Record<string, unknown> = {}
  // O programa da criança desenhou a estrela dela em cada tela (primeiro lado em y = -60, longe
  // do placar da partida). A sessão já roda; o primeiro quadro do Python pode estar a caminho.
  for (const slot of [1, 2, 3, 4])
    await expect.poll(() => pixel(page, slot, -270, 60), { timeout: 30_000 }).toEqual(CHILD)
  // A tartaruga compartilhada do Jogador 1 aparece na cor dele, no começo, nas quatro telas.
  for (const slot of [1, 2, 3, 4])
    await expect.poll(() => pixel(page, slot, -120, 80)).toEqual(rgb(PALETTE[0]!))
  // Teclado real no quadro do Jogador 1: um ponto, anda para a direita, outro ponto.
  await press(page, 1, 'Space')
  await points(page, 1)
  await press(page, 1, 'ArrowRight', 700)
  await press(page, 1, 'Space')
  await points(page, 2)
  let current = (await proof(page)).live!
  expect(current.drawing).toHaveLength(1)
  const [first, second] = current.drawing[0]!.points
  expect(current.drawing[0]!.color).toBe(PALETTE[0])
  // A tartaruga 2 não se mexeu; a 1 andou.
  expect(current.turtles['2']).toEqual([-2, -4])
  expect(current.turtles['1']![0]).toBeGreaterThan(-6)
  const middle = [(first![0] + second![0]) / 2, (first![1] + second![1]) / 2] as const
  for (const slot of [1, 2, 3, 4]) {
    expect(await pixel(page, slot, first![0], first![1])).toEqual(rgb(PALETTE[0]!))
    expect(await pixel(page, slot, middle[0], middle[1])).toEqual(rgb(PALETTE[0]!))
  }
  evidence.linha = { pontos: [first, second], cor: PALETTE[0] }
  // Outra pessoa troca de cor e marca: outra linha, na cor nova, nas quatro telas.
  await press(page, 3, 'k')
  await press(page, 3, 'Space')
  await points(page, 3)
  current = (await proof(page)).live!
  const third = current.drawing.find((line) => line.color === PALETTE[3])
  expect(third?.points).toHaveLength(1)
  for (const slot of [1, 2, 3, 4])
    expect(await pixel(page, slot, third!.points[0]![0], third!.points[0]![1])).toEqual(
      rgb(PALETTE[3]!),
    )
  // Câmera pessoal: só a tela 1 aproxima; nenhum comando sai.
  await press(page, 1, 'c')
  await expect.poll(async () => (await proof(page)).live?.personal['1']?.camera).toBe('seguir')
  current = (await proof(page)).live!
  expect(current.personal['2']?.camera).toBe('quadro')
  expect(current.points).toBe(3)
  await expect(page.locator('[data-sz-mp39-personal="1"]')).toHaveText('Câmera: seguir')
  await press(page, 1, 'c')
  // O clearscreen() do Python da tela 2 apaga só o desenho dela; a partida fica.
  await press(page, 2, '1')
  await expect.poll(() => pixel(page, 2, -270, 60)).toEqual([255, 255, 255])
  expect(await pixel(page, 2, first![0], first![1])).toEqual(rgb(PALETTE[0]!))
  // O bye() do Python da tela 4 fecha a tela dela; a partida continua desenhada.
  await press(page, 4, '3')
  await expect.poll(() => pixel(page, 4, -270, 60)).not.toEqual(CHILD)
  await expect.poll(() => pixel(page, 4, first![0], first![1])).toEqual(rgb(PALETTE[0]!))
  // Limpar o quadro: os pontos somem de todas as telas.
  await press(page, 2, 'l')
  await points(page, 0)
  for (const slot of [1, 2, 3])
    await expect.poll(() => pixel(page, slot, first![0], first![1])).not.toEqual(rgb(PALETTE[0]!))
  current = (await proof(page)).live!
  expect(current.errors).toEqual([])
  evidence.final = current
  await writeFile(info.outputPath('mp39-pixels.json'), `${JSON.stringify(evidence, null, 2)}\n`)
  for (const theme of ['escuro', 'claro'] as const) {
    if (theme === 'claro') await page.getByRole('button', { name: 'Tema claro' }).click()
    await page.screenshot({ path: info.outputPath(`mp39-painel-${theme}.png`), fullPage: true })
  }
  await page.getByRole('button', { name: 'Encerrar partida' }).click()
  await expect(page.locator('[data-sz-mp-frame]')).toHaveCount(0)
})

test('teclas brasileiras no quadro não encerram a sessão nem impedem a próxima ação confirmada', async ({
  page,
}, info) => {
  test.setTimeout(300_000)
  await open(page)
  await live(page)
  const frame = await frameOf(page, 1)
  const canvas = frame.locator('canvas')
  // DOM keyboard input in the actual isolated frame, followed by a native Space press.
  // The real renderer, typed frame channel, runtime session and Pyodide remain in the path.
  for (const [key, code] of [
    ['ç', 'Semicolon'],
    ['é', 'Quote'],
    ['🎮', 'KeyG'],
  ] as const) {
    await canvas.dispatchEvent('keydown', { key, code })
    await canvas.dispatchEvent('keyup', { key, code })
  }
  // A confirmed action is the causal barrier: merely checking "running" immediately after
  // dispatch could pass before a bad message reaches and terminates the old session.
  await press(page, 1, 'Space')
  await points(page, 1)
  const current = await proof(page)
  expect(current.error).toBeNull()
  expect(current.live?.errors).toEqual([])
  expect(Object.values(current.live?.sessions ?? {})).toEqual([
    'running',
    'running',
    'running',
    'running',
  ])
  await info.attach('teclas-portugues-na-sessao-real', {
    body: JSON.stringify({ keys: ['ç', 'é', '🎮'], proof: current }),
    contentType: 'application/json',
  })
})

test('parar e rodar de novo reconstrói sem duplicar; o erro do Python solta só aquela tela', async ({
  page,
}) => {
  test.setTimeout(600_000)
  await open(page)
  await live(page)
  await press(page, 1, 'Space')
  await points(page, 1)
  await press(page, 2, 'Space')
  await points(page, 2)
  // A tela 3 roda o programa de novo: execução nova, a partida volta inteira, uma vez só.
  await page.evaluate(() =>
    (globalThis as unknown as { mp39: { rerun(slot: number): Promise<void> } }).mp39.rerun(3),
  )
  await expect
    .poll(async () => (await proof(page)).live?.sessions['3'], { timeout: 120_000 })
    .toBe('running')
  await points(page, 2)
  const drawing = (await proof(page)).live!.drawing
  for (const line of drawing)
    await expect
      .poll(() => pixel(page, 3, line.points[0]![0], line.points[0]![1]))
      .toEqual(rgb(line.color))
  // A tela 4 roda um programa que quebra: só ela sai da partida.
  await page.evaluate(() =>
    (
      globalThis as unknown as { mp39: { rerun(slot: number, failing: boolean): Promise<void> } }
    ).mp39.rerun(4, true),
  )
  await expect
    .poll(async () => (await proof(page)).live?.sessions['4'], { timeout: 120_000 })
    .toBe('failed')
  expect((await proof(page)).live!.shown['4']).toBeNull()
  await press(page, 1, 'Space')
  await points(page, 3)
  // E volta: a execução nova recebe o quadro inteiro.
  await page.evaluate(() =>
    (globalThis as unknown as { mp39: { rerun(slot: number): Promise<void> } }).mp39.rerun(4),
  )
  await expect
    .poll(async () => (await proof(page)).live?.sessions['4'], { timeout: 120_000 })
    .toBe('running')
  await points(page, 3)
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

test('cem ciclos de desenho, limpeza, reinício e nova carga no navegador: kernel, réplicas, quadros e memória', async ({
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
    expect(new Set(sample.points).size).toBe(1)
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
  await writeFile(info.outputPath('mp39-ciclos.json'), `${JSON.stringify(report, null, 2)}\n`)
  if (first !== null && last !== null) expect(last - first).toBeLessThan(64 * 1024 * 1024)
})
