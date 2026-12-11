import { expect, test } from '@playwright/test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'

test.use({ viewport: { width: 1280, height: 900 } })

for (const band of AGE_BANDS) {
  test(`${band}: cria, edita e retoma com a apresentação automática`, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (cause) => errors.push(cause.message))
    await page.goto(`/?faixa=${band}`)
    // Nas faixas da proposta visual a galeria tem o botão grande da faixa no lugar do
    // "+ Novo projeto" do cabeçalho (`CREATOR_GALLERY_BAND_COPY` do ui).
    const novo =
      band === 'faisca'
        ? 'Criar um jogo'
        : band === 'explorador'
          ? 'Novo jogo'
          : band === 'construtor'
            ? 'Novo projeto'
            : '+ Novo projeto'
    await page.getByRole('button', { name: novo, exact: true }).click()
    await page.getByRole('dialog').getByRole('textbox').fill('minha-ideia')
    await page.getByRole('button', { name: 'Criar e abrir', exact: true }).click()
    await page.locator('.blocklySvg').first().waitFor()
    if (!['faisca', 'explorador'].includes(band))
      await expect(
        page.locator('.blocklyToolboxCategory').filter({ hasText: 'Programação' }),
      ).toBeVisible()
    await page
      .locator('.blocklyToolboxCategory')
      .filter({ hasText: band === 'faisca' ? 'Quando' : 'Áreas do projeto' })
      .first()
      .click()
    const block = await page
      .locator('.blocklyToolboxFlyout:visible .blocklyDraggable')
      .first()
      .boundingBox()
    const main = await page.locator('.blocklyMainBackground').first().boundingBox()
    if (!block || !main)
      throw new Error('A paleta e o espaço de edição precisam estar utilizáveis.')
    await page.mouse.move(block.x + block.width / 2, block.y + 20)
    await page.mouse.down()
    await page.mouse.move(main.x + Math.min(main.width - 100, 400), main.y + 200, { steps: 18 })
    await page.mouse.up()
    await expect(page.getByRole('button', { name: 'Desfazer', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Refazer', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Refazer', exact: true }).click()
    await page.getByRole('button', { name: 'Parar', exact: true }).click()
    await page.getByRole('button', { name: 'Rodar', exact: true }).click()
    await expect(page.getByText('Salvo', { exact: true })).toBeVisible()
    await page.screenshot({ path: info.outputPath('desktop.png') })
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.screenshot({ path: info.outputPath('tablet.png') })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
    const reopen = new URL(page.url())
    reopen.searchParams.set('faixa', band)
    await page.goto(reopen.toString())
    await page.locator('.blocklySvg').first().waitFor()
    await expect(page.getByText('Não foi possível carregar o editor', { exact: true })).toHaveCount(
      0,
    )
    expect(errors).toEqual([])
  })
}
