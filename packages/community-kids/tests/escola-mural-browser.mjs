import assert from 'node:assert/strict'
import { captureWidths, runSchoolTabletBrowser } from './fixtures/school-tablet-runner.mjs'

// Lote K (K5): o Mural da escola, contido pela coordenação desde 03/12: o estado em texto, sem jogos
// inventados e sem "Publicar meu jogo".
await runSchoolTabletBrowser(
  { artifacts: 'escola-k5-mural' },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/escola/mural`)
    await page.getByRole('heading', { name: 'O mural da escola ainda não abriu' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Publicar meu jogo' }).count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Jogar' }).count(), 0)
    await captureWidths(page, artifacts, assertFonts, 'mural')
    console.log('OK: K5 mural da escola em texto, sem rolagem lateral.')
  },
)
