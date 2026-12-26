import { expect, type Page, test } from '@playwright/test'

// 24/12/2026: a cada mudança no palco a prévia recarregava e piscava em branco.
const PREVIA = 'iframe[title="Pré-visualização"]'

const personagens = (page: Page) =>
  page.getByRole('region', { name: 'Personagens', exact: true }).locator('button[aria-pressed]')

async function abrir(page: Page, aula: string) {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto(`/aula?aula=${aula}&faixa=explorador`)
  await page.getByRole('treeitem', { name: 'Quando', exact: true }).waitFor()
  await expect(personagens(page).first()).toBeVisible()
  // O motor da mesa 3D é módulo: chega depois do documento.
  await expect
    .poll(() =>
      page
        .frameLocator(PREVIA)
        .locator('body')
        .evaluate(() => 'SZCenaViva' in window)
        // O documento da abertura ainda está trocando: pergunta de novo.
        .catch(() => false),
    )
    .toBe(true)
  // A abertura assenta (a espera de 800 ms da prévia) antes de contar recargas.
  await page.waitForTimeout(2000)
  await page.evaluate((seletor) => {
    const contagem = { recargas: 0, fotos: 0 }
    Object.assign(window, { __troca: contagem })
    document.querySelector(seletor)?.addEventListener('load', () => contagem.recargas++)
    new MutationObserver((mudancas) => {
      for (const mudanca of mudancas)
        for (const no of mudanca.addedNodes)
          if (no instanceof HTMLElement && no.matches('[data-sz-preview-troca]')) contagem.fotos++
    }).observe(document.body, { subtree: true, childList: true })
  }, PREVIA)
}
const trocas = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __troca: { recargas: number; fotos: number } }).__troca,
  )
const cena = (page: Page) =>
  page
    .frameLocator(PREVIA)
    .locator('body')
    .evaluate(() => {
      const motor = (
        window as unknown as {
          SZCenaViva: { estado(): { cena: string; personagens: { quem: string }[] } }
        }
      ).SZCenaViva.estado()
      return { cena: motor.cena, elenco: motor.personagens.map((p) => p.quem) }
    })

for (const aula of ['guarda-estrelas/aula-1', 'o-foguete-na-mesa-3d/aula-1'])
  test(`${aula}: arrumar o palco não recarrega a prévia`, async ({ page }) => {
    test.setTimeout(60_000)
    await abrir(page, aula)
    const antes = await cena(page)
    await personagens(page).nth(1).click()
    await page.getByRole('button', { name: /^Tirar .* da cena$/ }).click()
    await expect.poll(async () => (await cena(page)).elenco.length).toBe(antes.elenco.length - 1)
    // Passa da espera da prévia: nenhuma recarga atrasada.
    await page.waitForTimeout(1500)
    expect(await trocas(page)).toEqual({ recargas: 0, fotos: 0 })
    // O Rodar do palco continua com a arrumação nova.
    // Há mudança por testar: ele pulsa, e o clique do Playwright esperaria ele parar.
    await page
      .frameLocator(PREVIA)
      .getByRole('button', { name: 'Rodar', exact: true })
      .click({ force: true })
    expect((await cena(page)).elenco).toHaveLength(antes.elenco.length - 1)
  })

// 26/12/2026: no Explorador o jogo só começa quando a criança aperta Rodar.
test('montar não roda; o Rodar troca o jogo com a foto por cima, e mudar para de novo', async ({
  page,
}) => {
  test.setTimeout(60_000)
  await abrir(page, 'guarda-estrelas/aula-1')
  await page.getByRole('treeitem', { name: 'Quando', exact: true }).click()
  await page
    .locator('.blocklyFlyout g.blocklyDraggable:visible')
    .first()
    .click({ position: { x: 36, y: 32 } })
  const selo = page.locator('[data-sz-selo-do-jogo]')
  const rodar = page.frameLocator(PREVIA).getByRole('button', { name: 'Rodar', exact: true })
  const destaque = page.frameLocator(PREVIA).locator('html[data-sz-testar]')
  await expect(selo).toHaveText('Parado')
  await expect(destaque).toHaveCount(1)
  // Passa da espera da prévia: o bloco novo não recarrega nem roda nada.
  await page.waitForTimeout(1500)
  expect(await trocas(page)).toEqual({ recargas: 0, fotos: 0 })
  await rodar.click({ force: true })
  await expect.poll(async () => (await trocas(page)).recargas).toBe(1)
  expect((await trocas(page)).fotos).toBe(1)
  await expect(selo).toHaveText('Rodando')
  await expect(destaque).toHaveCount(0)
  await expect(page.locator('[data-sz-preview-troca]')).toHaveCount(0)
})
