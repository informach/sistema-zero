import { expect, type Page, test } from '@playwright/test'
import type {} from './client'

async function ready(page: Page, name: string) {
  await expect(page.getByRole('button', { name, exact: true })).toBeVisible({ timeout: 40_000 })
  await expect(page.locator('.blocklySvg').first()).toBeVisible()
}
async function rename(page: Page, before: string, after: string) {
  await page.getByRole('button', { name: before, exact: true }).click()
  const input = page.getByRole('textbox', { name: 'Nome do projeto', exact: true })
  await input.fill(after)
  await input.press('Tab')
  await expect
    .poll(() => page.evaluate(async () => (await globalThis.ct03LessonHost.read())?.name))
    .toBe(after)
}
async function material(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const project = await globalThis.ct03LessonHost.read()
        const asset = project?.assets?.find((item) => item.id === 'lesson-art-meu-cenario')
        return {
          name: asset?.name,
          source: asset?.source,
          sourceId: asset?.regional?.sourceId,
          expected: globalThis.ct03LessonHost.setup.sourceId,
          personal: asset?.libId,
        }
      }),
    )
    .toMatchObject({
      name: 'meu-cenario',
      source: 'lesson-art',
      sourceId: expect.any(String),
      personal: undefined,
    })
  const facts = await page.evaluate(async () => ({
    project: await globalThis.ct03LessonHost.read(),
    setup: globalThis.ct03LessonHost.setup,
    sentinel: await globalThis.ct03LessonHost.readSentinel(),
  }))
  expect(
    facts.project?.assets?.find((item) => item.id === 'lesson-art-meu-cenario')?.regional?.sourceId,
  ).toBe(facts.setup.sourceId)
  expect(facts.sentinel?.name).toBe('Outra criança preservada')
  return facts
}

test('host real prepara arte regional na primeira abertura, salva e reabre por perfil', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await ready(page, 'Projeto da aula')
  await rename(page, 'Projeto da aula', 'Meu cenário guardado')
  await material(page)
  await page.reload()
  await ready(page, 'Meu cenário guardado')
  await material(page)
  await page.goto('/?owner=b')
  await ready(page, 'Projeto da aula')
  await rename(page, 'Projeto da aula', 'Projeto do outro perfil')
  await material(page)
  await page.goto('/')
  await ready(page, 'Meu cenário guardado')
  await material(page)
  await page.screenshot({ path: info.outputPath('host-primeira-abertura.png') })
  expect(errors).toEqual([])
})

test('host real migra trabalho antigo e reabre offline sem recriar ou perder o cenário', async ({
  page,
}) => {
  await page.goto('/?legacy=1')
  await ready(page, 'Meu trabalho antigo')
  await rename(page, 'Meu trabalho antigo', 'Continuado na aula')
  const before = await material(page)
  expect(await page.evaluate(() => globalThis.ct03LessonHost.readLegacy())).toBeNull()
  await page.route('**/api/members/lessons/**/studio-context', (route) =>
    route.abort('internetdisconnected'),
  )
  await page.goto('/')
  await ready(page, 'Continuado na aula')
  const after = await material(page)
  expect(after.project?.id).toBe(before.project?.id)
  expect(after.project?.assets).toEqual(before.project?.assets)
})
