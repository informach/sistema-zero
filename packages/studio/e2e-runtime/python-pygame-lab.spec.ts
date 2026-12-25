import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/**
 * O simulador de quatro telas do editor com o pygame-ce (MP-32 e MP-41), com o Python REAL: o painel
 * da aba "Quatro jogadores" abre o projeto pygame-ce em quatro quadros protegidos (cada um com o seu
 * Pyodide), as regras compilam pelo quadro de análise da mesma distribuição, e o Sprite da criança
 * vira o jogador pelo vínculo nativo. A prova é de PIXELS: a nave de cada jogador tem uma cor que só
 * existe no desenho da criança (`multiplayer-python-authoring/program.ts`), na tela do jogo, e nunca
 * na camada da partida.
 *
 * Também prova que o teste local não usa a rede nem uma vaga de sala (nenhum pedido sai das duas
 * origens do ensaio, nenhum WebSocket) e que trocar o motor do projeto entre as partidas não deixa
 * quadros, nem memória, para trás.
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5310')
const bench = `http://127.0.0.1:${benchPort}`
const COLORS: Record<number, [number, number, number]> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}
type Engine = 'turtle' | 'pygame' | 'raylib2d'
const SKELETONS: Record<Engine, string> = {
  turtle: 'classic-turtleDrawing',
  pygame: 'classic-pygame-update-none',
  raylib2d: 'classic-raylibSceneShapes2d',
}
let root: string, server: PreviewServer
let configuration: string, distribution: string
const skeletons: Record<Engine, string> = { turtle: '', pygame: '', raylib2d: '' }

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const engines = Object.keys(SKELETONS) as Engine[]
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    ...engines.map((engine) => fetch(`${probe}/project/${SKELETONS[engine]}`)),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  const [config, dist, ...projects] = await Promise.all(responses.map((r) => r.text()))
  configuration = config ?? ''
  distribution = dist ?? ''
  for (const [index, engine] of engines.entries()) skeletons[engine] = projects[index] ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-pygame-lab-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-lab', import.meta.url))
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
    // A bancada espelha o editor clássico (`/estudio`): COOP same-origin, sem COEP (recibo
    // ETAPA-4-1), como a do Raylib (`python-raylib-lab.spec.ts`).
    preview: {
      host: '127.0.0.1',
      port: benchPort,
      strictPort: true,
      headers: { 'Cross-Origin-Embedder-Policy': 'unsafe-none' },
    },
  })
})

test.afterAll(async () => {
  if (server)
    await new Promise<void>((done, reject) =>
      server.httpServer.close((error) => (error ? reject(error) : done())),
    )
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-pygame-lab-')
  )
    await rm(root, { recursive: true, force: true })
})

const status = (page: Page) => page.locator('[role="status"][data-phase]')

/** Tudo o que a página pediu à rede, para provar que o teste local não sai do computador. */
interface Traffic {
  readonly origins: Set<string>
  readonly sockets: string[]
}

async function openLab(page: Page, engine: Engine, errors: string[]): Promise<Traffic> {
  const traffic: Traffic = { origins: new Set(), sockets: [] }
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol === 'http:' || url.protocol === 'https:') traffic.origins.add(url.origin)
  })
  page.on('websocket', (socket) => traffic.sockets.push(socket.url()))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(skeletons[engine])))
  for (const other of Object.keys(SKELETONS) as Engine[])
    await page.route(`**/project-${other}.json`, (route) => route.fulfill(json(skeletons[other])))
  await page.goto(`${bench}/?mode=bridge&engine=${engine}`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await page.getByRole('button', { name: 'Abrir as quatro telas', exact: true }).click()
  await waitPlaying(page)
  return traffic
}

/** Joga quando a fase é `playing`; um problema reprova já, com a frase e os detalhes. */
async function waitPlaying(page: Page) {
  await expect
    .poll(
      async () => {
        const phase = await status(page).getAttribute('data-phase')
        if (phase === 'failed') {
          const details = await page
            .locator('details pre')
            .textContent()
            .catch(() => '')
          return `failed: ${await status(page).textContent()} ${details}`
        }
        return phase
      },
      { timeout: 240_000, intervals: [500] },
    )
    .toBe('playing')
}

async function screen(page: Page, slot: number): Promise<Frame> {
  const element = await page.locator(`iframe[title="Tela do Jogador ${slot}"]`).elementHandle()
  const frame = await element?.contentFrame()
  if (!frame) throw new Error(`Sem o quadro do Jogador ${slot}`)
  return frame
}

/**
 * Centro dos pixels da cor de um jogador na tela do jogo da criança (os pixels do pygame-ce) ou na
 * camada da partida, ou null. Uma pequena folga por canal cobre a conversão de cor do navegador.
 */
function centroid(frame: Frame, slot: number, where: 'game' | 'layer' = 'game') {
  return frame.evaluate(
    ({ rgb, where }) => {
      let x = 0,
        y = 0,
        count = 0
      const canvases = [...document.querySelectorAll('canvas')].filter(
        (canvas) => (canvas.dataset.szLayer === 'partida') === (where === 'layer'),
      )
      for (const canvas of canvases) {
        if (!canvas.width || !canvas.height) continue
        const copy = document.createElement('canvas')
        copy.width = canvas.width
        copy.height = canvas.height
        const context = copy.getContext('2d')
        if (!context) continue
        context.drawImage(canvas, 0, 0)
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
        for (let index = 0; index < pixels.length; index += 4)
          if (
            Math.abs((pixels[index] ?? 0) - rgb[0]) <= 3 &&
            Math.abs((pixels[index + 1] ?? 0) - rgb[1]) <= 3 &&
            Math.abs((pixels[index + 2] ?? 0) - rgb[2]) <= 3 &&
            pixels[index + 3] === 255
          ) {
            const pixel = index / 4
            x += pixel % canvas.width
            y += Math.floor(pixel / canvas.width)
            count++
          }
      }
      return count > 8 ? { x: x / count, y: y / count } : null
    },
    { rgb: COLORS[slot]!, where },
  )
}

async function everyoneOnEveryScreen(page: Page) {
  for (const slot of [1, 2, 3, 4]) {
    const frame = await screen(page, slot)
    await expect
      .poll(async () =>
        Promise.all([1, 2, 3, 4].map(async (n) => Boolean(await centroid(frame, n)))),
      )
      .toEqual([true, true, true, true])
    // O jogo desenha os Sprites vinculados; a camada só o anel e o nome.
    expect(
      await Promise.all([1, 2, 3, 4].map(async (n) => Boolean(await centroid(frame, n, 'layer')))),
    ).toEqual([false, false, false, false])
  }
}

/**
 * O toque na tela do jogo (o mesmo ponteiro do tablet): segura o dedo `dx` pixels do jogo à direita
 * da nave do próprio jogador, na tela dele. A tela do jogo é `object-fit: contain` no quadro.
 */
async function touchBeside(page: Page, frame: Frame, slot: number, dx: number, holdMs: number) {
  const canvas = frame.locator('canvas:not([data-sz-layer="partida"])').first()
  const box = await canvas.boundingBox()
  if (!box) throw new Error('Sem a tela do jogo.')
  const size = await canvas.evaluate((element) => ({
    width: (element as HTMLCanvasElement).width,
    height: (element as HTMLCanvasElement).height,
  }))
  const at = await centroid(frame, slot)
  if (!at) throw new Error(`A nave ${slot} não está na tela dela.`)
  const fit = Math.min(box.width / size.width, box.height / size.height)
  const left = box.x + (box.width - size.width * fit) / 2
  const top = box.y + (box.height - size.height * fit) / 2
  await page.mouse.move(left + (at.x + dx) * fit, top + at.y * fit)
  await page.mouse.down()
  await page.waitForTimeout(holdMs)
  await page.mouse.up()
}

/**
 * Só as origens do ensaio, todas neste computador: a bancada, o servidor de provas e o quadro
 * protegido da distribuição Python (a origem própria dele, que a configuração do servidor declara).
 * Nenhuma outra origem e nenhum WebSocket.
 */
function expectLocalOnly(traffic: Traffic) {
  const frame = new URL(
    (JSON.parse(configuration) as { providerFrameURL: string }).providerFrameURL,
  ).origin
  expect(new URL(frame).hostname).toBe('127.0.0.1')
  const allowed = new Set([bench, probe, frame])
  expect([...traffic.origins].filter((origin) => !allowed.has(origin))).toEqual([])
  expect(traffic.origins.has(bench) && traffic.origins.has(frame)).toBe(true)
  expect(traffic.sockets).toEqual([])
}

test('o pygame-ce abre as quatro telas, o Sprite da criança vira o jogador e nada vai para a rede', async ({
  page,
}, info) => {
  test.setTimeout(600_000)
  const errors: string[] = []
  const traffic = await openLab(page, 'pygame', errors)
  // O teste é local: a frase da tela diz que nada vai para a internet, e não há sala online.
  await expect(
    page.getByText('Teste no seu computador: nada vai para a internet.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByRole('region', { name: 'Sala online da equipe' })).toHaveCount(0)
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
  await everyoneOnEveryScreen(page)

  // O Jogador 1 anda pelo teclado da tela dele; a Tela 2 vê a nave 1 andar pelo kernel.
  const one = await screen(page, 1)
  const two = await screen(page, 2)
  const three = await screen(page, 3)
  const start = (await centroid(two, 1))!
  const otherBefore = (await centroid(three, 2))!
  await one
    .locator('canvas')
    .first()
    .click({ position: { x: 5, y: 5 } })
  await page.keyboard.down('ArrowRight')
  await expect.poll(async () => (await centroid(two, 1))?.x ?? 0).toBeGreaterThan(start.x + 5)
  await page.keyboard.up('ArrowRight')
  // O teclado do Jogador 1 nunca move a nave de outro jogador.
  const otherAfter = (await centroid(three, 2))!
  expect(Math.abs(otherAfter.x - otherBefore.x)).toBeLessThan(1)
  expect(Math.abs(otherAfter.y - otherBefore.y)).toBeLessThan(1)

  // Toque: o Jogador 3 segura o dedo à direita da nave dele, na tela dele; a nave 3 vai para lá
  // na tela do Jogador 2, pelo kernel.
  const touchStart = (await centroid(two, 3))!
  await touchBeside(page, three, 3, 120, 900)
  await expect.poll(async () => (await centroid(two, 3))?.x ?? 0).toBeGreaterThan(touchStart.x + 5)

  // Pausar para a sala: o teclado não move ninguém até Continuar.
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await expect(status(page)).toHaveAttribute('data-phase', 'paused')
  const paused = (await centroid(two, 1))!
  await one
    .locator('canvas')
    .first()
    .click({ position: { x: 5, y: 5 } })
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(1500)
  await page.keyboard.up('ArrowRight')
  expect(Math.abs(((await centroid(two, 1))?.x ?? 0) - paused.x)).toBeLessThan(1)
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await waitPlaying(page)
  await info.attach('pygame-lab-four-screens', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  })

  // Recomeçar remonta as quatro execuções, com as naves de volta.
  await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  await waitPlaying(page)
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
  await everyoneOnEveryScreen(page)

  // Mudar o código na store encerra a partida e explica.
  await page.evaluate(() =>
    (globalThis as unknown as { labBench: { edit(): void } }).labBench.edit(),
  )
  await expect(status(page)).toHaveAttribute('data-phase', 'failed')
  await expect(status(page)).toHaveText(
    'O projeto mudou. Abra as quatro telas de novo para testar a versão nova.',
  )
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
  expectLocalOnly(traffic)
  expect(errors).toEqual([])
})

test('o pygame-ce: recomeços seguidos voltam a jogar com as quatro telas', async ({
  page,
}, info) => {
  const cycles = 20
  test.setTimeout(cycles * 30_000)
  const errors: string[] = []
  const traffic = await openLab(page, 'pygame', errors)
  const started = Date.now()
  for (let cycle = 0; cycle < cycles; cycle++) {
    await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
    await waitPlaying(page)
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
  }
  await everyoneOnEveryScreen(page)
  await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
  await info.attach('pygame-lab-cycles', {
    body: JSON.stringify({ cycles, seconds: (Date.now() - started) / 1000 }),
    contentType: 'application/json',
  })
  expectLocalOnly(traffic)
  expect(errors).toEqual([])
})

/** O heap da página depois de uma coleta (só o Chromium expõe pelo protocolo de depuração). */
async function heapAfterCollection(page: Page): Promise<number | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const session = await page.context().newCDPSession(page)
  try {
    await session.send('HeapProfiler.enable')
    for (let round = 0; round < 3; round++) await session.send('HeapProfiler.collectGarbage')
    const usage = (await session.send('Runtime.getHeapUsage')) as { usedSize: number }
    return usage.usedSize
  } finally {
    await session.detach()
  }
}

test('trocar o motor do projeto entre as partidas não deixa quadros nem memória para trás', async ({
  page,
}, info) => {
  const rounds = 6
  test.setTimeout(rounds * 120_000)
  const errors: string[] = []
  const traffic = await openLab(page, 'pygame', errors)
  await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
  const baselineFrames = page.frames().length
  const order: Engine[] = ['turtle', 'raylib2d', 'pygame']
  const heaps: (number | null)[] = []
  for (let round = 0; round < rounds; round++) {
    const engine = order[round % order.length]!
    await page.evaluate(
      (next) =>
        (
          globalThis as unknown as { labBench: { switchEngine(engine: string): Promise<void> } }
        ).labBench.switchEngine(next),
      engine,
    )
    await page.getByRole('button', { name: 'Abrir as quatro telas', exact: true }).click()
    await waitPlaying(page)
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
    await everyoneOnEveryScreen(page)
    await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
    // Os quadros das quatro telas e o quadro de análise da rodada saem com ela.
    await expect.poll(() => page.frames().length).toBeLessThanOrEqual(baselineFrames)
    heaps.push(await heapAfterCollection(page))
  }
  await info.attach('engine-switch-memory', {
    body: JSON.stringify({ rounds, order, heaps, baselineFrames }),
    contentType: 'application/json',
  })
  // Memória estável: depois da primeira volta pelos três motores (quando cada um carregou o seu
  // código), a segunda volta não cresce mais que 25%.
  const measured = heaps.filter((value): value is number => value !== null)
  if (measured.length === rounds) {
    const firstLap = Math.max(...measured.slice(0, order.length))
    const secondLap = Math.max(...measured.slice(order.length))
    expect(secondLap).toBeLessThan(firstLap * 1.25)
  }
  expectLocalOnly(traffic)
  expect(errors).toEqual([])
})
