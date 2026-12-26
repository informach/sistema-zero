import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/**
 * O laboratório do Multiplayer com o Turtle (Etapa 4.1), com o Python REAL: o painel da aba
 * "Quatro jogadores" abre um projeto Turtle em quatro quadros protegidos (cada um com o seu
 * Pyodide), as regras compilam pelo quadro de análise da mesma distribuição, e o objeto Turtle da
 * criança vira o jogador pelo vínculo nativo. A prova é de PIXELS: a tartaruga de cada jogador tem
 * uma cor que só existe no objeto da criança (`multiplayer-python-authoring/program.ts`).
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5297'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5307')
const COLORS: Record<number, [number, number, number]> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}
let root: string, server: PreviewServer
let configuration: string, distribution: string, project: string

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    fetch(`${probe}/project/classic-turtleDrawing`),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  const [config, dist, skeleton] = await Promise.all(responses.map((r) => r.text()))
  configuration = config ?? ''
  distribution = dist ?? ''
  project = skeleton ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-python-lab-'))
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
    // Só esta bancada: ela espelha o editor clássico (`/estudio`), onde o laboratório mora, com os
    // cabeçalhos medidos por `curl -sI` na staging e na produção em 07/12/2026 (COOP
    // same-origin, sem COEP; recibo ETAPA-4-1). O playground liga COEP credentialless para todos
    // os ensaios (é o do Pro) e continua igual; com ele, o Firefox, que não tem iframe
    // `credentialless`, bloqueia o quadro da distribuição Python (`blockedByCOEP`).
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
    basename(root).startsWith('sz-python-lab-')
  )
    await rm(root, { recursive: true, force: true })
})

const status = (page: Page) => page.locator('[role="status"][data-phase]')

async function openLab(page: Page, mode: 'bridge' | 'blocks', errors: string[]) {
  page.on('pageerror', (error) => errors.push(String(error)))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(project)))
  await page.goto(`http://127.0.0.1:${benchPort}/?mode=${mode}`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await page.getByRole('button', { name: 'Abrir as quatro telas', exact: true }).click()
  await waitPlaying(page)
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

/** Centro dos pixels da cor de um jogador em todos os canvas do quadro (ou null). */
function centroid(frame: Frame, slot: number) {
  return frame.evaluate((rgb) => {
    let x = 0,
      y = 0,
      count = 0
    for (const canvas of document.querySelectorAll('canvas')) {
      const context = canvas.getContext('2d')
      if (!context || !canvas.width || !canvas.height) continue
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
      for (let index = 0; index < pixels.length; index += 4)
        if (
          pixels[index] === rgb[0] &&
          pixels[index + 1] === rgb[1] &&
          pixels[index + 2] === rgb[2] &&
          pixels[index + 3] === 255
        ) {
          const pixel = index / 4
          x += pixel % canvas.width
          y += Math.floor(pixel / canvas.width)
          count++
        }
    }
    return count > 8 ? { x: x / count, y: y / count } : null
  }, COLORS[slot]!)
}

async function allTurtlesOnEveryScreen(page: Page) {
  for (const slot of [1, 2, 3, 4]) {
    const frame = await screen(page, slot)
    await expect
      .poll(async () =>
        Promise.all([1, 2, 3, 4].map(async (n) => Boolean(await centroid(frame, n)))),
      )
      .toEqual([true, true, true, true])
  }
}

test('o Turtle abre as quatro telas e a tartaruga da criança vira o jogador', async ({
  page,
}, info) => {
  test.setTimeout(600_000)
  const errors: string[] = []
  await openLab(page, 'bridge', errors)
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
  await allTurtlesOnEveryScreen(page)

  // O Jogador 1 anda pelo teclado da tela dele; a Tela 2 vê a tartaruga 1 andar pelo kernel.
  const one = await screen(page, 1)
  const two = await screen(page, 2)
  // A Tela 3 segue a própria tartaruga, que não anda: lá a tartaruga 2 só mudaria se andasse.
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
  // O teclado do Jogador 1 nunca move a tartaruga de outro jogador.
  const otherAfter = (await centroid(three, 2))!
  expect(Math.abs(otherAfter.x - otherBefore.x)).toBeLessThan(1)
  expect(Math.abs(otherAfter.y - otherBefore.y)).toBeLessThan(1)

  // "ç" (teclado ABNT2) fica no programa da criança e não derruba a tela.
  // O Playwright não tem a tecla "ç": os eventos do teclado ABNT2 vão ao elemento focado do quadro.
  await one.evaluate(() => {
    const target = document.activeElement ?? document.body
    for (const type of ['keydown', 'keyup'])
      target.dispatchEvent(
        new KeyboardEvent(type, { key: 'ç', code: 'Semicolon', bubbles: true, cancelable: true }),
      )
  })
  const afterCedilla = (await centroid(two, 1))!
  await page.keyboard.down('ArrowRight')
  await expect
    .poll(async () => (await centroid(two, 1))?.x ?? 0)
    .toBeGreaterThan(afterCedilla.x + 5)
  await page.keyboard.up('ArrowRight')
  await expect(status(page)).toHaveAttribute('data-phase', 'playing')

  // Pausar para a sala: o teclado não move ninguém até Continuar.
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await expect(status(page)).toHaveAttribute('data-phase', 'paused')
  // A pausa vale no tick em que a sala a confirma, mas a Tela 2 ainda recebe os estados que o kernel
  // confirmou antes dela (as intenções da seta solta logo antes) e desliza a tartaruga até a última
  // pose: a referência é a tartaruga parada na tela (duas leituras iguais), sem nenhuma tecla.
  const atPause = (await centroid(two, 1))!
  let settled = ''
  await expect
    .poll(
      async () => {
        const seen = JSON.stringify(await centroid(two, 1))
        const still = seen === settled
        settled = seen
        return still
      },
      { timeout: 10_000, intervals: [300] },
    )
    .toBe(true)
  const paused = (await centroid(two, 1))!
  await info.attach('turtle-lab-pausa', {
    body: JSON.stringify({ atPause, paused }),
    contentType: 'application/json',
  })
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
  await one
    .locator('canvas')
    .first()
    .click({ position: { x: 5, y: 5 } })
  await page.keyboard.down('ArrowRight')
  await expect.poll(async () => (await centroid(two, 1))?.x ?? 0).toBeGreaterThan(paused.x + 5)
  await page.keyboard.up('ArrowRight')
  await info.attach('turtle-lab-four-screens', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  })

  // Recomeçar remonta as quatro execuções, com as tartarugas de volta.
  await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
  await waitPlaying(page)
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
  await allTurtlesOnEveryScreen(page)

  // Mudar o código na store encerra a partida e explica.
  await page.evaluate(() =>
    (globalThis as unknown as { labBench: { edit(): void } }).labBench.edit(),
  )
  await expect(status(page)).toHaveAttribute('data-phase', 'failed')
  await expect(status(page)).toHaveText(
    'O projeto mudou. Abra as quatro telas de novo para testar a versão nova.',
  )
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
  expect(errors).toEqual([])
})

// O Python clássico tem Blocos e Ponte; o Código (Pro) ainda é recusado no laboratório.
for (const mode of ['blocks'] as const)
  test(`o Turtle no modo ${mode} abre as quatro telas e encerra limpo`, async ({ page }) => {
    const errors: string[] = []
    await openLab(page, mode, errors)
    await allTurtlesOnEveryScreen(page)
    await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
    expect(errors).toEqual([])
  })

test('recomeços seguidos: cada um volta a jogar com as quatro telas', async ({
  page,
  browserName,
}, info) => {
  // Cem no Chromium e no Firefox; cinquenta no WebKit (decisão de 06/12/2026).
  const cycles = browserName === 'webkit' ? 50 : 100
  test.setTimeout(cycles * 30_000)
  const errors: string[] = []
  await openLab(page, 'bridge', errors)
  const started = Date.now()
  for (let cycle = 0; cycle < cycles; cycle++) {
    await page.getByRole('button', { name: 'Recomeçar', exact: true }).click()
    await waitPlaying(page)
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
  }
  await allTurtlesOnEveryScreen(page)
  await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
  await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
  await info.attach('turtle-lab-cycles', {
    body: JSON.stringify({ cycles, seconds: (Date.now() - started) / 1000 }),
    contentType: 'application/json',
  })
  expect(errors).toEqual([])
})
