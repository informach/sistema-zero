import { expect, test } from '@playwright/test'

/** Packaging gate only. No editor, room admission or online publication claim. */
test('the SDK exists before authored head scripts and keeps the real body canvas connected', async ({
  page,
}) => {
  await page.goto('/')
  const frame = page.frameLocator('iframe')
  await expect(frame.getByRole('button', { name: 'Meu botão' })).toBeVisible()
  const facts = await frame
    .locator('body')
    .evaluate(() => (window as unknown as { CLASSIC_FACTS: unknown }).CLASSIC_FACTS)
  expect(facts).toEqual({
    sdkAtHead: 'object',
    connected: true,
    sameCanvas: true,
    width: 480,
    height: 360,
    privateBootstrapAbsent: true,
  })
  await frame.getByRole('button', { name: 'Meu botão' }).click()
  await expect(frame.locator('body')).toHaveAttribute('data-clicked', 'true')
  await expect
    .poll(() =>
      frame
        .locator('canvas')
        .evaluate((canvas: HTMLCanvasElement) => [
          ...canvas
            .getContext('2d')!
            .getImageData(
              Math.floor((15 * canvas.width) / 480),
              Math.floor((15 * canvas.height) / 360),
              1,
              1,
            ).data,
        ]),
    )
    .toEqual([255, 0, 0, 255])
})

test('confirmed heroes survive authored clear and reproject against the resized logical stage', async ({
  page,
}) => {
  const response = await page.request.get('/public-heroes')
  expect(response.ok()).toBe(true)
  const positions: [number, number, number][] = await response.json()
  expect(positions).toHaveLength(4)
  await page.goto('/')
  const frame = page.frameLocator('iframe')
  await expect(frame.getByRole('button', { name: 'Mudar palco' })).toBeVisible()
  const colors = (width: number, height: number) =>
    frame.locator('canvas').evaluate(
      (canvas: HTMLCanvasElement, expected) => {
        const context = canvas.getContext('2d')
        if (!context) throw new Error('The real canvas context is missing')
        // Independent center projection, using only public kernel positions and the documented 12 px/unit.
        return expected.positions.map(([x, y]) => [
          ...context.getImageData(
            Math.floor(((expected.width / 2 + x * 12) * canvas.width) / expected.width),
            Math.floor(((expected.height / 2 - y * 12) * canvas.height) / expected.height),
            1,
            1,
          ).data,
        ])
      },
      { positions, width, height },
    )
  await expect
    .poll(() => colors(480, 360))
    .toEqual(Array.from({ length: 4 }, () => [56, 189, 248, 255]))
  await frame.getByRole('button', { name: 'Mudar palco' }).click()
  await expect
    .poll(() => colors(640, 400))
    .toEqual(Array.from({ length: 4 }, () => [56, 189, 248, 255]))
})
