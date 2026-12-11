import { expect, test } from '@playwright/test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'

for (const band of AGE_BANDS)
  test(`quadro livre: ${band}`, async ({ page }, info) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`/?faixa=${band}&shell=0`)
    // A Faísca começa pelo quadro de Quem?, Onde? e O que acontece? (6 lugares), e o texto é
    // para o adulto escrever, recolhido no painel da ideia. O Explorador começa pelo plano do jogo
    // (Começo, Acontece, Final, Do que preciso, O que eu quero fazer e Meus passos: 15 lugares).
    // O Construtor começa pelo projeto em A fazer/Fazendo/Feito, o mapa das fases, a ficha do
    // herói e "De onde veio" (14 lugares). O Inventor começa pelo projeto, as quatro partes e os
    // cartões Dúvida, Hipótese, Verifiquei e Fonte (9 lugares).
    const inicio =
      band === 'faisca'
        ? 6
        : band === 'explorador'
          ? 15
          : band === 'construtor'
            ? 14
            : band === 'inventor'
              ? 9
              : 0
    // A galeria da faixa tem o botão grande da faixa (`CREATOR_GALLERY_BAND_COPY` do ui).
    const novo =
      band === 'faisca'
        ? 'Guardar uma ideia'
        : band === 'construtor' || band === 'inventor'
          ? 'Novo projeto'
          : 'Nova ideia'
    // A galeria comum junta a frase ao nome do cartão: só o botão grande da faixa é exato.
    await page
      .getByRole('button', { name: novo, exact: novo !== 'Nova ideia' })
      .first()
      .click()
    const saved = page.getByRole('status').filter({ hasText: 'Guardado na conta' })
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Ideia', exact: true }).click()
    if (band === 'faisca') await page.getByText('Escrever (para um adulto)').click()
    const text = page.getByLabel('O que você está pensando?')
    await text.fill('Minha floresta')
    await expect(page.getByRole('button', { name: 'Desenhar', exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Ideia', exact: true })).toBeDisabled()
    await expect(text).toHaveValue('Minha floresta')
    await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Refazer', exact: true }).click()
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Desenhar', exact: true }).click()
    const canvas = page.locator('svg.pz-board__canvas')
    await canvas.scrollIntoViewIfNeeded()
    const rect = await canvas.boundingBox()
    if (!rect) throw Error('Quadro ausente')
    await page.mouse.move(rect.x + 200, rect.y + 200)
    await page.mouse.down()
    await page.mouse.move(rect.x + 300, rect.y + 260, { steps: 10 })
    await page.mouse.up()
    await expect(page.locator('[data-node-id]')).toHaveCount(inicio + 2)
    await expect(saved).toBeVisible()
    await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
    await page.getByRole('button', { name: 'Ver lista', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Minha floresta', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Minha floresta', exact: true }).click()
    await expect(page.getByText('Pedir uma ideia ao Zappy', { exact: true })).toHaveCount(
      ['faisca', 'explorador'].includes(band) ? 0 : 1,
    )
    await page.getByRole('button', { name: 'Ver quadro', exact: true }).click()
    await page.screenshot({ path: info.outputPath(`${band}-desktop.png`) })
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.screenshot({ path: info.outputPath(`${band}-tablet.png`) })
    expect(await page.locator('body').evaluate((el) => el.scrollWidth <= innerWidth)).toBe(true)
    await page.reload()
    // No bloco da Faísca o botão de abrir leva o nome do quadro ("Abrir quadro <nome>").
    await page
      .getByRole('button', { name: /^Abrir quadro/ })
      .first()
      .click()
    await expect(page.locator('[data-node-id]')).toHaveCount(inicio + 2)
    await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
    await page.getByRole('button', { name: 'Versões', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Versões guardadas' })).toBeVisible()
  })

test('quadro completo: grupos, referências, imagem privada, versões e cópia recuperável', async ({
  page,
}) => {
  await page.goto('/?faixa=visionario&shell=0')
  const saved = page.getByRole('status').filter({ hasText: 'Guardado na conta' })
  await page.getByRole('button', { name: 'Nova ideia' }).click()
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Ideia', exact: true }).click()
  await page.getByLabel('O que você está pensando?').fill('Minha floresta')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
  await page.getByRole('button', { name: 'Novo grupo', exact: true }).click()
  await page.getByLabel('O que você está pensando?').fill('Seres vivos')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Minha floresta', exact: true }).click()
  await page.getByText('Mover e organizar', { exact: true }).click()
  await page
    .getByRole('combobox', { name: 'Grupo', exact: true })
    .selectOption({ label: 'Seres vivos' })
  await expect(saved).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Tipo de registro', exact: true })
    .selectOption('decision')
  await page.getByLabel('Etiquetas, separadas por vírgula').fill('natureza, escolha')
  await page.getByLabel('Referência (https://)').fill('https://example.org/referencia')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  await page.getByText('Ligar a outra ideia', { exact: true }).click()
  await page
    .getByRole('combobox', { name: 'Ideia', exact: true })
    .selectOption({ label: 'Seres vivos' })
  await page.getByLabel('O que liga as duas?').fill('Faz parte de')
  await page.getByRole('button', { name: 'Ligar ideias', exact: true }).click()
  await expect(saved).toBeVisible()
  await expect(page.locator('.pz-board__link')).toHaveCount(1)
  const encoded = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 32
    canvas.height = 32
    canvas.getContext('2d')!.fillRect(0, 0, 32, 32)
    return canvas.toDataURL('image/png').split(',')[1]!
  })
  await page.locator('input[type=file][accept^="image/"]').setInputFiles({
    name: 'desenho.png',
    mimeType: 'image/png',
    buffer: Buffer.from(encoded, 'base64'),
  })
  await expect(page.locator('svg image')).toHaveCount(1)
  await expect(saved).toBeVisible()
  await page.getByLabel('Descrição da imagem').fill('Minha imagem de referência')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(saved).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar quadro', exact: true }).click(),
  ])
  const downloaded = await download.path()
  if (!downloaded) throw Error('Cópia ausente')
  await page.getByRole('button', { name: 'Versões', exact: true }).click()
  await page.getByRole('button', { name: 'Versão 1', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Voltar a esta versão', exact: true }),
  ).toBeVisible()
  await expect(page.locator('[data-node-id]')).toHaveCount(3)
  await page.getByRole('button', { name: 'Voltar a esta versão', exact: true }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(0)
  await expect(saved).toBeVisible()
  await page.getByRole('button', { name: 'Voltar aos quadros', exact: true }).click()
  await page.locator('input[type=file][accept="application/json,.json"]').setInputFiles(downloaded)
  await expect(page.locator('[data-node-id]')).toHaveCount(3)
  await expect(saved).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Abrir quadro', exact: true }).first().click()
  await expect(page.locator('svg image')).toHaveCount(1)
  await expect(page.locator('.pz-board__link')).toHaveCount(1)
})

test('o limite de registros cabe no quadro e retoma sem perder ideias', async ({ page }) => {
  await page.goto('/?faixa=visionario&shell=0')
  await page.getByRole('button', { name: 'Nova ideia' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Guardado na conta' })).toBeVisible()
  for (let i = 0; i < 100; i++)
    await page.getByRole('button', { name: 'Ideia', exact: true }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(100)
  await expect(page.getByRole('status').filter({ hasText: 'Guardado na conta' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Abrir quadro', exact: true }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(100)
})
