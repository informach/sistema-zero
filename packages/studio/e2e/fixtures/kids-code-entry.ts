import { expect, type Page } from '@playwright/test'

/** Um aparelho novo chega diretamente ao campo. O convite deve sobreviver ao login. */
export async function enterKidsCode(page: Page, code: string, action: 'tap' | 'click') {
  const field = page.getByRole('textbox', { name: 'Código de acesso' })
  await expect(field).toBeVisible({ timeout: 30_000 })
  await field.fill(code)
  const enter = page.getByRole('button', { name: 'Entrar', exact: true })
  await expect(enter).toBeEnabled({ timeout: 30_000 })
  await enter[action]()
}
