import { expect, type Page } from '@playwright/test'

/** O aluno do crachá do ensaio (`/ensaio/escola/aluno`): o tablet novo e o código do crachá. */
export interface SchoolTabletPupil {
  /** A origem do app Kids (a porta única do ensaio). */
  readonly origin: string
  readonly nickname: string
  readonly profileId: string
  /** O código de preparar o tablet, gerado agora no Auth (vale 10 minutos). */
  readonly deviceCode: string
  /** O código do crachá do ano letivo. */
  readonly badgeCode: string
}

/**
 * Multiplayer na escola: o aluno entra pela entrada REAL do tablet no app Kids, como na escola. O
 * adulto preparou o tablet (o código do app Escola), o aluno digita o código do crachá, confere que
 * é ele e entra. Os cookies do tablet e da sessão do crachá saem das respostas do próprio app.
 * Devolve a sessão do crachá desta página (a prova `sz-session` que o tablet manda nas mutações).
 */
export async function enterSchoolTablet(page: Page, pupil: SchoolTabletPupil): Promise<string> {
  await page.goto(`${pupil.origin}/escola/entrar`)
  await page.getByLabel('Código do tablet').fill(pupil.deviceCode)
  await page.getByRole('button', { name: 'Preparar o tablet' }).click()
  await page.getByLabel('Ou digite o código').fill(pupil.badgeCode)
  await page.getByRole('button', { name: 'Conferir o código' }).click()
  await expect(page.getByRole('heading', { name: pupil.nickname })).toBeVisible({
    timeout: 30_000,
  })
  await page.getByRole('button', { name: 'Sou eu, entrar' }).click()
  await page.waitForURL(`${pupil.origin}/escola`, { timeout: 30_000 })
  const session = await page.locator('meta[name="sz-session"]').getAttribute('content')
  if (!session) throw new Error('O tablet entrou sem a sessão do crachá na página.')
  return session
}
