import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { CENA_VIVA_FAISCA_HINT } from '../src/official-extensions/cena-viva/stageHint'

// O quadro do jogo pode ser bem menor que a tela do Estúdio. Exercita o motor entregue à
// prévia com a largura do próprio quadro, inclusive ao redimensionar uma partida aberta.
test('Faísca mantém as três estrelas à vista e limpa a festa ao voltar ao começo', async ({
  page,
}) => {
  const runtime = execFileSync(
    'bun',
    [
      '--no-env-file',
      '-e',
      'import { cenaVivaRuntime } from "./src/official-extensions/cena-viva/runtime"; process.stdout.write(cenaVivaRuntime)',
    ],
    { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8' },
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addScriptTag({ content: `${CENA_VIVA_FAISCA_HINT}\n${runtime}` })
  await page.addScriptTag({
    content: `SZCenaViva.cena({
    palco:"2d", inicio:"pronta:lagoa",
    elenco:[{quem:"pronta:sapo",coluna:1,linha:2}],
    roteiros:[{quando:"comecar",quem:"pronta:sapo",com:[],fazer:function(eu){eu.estrela();eu.fim()}}]
  });`,
  })
  const party = page.locator('[data-sz-cena-festa]')
  await expect(party).toBeVisible()
  await expect(page.locator('[data-sz-cena-voo]')).toHaveCount(0)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.getByRole('button', { name: 'Voltar ao começo' }).click()
  await expect(party).toHaveCount(0)
  const score = page.getByRole('img', { name: 'Placar: 0 de 3 estrelas' })
  await expect(score.locator('svg')).toHaveCount(3)
  for (const width of [320, 360, 440, 820]) {
    await page.setViewportSize({ width, height: 500 })
    await expect(score.locator('svg').last()).toBeInViewport({ ratio: 1 })
    const buttons = await page
      .getByRole('button')
      .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().width))
    expect(buttons).toHaveLength(3)
    expect(Math.min(...buttons)).toBeGreaterThanOrEqual(44)
  }
})
