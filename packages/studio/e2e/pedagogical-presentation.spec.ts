import { expect, test } from '@playwright/test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'

test.use({ viewport: { width: 1280, height: 900 } })

// A galeria do playground também segue a faixa. Conferir o nome acessível em cada uma.
const startByBand = {
  faisca: /^Criar um jogo/,
  explorador: /^Começar do zero/,
  construtor: 'Novo projeto',
  inventor: 'Novo projeto',
  arquiteto: 'Novo projeto',
  visionario: 'Novo projeto',
  realizador: 'Novo projeto',
} satisfies Record<(typeof AGE_BANDS)[number], string | RegExp>

for (const band of AGE_BANDS) {
  test(`${band}: cria, edita e retoma com a apresentação automática`, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (cause) => errors.push(cause.message))
    await page.goto(`/?faixa=${band}`)
    await page.getByRole('button', { name: startByBand[band] }).first().click()
    const criaNoPalco = band === 'faisca' || band === 'explorador'
    if (criaNoPalco) {
      // Nas duas faixas a criança escolhe o lugar; na Faísca o jogo nasce com nome, no Explorador ela
      // confere o nome antes de abrir.
      const onde = page.getByRole('dialog', { name: 'Onde vai ser o seu jogo?' })
      await onde.getByRole('button', { name: /^No palco/ }).click()
      await onde
        .getByRole('button', { name: band === 'faisca' ? 'Começar' : 'Continuar', exact: true })
        .click()
      if (band === 'explorador') await page.getByRole('button', { name: 'Criar e abrir' }).click()
    } else {
      await page.getByRole('dialog').getByRole('textbox').fill('minha-ideia')
      await page.getByRole('button', { name: 'Criar e abrir', exact: true }).click()
    }
    await page.locator('.blocklySvg').first().waitFor()
    // O "Começar" tracejado só aparece com o editor pronto para receber blocos.
    if (criaNoPalco) await page.locator('.sz-cv-fantasma').waitFor()
    if (!criaNoPalco)
      await expect(
        page
          .locator('.blocklyToolboxCategory')
          // O essencial do Realizador é o Jogo de Treino, sem a gaveta de Programação.
          .filter({ hasText: band === 'realizador' ? 'Jogo de Treino' : 'Programação' })
          .first(),
      ).toBeVisible()
    await page
      .locator('.blocklyToolboxCategory')
      .filter({ hasText: criaNoPalco ? 'Quando' : 'Áreas do projeto' })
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
    if (criaNoPalco) {
      // Cena Viva (C4): o projeto novo destas faixas se controla pelo palco; a barra de cima não
      // repete Rodar nem Parar.
      await expect(page.getByRole('button', { name: 'Parar', exact: true })).toHaveCount(0)
    } else {
      await page.getByRole('button', { name: 'Parar', exact: true }).click()
      await page.getByRole('button', { name: 'Rodar', exact: true }).click()
    }
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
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
