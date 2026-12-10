import { expect, type Page } from '@playwright/test'
import { COPY } from '../../pinta/src/core/copy'

/** A apresentação por faixa substituiu o seletor de nível por descoberta progressiva. */
export async function expandPintaMapOptions(page: Page) {
  const options = page.getByRole('button', {
    name: /^(Mais opções do mapa|Recolher opções do mapa)$/,
  })
  await expect(options).toBeVisible()
  if ((await options.getAttribute('aria-expanded')) !== 'true') await options.click()
  await expect(options).toHaveAttribute('aria-expanded', 'true')
  const tools = page
    .getByRole('toolbar', { name: COPY.a11y.tools, exact: true })
    .getByRole('button', {
      name: /^(Mais ferramentas|Recolher ferramentas)$/,
    })
  await expect(tools).toBeVisible()
  if ((await tools.getAttribute('aria-expanded')) !== 'true') await tools.click()
  await expect(tools).toHaveAttribute('aria-expanded', 'true')
}
