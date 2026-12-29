import { expect, test } from '@playwright/test'
import { materializeTestTemplate } from '../../studio-runtime/tests/template-files'
import { createTestProArtifact } from './helpers/proArtifact'

// Só o relógio deste teste é controlado. O laboratório cronometra os quadros reais.
test('a ilha 3D reduz o buffer sob carga e mantém o tamanho visível e o jogo', async ({ page }) => {
  await page.addInitScript(() => {
    const schedule = window.requestAnimationFrame.bind(window)
    let elapsed = 0,
      previous = -1
    window.requestAnimationFrame = (callback) =>
      schedule((now) => {
        if (now !== previous) {
          elapsed += document.documentElement.dataset.slow === 'yes' ? 50 : 16
          previous = now
        }
        callback(elapsed)
      })
  })
  const id = 'three-exploration'
  const { allFiles } = await materializeTestTemplate(id)
  const artifact = await createTestProArtifact(page, allFiles, id)
  try {
    const frame = page.frameLocator('#game')
    const canvas = frame.locator('#stage canvas')
    const sizes = () =>
      canvas.evaluate((el: HTMLCanvasElement) => ({
        pixels: el.width,
        width: el.clientWidth,
        height: el.clientHeight,
      }))
    await frame.locator('#start').click()
    const before = await sizes()
    expect(before.pixels).toBeGreaterThan(0)
    await canvas.evaluate(() => {
      document.documentElement.dataset.slow = 'yes'
    })
    await expect.poll(async () => (await sizes()).pixels).toBe(Math.floor(before.pixels * 0.55))
    const after = await sizes()
    expect(after.width).toBe(before.width)
    expect(after.height).toBe(before.height)
    await canvas.evaluate(() => {
      document.documentElement.dataset.slow = 'no'
    })
    await frame.getByRole('button', { name: 'Efeitos: completos' }).click()
    await expect.poll(sizes).toEqual(before)
    await expect(frame.locator('#pause')).toBeEnabled()
  } finally {
    await artifact.dispose()
  }
})
