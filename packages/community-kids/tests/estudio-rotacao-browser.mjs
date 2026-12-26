import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/estudio-rotacao-browser.tsx',
    artifacts: 'estudio-rotacao',
    api: (_req, _url, send) => send({}, 404),
  },
  async ({ page, origin }) => {
    // O servidor da prova serve o CSS, mas não os efeitos sonoros do Blockly.
    for (const som of ['click', 'delete', 'disconnect']) {
      const path = fileURLToPath(
        new URL(`../../studio/node_modules/blockly/media/${som}.mp3`, import.meta.url),
      )
      await page.route(`**/${som}.mp3`, (route) => route.fulfill({ path }))
    }
    await page.setViewportSize({ width: 820, height: 900 })
    await page.goto(origin)
    const aviso = page.getByText('Deite o tablet', { exact: true })
    await aviso.waitFor()
    for (const [width, height] of [
      [1180, 820],
      [390, 844],
      [320, 640],
      [834, 1194],
    ]) {
      await page.setViewportSize({ width, height })
      await aviso.waitFor({ state: width === 834 ? 'visible' : 'hidden' })
      if (width === 834) continue
      if (width < 600) await page.getByText('Jogo', { exact: true }).first().click()
      for (const nome of ['Personagens', 'Cenários']) {
        const titulo = page.getByRole('button', { name: 'Ouvir: ' + nome, exact: true })
        await titulo.scrollIntoViewIfNeeded()
        const caixa = await titulo.boundingBox()
        assert.ok(
          caixa &&
            caixa.height >= 44 &&
            caixa.width >= 44 &&
            caixa.x >= 0 &&
            caixa.x + caixa.width <= width + 1,
          `${nome} em ${width}px`,
        )
      }
      if (width < 600) await page.getByText('Blocos', { exact: true }).first().click()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    }
  },
)
