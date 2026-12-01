import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, expect } from '@playwright/test'
import {
  createMoradaHouse,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  MoradaHouseSchema,
  type MoradaVector,
} from '@sistemazero/core/morada'

declare global {
  interface Window {
    __moradaPointerQA?: {
      project(point: MoradaVector): { x: number; y: number }
      zoom(): number
      enabled(): boolean
      removePiece(): void
      grabs(): number
    }
    __moradaQA?: { project(point: MoradaVector): { x: number; y: number } }
  }
}

const evidence = process.env.EVIDENCE_DIR
if (!evidence) throw new Error('EVIDENCE_DIR obrigatório')
await mkdir(evidence, { recursive: true })
const checks: { id: string; passed: boolean; detail: unknown }[] = []
const check = (id: string, passed: boolean, detail: unknown) => {
  checks.push({ id, passed, detail })
  console.log(JSON.stringify({ id, passed, detail }))
}
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.text().startsWith('MORADA_REVIEW_')) console.log(message.text())
  })
  const base = process.env.ROOM_QA_URL ?? 'http://127.0.0.1:5284'
  const chair = MORADA_CATALOG.pieces['moveis/cadeiras/cadeira_escritorio_rosa_pacote']
  if (!chair) throw new Error('Cadeira ausente do catálogo')
  const center: MoradaVector = [
    2 + (chair.min[0] + chair.max[0]) / 2,
    (chair.min[1] + chair.max[1]) / 2,
    1 + (chair.min[2] + chair.max[2]) / 2,
  ]
  const project = (point: MoradaVector) =>
    page.evaluate((p) => {
      if (!window.__moradaPointerQA) throw new Error('Projeção indisponível')
      return window.__moradaPointerQA.project(p)
    }, point)
  await page.goto(`${base}/?pointer=1`)
  await page.waitForFunction(() => window.__moradaPointerQA?.enabled())
  await page.waitForLoadState('networkidle')
  const from = await project(center)
  const to = await project([center[0] + 0.5, center[1], center[2]])
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 12 })
  await page.mouse.up()
  const instances = JSON.parse(await page.locator('#pointer-house').innerText()) as {
    position: number[]
  }[]
  const position = instances[0]?.position
  check(
    'legacy-drag-frame',
    Boolean(position && position[0] === 2.5 && position[1] === 0 && position[2] === 1),
    position,
  )
  await page.screenshot({ path: join(evidence, 'legacy-drag.png') })

  await page.goto(`${base}/?pointer=1&grab=1`)
  await page.waitForFunction(() => window.__moradaPointerQA?.enabled())
  await page.waitForLoadState('networkidle')
  const point = await project(center)
  const cdp = await context.newCDPSession(page)
  const first = { id: 1, x: point.x, y: point.y, radiusX: 1, radiusY: 1, force: 1 }
  const second = { ...first, id: 2, x: point.x + 1, y: point.y + 1 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, second] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [second] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const before = await page.evaluate(() => window.__moradaPointerQA?.zoom())
  await page.mouse.move(point.x, point.y)
  await page.mouse.wheel(0, -180)
  let zoomError: string | undefined
  await page
    .waitForFunction((value) => window.__moradaPointerQA?.zoom() !== value, before, {
      timeout: 2000,
    })
    .catch((error: Error) => {
      zoomError = error.message
    })
  const after = await page.evaluate(() => window.__moradaPointerQA?.zoom())
  const enabled = await page.evaluate(() => window.__moradaPointerQA?.enabled())
  check(
    'two-finger-release',
    enabled === true &&
      before !== undefined &&
      after !== undefined &&
      before !== after &&
      zoomError === undefined,
    { before, after, enabled, zoomError },
  )
  await page.screenshot({ path: join(evidence, 'two-fingers.png') })

  await page.goto(`${base}/?pointer=1&grab=1`)
  await page.waitForFunction(() => window.__moradaPointerQA?.enabled())
  await page.waitForLoadState('networkidle')
  const heldPoint = await project(center)
  await page.mouse.move(heldPoint.x, heldPoint.y)
  await page.mouse.down()
  await expect.poll(() => page.evaluate(() => window.__moradaPointerQA?.enabled())).toBe(false)
  await page.evaluate(() => window.__moradaPointerQA?.removePiece())
  await expect.poll(() => page.locator('#pointer-house').innerText()).toBe('[]')
  await page.mouse.move(heldPoint.x + 60, heldPoint.y, { steps: 8 })
  await page.mouse.up()
  const removedGrab = await page.evaluate(() => ({
    grabs: window.__moradaPointerQA?.grabs(),
    enabled: window.__moradaPointerQA?.enabled(),
  }))
  check(
    'unmount-during-press',
    removedGrab.grabs === 0 && removedGrab.enabled === true,
    removedGrab,
  )
  await page.screenshot({ path: join(evidence, 'unmounted-press.png') })

  const trophy = MORADA_CATALOG.pieces['trophy/trofeu-console']
  const shelf = MORADA_CATALOG.pieces[MORADA_TROPHY_SHELF]
  const cactus = MORADA_CATALOG.pieces['moveis/plantas/planta_mini_cacto_flor']
  if (!trophy || !shelf || !cactus) throw new Error('Peças da conferência ausentes')
  const roomHouse = async () =>
    MoradaHouseSchema.parse(
      (await (await page.request.get(`${base}/api/members/house`)).json()).house,
    )
  const openRoom = async () => {
    await page.request.post(`${base}/__qa/state`, {
      data: {
        house: createMoradaHouse(),
        owned: [trophy.id, shelf.id, cactus.id],
      },
    })
    await page.goto(`${base}/?avatar=0`)
    await page.waitForFunction(() => Boolean(window.__moradaQA))
    await page.waitForLoadState('networkidle')
    const skip = page.getByRole('button', { name: 'Pular', exact: true })
    if (await skip.isVisible()) await skip.click()
  }
  const selectTrophy = async () => {
    await page.getByRole('button', { name: 'Troféus', exact: true }).click()
    await page.getByRole('button', { name: trophy.label }).first().click()
    console.log(
      JSON.stringify({
        event: 'trophy-selected',
        asksForShelf: await page
          .getByText('Primeiro, a vitrine. Depois o troféu vai direto para ela.')
          .isVisible(),
      }),
    )
  }
  const dropShelf = async () => {
    const at = await page.evaluate(() => {
      if (!window.__moradaQA) throw new Error('Projeção do quarto indisponível')
      return window.__moradaQA.project([0, 0, 1.5])
    })
    await page.mouse.move(at.x - 20, at.y - 20)
    await page.mouse.move(at.x, at.y, { steps: 4 })
    await page.mouse.click(at.x, at.y)
    await expect
      .poll(async () => (await roomHouse()).instances.some((i) => i.pieceId === shelf.id))
      .toBe(true)
  }
  await openRoom()
  await selectTrophy()
  await page.getByRole('button', { name: 'Plantas', exact: true }).click()
  await page.getByRole('button', { name: cactus.label }).first().click()
  await page.getByRole('button', { name: 'Troféus', exact: true }).click()
  await page.getByRole('button', { name: shelf.label }).first().click()
  await dropShelf()
  const independent = await roomHouse()
  check('abandoned-trophy-session', !independent.instances.some((i) => i.pieceId === trophy.id), {
    trophies: independent.instances.filter((i) => i.pieceId === trophy.id).length,
  })
  await page.screenshot({ path: join(evidence, 'independent-shelf.png') })

  await openRoom()
  await selectTrophy()
  await dropShelf()
  const combined = await roomHouse()
  const hasBoth =
    combined.instances.some((i) => i.pieceId === shelf.id) &&
    combined.instances.some((i) => i.pieceId === trophy.id)
  const undo = page.getByRole('button', { name: 'Desfazer', exact: true })
  await undo.click()
  await expect
    .poll(async () => (await roomHouse()).instances.some((i) => i.pieceId === shelf.id))
    .toBe(false)
  const restored = await roomHouse()
  check(
    'one-undo-for-shelf-and-trophy',
    hasBoth &&
      (await undo.isDisabled()) &&
      !restored.instances.some((i) => i.pieceId === trophy.id),
    {
      hasBoth,
      undoDisabled: await undo.isDisabled(),
      placed: combined.instances.map((i) => ({
        id: i.id,
        pieceId: i.pieceId,
        parentId: i.parentId,
      })),
    },
  )
  await page.screenshot({ path: join(evidence, 'one-undo.png') })
  if (errors.length) check('page-errors', false, errors)
} catch (error) {
  check('reproduction-error', false, error instanceof Error ? error.message : String(error))
} finally {
  await browser.close()
  await writeFile(join(evidence, 'review-results.json'), JSON.stringify({ checks }, null, 2))
}
if (checks.some((result) => !result.passed)) process.exitCode = 1
