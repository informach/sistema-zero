import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'
import { PYTHON_PGZERO_AUTHORING_COLORS } from './fixtures/multiplayer-python-authoring/program'
import { explained, watchDrop } from './fixtures/multiplayer-python-online/dropWatch'

/**
 * A sala ONLINE do Raylib 2D (MP-42) e do Raylib 3D (MP-43) com o Python REAL e a execução
 * protegida do struct (`playwright.python-raylib-online.config.ts`), como a do pygame-ce
 * (`python-pygame-online.spec.ts`): duas pessoas da equipe, cada uma na sua janela da bancada do
 * laboratório, jogam a mesma sala pela borda e pelo serviço de salas reais, com o projeto Raylib que
 * o servidor conferiu.
 *
 * A prova é de PIXELS: o personagem de cada jogador é um `Vector2` (2D) ou um `Vector3` (3D) da
 * criança (`multiplayer-python-authoring/program.ts`), e o jogo desenha a partir dele um quadrado ou
 * um cubo da cor da vaga, no WebGL do Raylib. Vinculado, o struct está na pose confirmada: a cor
 * está nos pixels da tela do jogo e nunca na camada da partida (que deixa o corpo daquele ator para o
 * jogo). O teclado de uma janela move o personagem na outra.
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5298'}`
const stack = `http://127.0.0.1:${process.env.MP_ONLINE_STACK_PORT ?? '5411'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_ONLINE_PORT ?? '5308')
const COLORS = PYTHON_PGZERO_AUTHORING_COLORS
let root: string, server: PreviewServer
let configuration: string, distribution: string
const skeletons: Record<'raylib2d' | 'raylib3d', string> = { raylib2d: '', raylib3d: '' }

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    // Os esqueletos clássicos: a extensão Raylib 2D e a Raylib 3D instaladas.
    fetch(`${probe}/project/classic-raylibSceneShapes2d`),
    fetch(`${probe}/project/classic-raylibSceneShapes3d`),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  const [config, dist, two, three] = await Promise.all(responses.map((r) => r.text()))
  configuration = config ?? ''
  distribution = dist ?? ''
  skeletons.raylib2d = two ?? ''
  skeletons.raylib3d = three ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-raylib-online-'))
  const configFile = fileURLToPath(new URL('../playground/vite.config.ts', import.meta.url))
  const fixture = fileURLToPath(new URL('./fixtures/multiplayer-python-lab', import.meta.url))
  await build({
    configFile,
    root: fixture,
    logLevel: 'warn',
    build: { outDir: root, emptyOutDir: true, target: 'esnext' },
  })
  // Os cabeçalhos do editor clássico, como na bancada do laboratório (`python-multiplayer-lab`).
  server = await preview({
    configFile,
    root: fixture,
    build: { outDir: root },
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
    basename(root).startsWith('sz-raylib-online-')
  )
    await rm(root, { recursive: true, force: true })
})

interface Person {
  readonly page: Page
  readonly errors: string[]
}

async function openBench(
  browser: Browser,
  person: string,
  engine: 'raylib2d' | 'raylib3d',
): Promise<Person> {
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(`[${person}] ${String(error)}`))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(skeletons[engine])))
  await page.goto(
    `http://127.0.0.1:${benchPort}/?mode=bridge&engine=${engine}&online=${encodeURIComponent(stack)}&pessoa=${person}`,
  )
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await expect(online(page)).toBeVisible()
  return { page, errors }
}

const online = (page: Page) => page.getByRole('region', { name: 'Sala online da equipe' })
const status = (page: Page) => online(page).locator('[data-online-status]')

async function expectPhase(person: Person, phase: string, timeout = 60_000) {
  try {
    await expect(online(person.page)).toHaveAttribute('data-phase', phase, { timeout })
  } catch (error) {
    const shown = await status(person.page)
      .textContent()
      .catch(() => null)
    const detail = await online(person.page)
      .locator('details pre')
      .textContent({ timeout: 1_000 })
      .catch(() => null)
    throw new Error(
      `${String(error)}\nTela: ${shown ?? '(sem texto)'}\nDetalhe: ${detail ?? '(nenhum)'}\n${person.errors.slice(-12).join('\n')}`,
    )
  }
}

async function screenOf(person: Person): Promise<Frame> {
  const element = online(person.page).locator('iframe[data-online-screen]')
  await expect(element).toHaveCount(1, { timeout: 60_000 })
  const frame = await (await element.elementHandle())?.contentFrame()
  if (!frame) throw new Error('A tela da sala não abriu.')
  return frame
}

/**
 * Centro dos pixels da cor de um jogador na tela do jogo da criança (`game`, o WebGL do Raylib,
 * copiado para um canvas 2D: o Raylib preserva o quadro pintado) ou na camada da partida (`layer`),
 * ou null. Uma pequena folga por canal cobre a conversão de cor do navegador, nunca outra cor.
 */
function centroid(frame: Frame, slot: number, where: 'layer' | 'game' = 'game') {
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

for (const engine of ['raylib2d', 'raylib3d'] as const)
  test(`duas pessoas da equipe jogam a sala online do ${engine === 'raylib2d' ? 'Raylib 2D' : 'Raylib 3D'} salvo, com o struct de verdade`, async ({
    browser,
  }, info) => {
    test.setTimeout(600_000)
    // Cada navegador com a sua dupla: uma pessoa só hospeda uma sala por vez.
    const pairs = {
      chromium: { raylib2d: ['e', 'f'], raylib3d: ['g', 'h'] },
      firefox: { raylib2d: ['a', 'b'], raylib3d: ['c', 'd'] },
    } as const
    const [host, guest] = pairs[info.project.name === 'firefox' ? 'firefox' : 'chromium'][engine]
    const a = await openBench(browser, host, engine)
    const b = await openBench(browser, guest, engine)
    const watches = [watchDrop(a.page, 'quem abriu'), watchDrop(b.page, 'quem entrou')]

    // Quem abre guarda o projeto aberto na conta (o salvamento do editor), e a sala nasce dele.
    const project = await a.page.evaluate(() =>
      (globalThis as unknown as { labBench: { project(): unknown } }).labBench.project(),
    )
    const saved = await fetch(`${stack}/ensaio/guardar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pessoa: host, project }),
    })
    expect(saved.status).toBe(200)

    await online(a.page).getByRole('button', { name: 'Abrir a sala online' }).click()
    await expectPhase(a, 'lobby', 120_000)
    const code = (await online(a.page).locator('[data-online-code]').textContent())?.trim() ?? ''
    expect(code).toMatch(/^[0-9a-f-]{36}\.\d+$/)
    await online(b.page).locator('[data-online-code-input]').fill(code)
    await online(b.page).getByRole('button', { name: 'Entrar na sala' }).click()
    await expectPhase(b, 'lobby')
    for (const person of [a, b])
      await expect(status(person.page)).toContainText('Na sala: 2 de 4', { timeout: 30_000 })
    for (const person of [a, b])
      await online(person.page).getByRole('button', { name: 'Estou pronto' }).click()
    await expect(status(a.page)).toContainText('Prontos: 2', { timeout: 30_000 })
    await online(a.page).getByRole('button', { name: 'Começar a partida' }).click()
    for (const person of [a, b]) await expectPhase(person, 'playing', 240_000)

    // Os dois personagens aparecem nas duas telas, desenhados pelo jogo: a partida é a mesma.
    const screenA = await screenOf(a)
    const screenB = await screenOf(b)
    for (const frame of [screenA, screenB])
      await expect
        .poll(async () => [Boolean(await centroid(frame, 1)), Boolean(await centroid(frame, 2))], {
          timeout: 120_000,
        })
        .toEqual([true, true])
    // O struct vinculado é desenhado pelo jogo: a camada não pinta o corpo dele por cima.
    for (const frame of [screenA, screenB])
      expect([await centroid(frame, 1, 'layer'), await centroid(frame, 2, 'layer')]).toEqual([
        null,
        null,
      ])

    // O teclado da janela de quem abriu (Jogador 1) move o personagem 1 na tela da outra pessoa.
    const start = (await centroid(screenB, 1))!
    await screenA
      .locator('canvas')
      .first()
      .click({ position: { x: 5, y: 5 } })
    await a.page.keyboard.down('ArrowRight')
    await expect
      .poll(async () => (await centroid(screenB, 1))?.x ?? 0, { timeout: 30_000 })
      .toBeGreaterThan(start.x + 5)
    await a.page.keyboard.up('ArrowRight')

    // Queda no meio da partida (reconexão online, MP-39 a MP-43): a borda sai do ar por 15 s. As
    // duas telas avisam que estão voltando, voltam à MESMA partida com os personagens de cada pessoa
    // nas duas telas, e o teclado de quem abriu continua movendo o Jogador 1 na tela da outra.
    for (const watch of watches) watch.mark('queda')
    await explained(watches, async () => {
      const drop = await fetch(`${stack}/ensaio/borda/cair?ms=15000`, { method: 'POST' })
      expect(drop.status).toBe(200)
      for (const person of [a, b])
        await expect(status(person.page)).toHaveText('A conexão caiu. Voltando para a sala…', {
          timeout: 15_000,
        })
      for (const person of [a, b])
        await expect(status(person.page)).toHaveText('Jogando online', { timeout: 120_000 })
      for (const person of [a, b]) await expectPhase(person, 'playing')
      for (const watch of watches) watch.mark('de volta')
      const backA = await screenOf(a)
      const backB = await screenOf(b)
      for (const frame of [backA, backB])
        await expect
          .poll(
            async () => [Boolean(await centroid(frame, 1)), Boolean(await centroid(frame, 2))],
            {
              timeout: 120_000,
            },
          )
          .toEqual([true, true])
      const again = (await centroid(backB, 1))!
      await backA
        .locator('canvas')
        .first()
        .click({ position: { x: 5, y: 5 } })
      await a.page.keyboard.down('ArrowRight')
      await expect
        .poll(async () => (await centroid(backB, 1))?.x ?? 0, { timeout: 30_000 })
        .toBeGreaterThan(again.x + 5)
      await a.page.keyboard.up('ArrowRight')
    })
    for (const [name, person] of [
      [`${engine}-online-quem-abriu`, a],
      [`${engine}-online-quem-entrou`, b],
    ] as const)
      await info.attach(name, { body: await person.page.screenshot(), contentType: 'image/png' })

    // Quem abriu encerra; a tela da outra pessoa sai com o aviso.
    await online(a.page).getByRole('button', { name: 'Encerrar a sala' }).click()
    await expectPhase(a, 'closed')
    await expectPhase(b, 'failed', 30_000)
    await expect(status(b.page)).toHaveText('A sala foi encerrada.')
    expect([...a.errors, ...b.errors]).toEqual([])
  })
