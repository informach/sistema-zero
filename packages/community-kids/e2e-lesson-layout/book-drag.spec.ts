import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('gesto do livro: câmera e folha antes e depois', async ({ browser }, info) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
  })
  try {
    const page = await context.newPage()
    await page.goto(`${info.project.use.baseURL}/?workspace-lifetime=book`)
    const canvas = page.locator('canvas').first()
    await expect(canvas).toBeVisible({ timeout: 60000 })
    const label = () =>
      page
        .locator('span')
        .filter({ hasText: /^(Capa|\d+–\d+ de \d+)$/ })
        .innerText()
    await expect.poll(label).toBe('Capa')
    const read = () =>
      page.evaluate(() => (window as Window & { __bookProbe?: { camera: number[] } }).__bookProbe)
    await expect.poll(async () => (await read())?.camera.length).toBe(4)
    const before = await read()
    const box = await canvas.boundingBox()
    if (!before || !box) throw new Error('Canvas/probe missing')
    const beforeLabel = await label()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 25, { steps: 8 })
    await page.mouse.up()
    await expect
      .poll(async () => JSON.stringify((await read())?.camera), { timeout: 15000 })
      .not.toBe(JSON.stringify(before.camera))
    const afterLabel = await label()
    await writeFile(
      info.outputPath('drag.json'),
      JSON.stringify({
        policy: process.env.BOOK_POLICY,
        beforeLabel,
        afterLabel,
        before,
        after: await read(),
      }),
    )
  } finally {
    await context.close()
  }
})
