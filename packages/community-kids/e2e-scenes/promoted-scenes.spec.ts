import { expect, type Page, test } from '@playwright/test'

const scenes = [
  'jeito-aparencia-regra',
  'jeito-pixel-grade',
  'jeito-quadros',
  'jeito-vetor-formas',
  'jeito-camadas',
  'jeito-folha-quadros',
  'jeito-pedras-animadas',
  'jeito-versao-publicada',
  'timed-shield',
  'spread-shot',
  'enemy-fire',
  'boss-health',
  'weapon-swap',
] as const

async function open(page: Page, scene: string) {
  await page.goto(`/?scene=${scene}`)
  await expect(page.locator('.sz-discovery-moldura')).toBeVisible()
}

for (const width of [390, 1280]) {
  for (const scene of scenes) {
    test(`${scene}: tela e controles reais em ${width}px`, async ({ page }, info) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.setViewportSize({ width, height: 900 })
      await open(page, scene)
      await expect(page.locator('.sz-discovery-palco svg').first()).toBeVisible()
      expect(await page.locator('.free-controls button').count()).toBeGreaterThan(0)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      ).toBe(true)
      expect(errors).toEqual([])
      await page.screenshot({ path: info.outputPath('scene.png'), fullPage: true })
    })
  }
}

test('a grade registra os quatro experimentos pelos controles reais', async ({ page }) => {
  await open(page, 'jeito-pixel-grade')
  for (const name of [
    'Espelho lado a lado',
    'Pintar a asa',
    'Balde de tinta',
    'Abrir um buraco na borda',
    'Balde de tinta',
    'Tamanho do jogo',
  ]) {
    await page.getByRole('button', { name, exact: true }).click()
  }
  await expect(page.getByText('4 de 4 descobertas', { exact: true })).toBeVisible()
})

test('a arma troca, dispara e reinicia pelos controles reais', async ({ page }) => {
  await open(page, 'weapon-swap')
  for (const name of [
    'Apertar E',
    'Pegar o item de plasma',
    'Apertar Espaço',
    'Apertar E',
    'Apertar Espaço',
    'Nova partida',
  ]) {
    await page.getByRole('button', { name, exact: true }).click()
  }
  await expect(page.getByText('4 de 4 descobertas', { exact: true })).toBeVisible()
  await expect(page.locator('[data-item-plasma]')).toBeVisible()
})
