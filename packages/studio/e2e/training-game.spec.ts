import { expect, type Page, test } from '@playwright/test'
import { createCheckScope, prepareClassicCheckDocument } from '../src/check/serverCheck'
import { createEmptyProject, type Project } from '../src/core/project'
import { generateProjectFiles } from '../src/generators/project'
import { trainingGameExamples } from '../src/official-extensions/training-game/examples'
import { trainingGameManifest } from '../src/official-extensions/training-game/manifest'

/**
 * O Jogo de Treino no documento da conferência (o mesmo que o executor do studio-runtime abre):
 * o jogo começa sozinho, sem tela de "Começar", e a criança joga a rodada tocando na resposta.
 */
function exampleProject(name: string): Project {
  const example = trainingGameExamples.find((entry) => entry.name === name)
  if (!example) throw new Error(`Exemplo ausente: ${name}`)
  return {
    ...createEmptyProject(`jogo-de-treino-${name}`, name),
    createdAt: 0,
    updatedAt: 0,
    ir: example.ir,
    files: generateProjectFiles({ ir: example.ir, projectName: name }),
    installedExtensions: [
      { id: trainingGameManifest.id, version: trainingGameManifest.version, installedAt: 0 },
    ],
  }
}

async function openExample(page: Page, name: string) {
  const html = await prepareClassicCheckDocument(exampleProject(name), createCheckScope())
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const url = 'http://training-game.test/jogo.html'
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto(url)
  await expect(page.getByRole('application')).toBeVisible()
  return errors
}

/** Grupos iguais: a peça diz "N grupos com M em cada"; a resposta certa é N × M. */
async function groupsAnswer(page: Page): Promise<number> {
  const label = await page
    .getByRole('img', { name: /grupos com/ })
    .first()
    .getAttribute('aria-label')
  const match = /(\d+) grupos com (\d+) em cada/.exec(label ?? '')
  if (!match) throw new Error(`Peça sem rótulo de grupos: ${label}`)
  return Number(match[1]) * Number(match[2])
}

test('Grupos iguais começa sozinho, aceita erro sem perder a rodada e termina nas dez', async ({
  page,
}) => {
  const errors = await openExample(page, 'Grupos iguais')
  await expect(page.getByText('Rodada 1 de 10')).toBeVisible()
  const answers = page.getByLabel('Escolha a resposta')

  // Errar primeiro: a rodada continua e a criança tenta de novo.
  const right = await groupsAnswer(page)
  const wrongButton = answers.getByRole('button').filter({ hasNotText: new RegExp(`^${right}$`) })
  await wrongButton.first().click()
  await expect(page.getByRole('status')).toContainText('Quase')
  await expect(page.getByText('Rodada 1 de 10')).toBeVisible()

  for (let round = 1; round <= 10; round += 1) {
    await expect(page.getByText(`Rodada ${round} de 10`)).toBeVisible()
    const value = await groupsAnswer(page)
    await answers.getByRole('button', { name: String(value), exact: true }).click()
    await expect(page.getByRole('status')).toContainText(String(value))
  }

  await expect(page.getByRole('heading', { name: 'Você jogou as 10 rodadas' })).toBeVisible()
  await expect(page.getByText('9 de primeira e 1 depois de tentar de novo.')).toBeVisible()
  expect(errors).toEqual([])
})

test('a pausa congela a resposta e mostra os ajustes', async ({ page }) => {
  const errors = await openExample(page, 'Grupos iguais')
  await page.getByRole('button', { name: 'Pausar o jogo' }).click()
  const paused = page.getByRole('dialog', { name: 'Em pausa' })
  await expect(paused).toBeVisible()
  await expect(paused.getByRole('button', { name: /Modo calmo/ })).toBeVisible()
  await paused.getByRole('button', { name: 'Continuar o jogo' }).click()
  await expect(paused).toBeHidden()
  await expect(page.getByText('Rodada 1 de 10')).toBeVisible()
  expect(errors).toEqual([])
})

for (const name of trainingGameExamples.map((example) => example.name)) {
  test(`${name}: abre no celular sem erro e sem rolagem para o lado`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const errors = await openExample(page, name)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
    expect(errors).toEqual([])
  })
}
