import { expect, test } from '@playwright/test'

/** Packaging gate only. No editor, room admission or online publication claim. */
test('the SDK exists before authored head scripts and keeps the real body canvas connected', async ({
  page,
}) => {
  await page.goto('/')
  const frame = page.frameLocator('iframe')
  await expect(frame.locator('button')).toBeVisible()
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
          ...canvas.getContext('2d')!.getImageData(15, 15, 1, 1).data,
        ]),
    )
    .toEqual([255, 0, 0, 255])
})
