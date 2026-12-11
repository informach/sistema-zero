import { expect, type Page } from '@playwright/test'
import { COPY } from '../../pinta/src/core/copy'

/** A apresentação por faixa substituiu o seletor de nível por descoberta progressiva. */
export async function expandPintaMapOptions(page: Page) {
  await expect(page.getByLabel('Nível das ferramentas', { exact: true })).toHaveCount(0)
  const toolbar = page.getByRole('toolbar', { name: COPY.a11y.tools, exact: true })
  await expect(toolbar).toBeVisible()
  const options = page.getByRole('button', {
    name: /^(Mais opções do mapa|Recolher opções do mapa)$/,
  })
  // Inventor em diante já abre com estas opções; nas faixas iniciais há expansão.
  if (await options.count()) {
    await expect(options).toBeVisible()
    if ((await options.getAttribute('aria-expanded')) !== 'true') await options.click()
    await expect(options).toHaveAttribute('aria-expanded', 'true')
  }
  // Confere o resultado real também quando a faixa dispensa o botão de expansão.
  await expect(page.getByRole('button', { name: COPY.tiles.addGroup, exact: true })).toBeVisible()
  const tools = toolbar.getByRole('button', {
    name: /^(Mais ferramentas|Recolher ferramentas)$/,
  })
  await expect(tools).toBeVisible()
  if ((await tools.getAttribute('aria-expanded')) !== 'true') await tools.click()
  await expect(tools).toHaveAttribute('aria-expanded', 'true')
}

/** O painel móvel pode ser recolhido para liberar o papel e reaberto para editar os detalhes. */
export async function setPintaMapPanelsOpen(page: Page, open: boolean) {
  const summary = page.getByText(COPY.scene.mapPanels, { exact: true })
  if (!(await summary.isVisible())) return
  const details = summary.locator('..')
  const current = await details.evaluate((element) => (element as HTMLDetailsElement).open)
  if (current !== open) await summary.click()
  await expect(details).toHaveJSProperty('open', open)
}
