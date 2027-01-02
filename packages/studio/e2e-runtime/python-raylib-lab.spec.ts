import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, type Frame, type Page, test } from '@playwright/test'
import { build, type PreviewServer, preview } from 'vite'

/**
 * O simulador de quatro telas do editor com o Raylib 2D (MP-42) e o Raylib 3D (MP-43), com o Python
 * REAL: o painel da aba "Quatro jogadores" abre o projeto Raylib em quatro quadros protegidos (cada
 * um com o seu Pyodide e o WebGL do Raylib), as regras compilam pelo quadro de análise da mesma
 * distribuição, e o `Vector2`/`Vector3` da criança vira o jogador pelo vínculo nativo. A prova é de
 * PIXELS: o quadrado ou o cubo de cada jogador tem uma cor que só existe no desenho da criança
 * (`multiplayer-python-authoring/program.ts`), na tela do jogo, e nunca na camada da partida.
 */
const probe = `http://127.0.0.1:${process.env.PYTHON_PROBE_PORT ?? '5298'}`
const benchPort = Number(process.env.MULTIPLAYER_PYTHON_LAB_PORT ?? '5309')
const COLORS: Record<number, [number, number, number]> = {
  1: [171, 18, 52],
  2: [220, 18, 85],
  3: [17, 34, 170],
  4: [17, 170, 34],
}
let root: string, server: PreviewServer
let configuration: string, distribution: string
const skeletons: Record<'raylib2d' | 'raylib3d', string> = { raylib2d: '', raylib3d: '' }

test.beforeAll(async () => {
  test.setTimeout(300_000)
  const responses = await Promise.all([
    fetch(`${probe}/configuration`),
    fetch(`${probe}/distribution`),
    fetch(`${probe}/project/classic-raylibSceneShapes2d`),
    fetch(`${probe}/project/classic-raylibSceneShapes3d`),
  ])
  for (const response of responses) expect(response.ok).toBe(true)
  const [config, dist, two, three] = await Promise.all(responses.map((r) => r.text()))
  configuration = config ?? ''
  distribution = dist ?? ''
  skeletons.raylib2d = two ?? ''
  skeletons.raylib3d = three ?? ''
  root = await mkdtemp(join(tmpdir(), 'sz-raylib-lab-'))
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
  if (server) await server.close()
  if (
    root &&
    dirname(resolve(root)) === resolve(tmpdir()) &&
    basename(root).startsWith('sz-raylib-lab-')
  )
    await rm(root, { recursive: true, force: true })
})

const status = (page: Page) => page.locator('[role="status"][data-phase]')
type Engine = 'raylib2d' | 'raylib3d'

async function openLab(page: Page, engine: Engine, errors: string[]) {
  page.on('pageerror', (error) => errors.push(String(error)))
  const json = (body: string) => ({ status: 200, contentType: 'application/json', body })
  await page.route('**/configuration', (route) => route.fulfill(json(configuration)))
  await page.route('**/distribution', (route) => route.fulfill(json(distribution)))
  await page.route('**/project.json', (route) => route.fulfill(json(skeletons[engine])))
  await page.goto(`http://127.0.0.1:${benchPort}/?mode=bridge&engine=${engine}`)
  await expect(page.getByLabel('Estado da bancada')).toContainText('"ready"')
  await page.getByRole('button', { name: 'Abrir as quatro telas', exact: true }).click()
  await waitPlaying(page)
}

/** Joga quando a fase é `playing`; um problema reprova já, com a frase e os detalhes. */
async function waitPlaying(page: Page) {
  await expect(status(page)).toHaveAttribute('data-phase', /^(playing|failed)$/, {
    timeout: 240_000,
  })
  await checkPlaying(page)
}

async function checkPlaying(page: Page) {
  const panel = status(page)
  if ((await panel.getAttribute('data-phase')) !== 'playing') {
    const details = await page.locator('details pre').allTextContents()
    throw new Error(`${await panel.textContent()} ${details.join(' ')}`)
  }
}

async function screen(page: Page, slot: number): Promise<Frame> {
  const element = await page.locator(`iframe[title="Tela do Jogador ${slot}"]`).elementHandle()
  const frame = await element?.contentFrame()
  if (!frame) throw new Error(`Sem o quadro do Jogador ${slot}`)
  return frame
}

/**
 * Centro dos pixels da cor de um jogador na tela do jogo (o WebGL do Raylib, copiado para um canvas
 * 2D: o Raylib preserva o quadro pintado) ou na camada da partida, ou null.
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
    // O jogo desenha os personagens vinculados; a camada só o anel e o nome.
    expect(
      await Promise.all([1, 2, 3, 4].map(async (n) => Boolean(await centroid(frame, n, 'layer')))),
    ).toEqual([false, false, false, false])
  }
}

for (const engine of ['raylib2d', 'raylib3d'] as const) {
  const name = engine === 'raylib2d' ? 'Raylib 2D' : 'Raylib 3D'

  test(`o ${name} abre as quatro telas e o struct da criança vira o jogador`, async ({
    page,
  }, info) => {
    test.setTimeout(600_000)
    const errors: string[] = []
    await openLab(page, engine, errors)
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
    await everyoneOnEveryScreen(page)

    // O Jogador 1 anda pelo teclado da tela dele; a Tela 2 vê o personagem 1 andar pelo kernel. No
    // 3D os heróis são corpos que se empurram pela física do kernel (o 2 começa à direita do 1):
    // ali o 1 anda para a esquerda, para longe do 2.
    const key = engine === 'raylib3d' ? 'ArrowLeft' : 'ArrowRight'
    const sign = engine === 'raylib3d' ? -1 : 1
    const walked = async (from: { x: number }) =>
      sign * (((await centroid(two, 1))?.x ?? from.x) - from.x)
    const one = await screen(page, 1)
    const two = await screen(page, 2)
    const three = await screen(page, 3)
    const start = (await centroid(two, 1))!
    const otherBefore = (await centroid(three, 2))!
    await one
      .locator('canvas')
      .first()
      .click({ position: { x: 5, y: 5 } })
    await page.keyboard.down(key)
    await expect.poll(() => walked(start)).toBeGreaterThan(5)
    await page.keyboard.up(key)
    // O teclado do Jogador 1 nunca move o personagem de outro jogador.
    const otherAfter = (await centroid(three, 2))!
    expect(Math.abs(otherAfter.x - otherBefore.x)).toBeLessThan(1)
    expect(Math.abs(otherAfter.y - otherBefore.y)).toBeLessThan(1)

    // Pausar para a sala: o teclado não move ninguém até Continuar.
    await page.getByRole('button', { name: 'Pausar', exact: true }).click()
    await expect(status(page)).toHaveAttribute('data-phase', 'paused')
    // pause() faz um último passo no worker antes de parar. A Tela 2 pode
    // pintar esse passo depois de o painel já mostrar “Pausado”. Confirme
    // a posição parada antes de pressionar a tecla, sem tolerar movimento depois.
    let lastX = Number.NaN
    const paused = { x: Number.NaN }
    await expect
      .poll(
        async () => {
          const current = await centroid(two, 1)
          const previous = lastX
          lastX = current?.x ?? Number.NaN
          paused.x = lastX
          return Math.abs(lastX - previous)
        },
        { intervals: [150], timeout: 5000 },
      )
      .toBeLessThan(1)
    await one
      .locator('canvas')
      .first()
      .click({ position: { x: 5, y: 5 } })
    await page.keyboard.down(key)
    await page.waitForTimeout(1500)
    await page.keyboard.up(key)
    expect(Math.abs(((await centroid(two, 1))?.x ?? 0) - paused.x)).toBeLessThan(1)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await waitPlaying(page)
    await one
      .locator('canvas')
      .first()
      .click({ position: { x: 5, y: 5 } })
    await page.keyboard.down(key)
    await expect.poll(() => walked(paused)).toBeGreaterThan(5)
    await page.keyboard.up(key)
    await info.attach(`${engine}-lab-four-screens`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    })

    // Recomeçar remonta as quatro execuções, com os personagens de volta.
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
    expect(errors).toEqual([])
  })

  test(`o ${name}: recomeços seguidos voltam a jogar com as quatro telas`, async ({
    page,
  }, info) => {
    const cycles = 20
    test.setTimeout(cycles * 30_000)
    const errors: string[] = []
    await openLab(page, engine, errors)
    const started = Date.now()
    const restart = page.getByRole('button', { name: 'Recomeçar', exact: true })
    for (let cycle = 0; cycle < cycles; cycle++) {
      await test.step(`Recomeço ${cycle + 1} de ${cycles}`, async () => {
        // A sala entra em playing antes do primeiro desenho do WebGL. Confirme
        // o jogador de cada tela antes de desmontar as quatro execuções.
        for (const slot of [1, 2, 3, 4]) {
          const frame = await screen(page, slot)
          await expect.poll(() => centroid(frame, slot)).not.toBeNull()
        }
        await checkPlaying(page)
        try {
          await restart.click({ timeout: 30_000 })
        } catch (error) {
          await checkPlaying(page)
          throw error
        }
        await waitPlaying(page)
        await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
      })
    }
    await everyoneOnEveryScreen(page)
    await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
    await info.attach(`${engine}-lab-cycles`, {
      body: JSON.stringify({ cycles, seconds: (Date.now() - started) / 1000 }),
      contentType: 'application/json',
    })
    expect(errors).toEqual([])
  })

  // MP-42/MP-43: a placa de vídeo perde o desenho de uma das quatro telas (o WebGL2 do Raylib). A
  // partida de teste para inteira com a frase do laboratório (nenhuma tela segue com o jogo pela
  // metade), o projeto fica preservado, e abrir as quatro telas de novo volta com um
  // contexto novo em cada uma.
  test(`o ${name}: a perda do WebGL numa tela para a partida com a frase e a partida volta`, async ({
    page,
  }, info) => {
    test.setTimeout(600_000)
    const errors: string[] = []
    await openLab(page, engine, errors)
    await everyoneOnEveryScreen(page)
    const one = await screen(page, 1)
    const lost = await one.evaluate(() => {
      const canvas = [...document.querySelectorAll('canvas')].find(
        (item) => item.dataset.szLayer !== 'partida',
      )
      const gl = canvas?.getContext('webgl2')
      const extension = gl?.getExtension('WEBGL_lose_context')
      if (!extension) return false
      extension.loseContext()
      return true
    })
    expect(lost).toBe(true)
    await expect(status(page)).toHaveAttribute('data-phase', 'failed', { timeout: 60_000 })
    await expect(status(page)).toHaveText(
      'Uma das quatro telas não conseguiu rodar o programa Python, e a partida de teste parou. Seu projeto foi preservado.',
    )
    // O detalhe da equipe diz qual tela parou e por quê, com a frase do Raylib: a ponte da sala
    // fecha antes de a frase chegar (outra porta), e o fechamento não pode virar o motivo.
    await expect(page.locator('details pre')).toContainText(
      'Jogador 1: Error: A placa de vídeo perdeu o desenho do jogo. Rode o jogo de novo.',
    )
    await info.attach(`${engine}-lab-webgl-lost`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    })
    // Na partida parada, Recomeçar fica desligado: encerrar e abrir de novo.
    await expect(page.getByRole('button', { name: 'Recomeçar', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Abrir as quatro telas', exact: true }).click()
    await waitPlaying(page)
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(4)
    await everyoneOnEveryScreen(page)
    await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
    await expect(page.locator('iframe[title^="Tela do Jogador"]')).toHaveCount(0)
    expect(errors).toEqual([])
  })
}
