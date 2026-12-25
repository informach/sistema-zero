import assert from 'node:assert/strict'
import { captureWidths, runSchoolTabletBrowser } from './fixtures/school-tablet-runner.mjs'

// Lote K (K7): Atividades. No tablet, o "Da escola"; em casa, o "Para fazer" do Marco B.
await runSchoolTabletBrowser(
  { artifacts: 'escola-k7-atividades' },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/escola/atividades`)
    await page.getByRole('heading', { name: 'Da escola' }).waitFor()
    await page.getByRole('heading', { name: 'Biblioteca Escolar · Pizzaria das frações' }).waitFor()
    await captureWidths(page, artifacts, assertFonts, 'tablet-para-fazer')
    // Marco B (B3): em casa, a página "Para fazer" (Da escola, Da família e Continuar), sem as abas
    // nem as bibliotecas (a atividade abre pela trilha).
    await page.goto(`${origin}/atividades`)
    await page.getByRole('heading', { name: 'Para fazer', level: 1 }).waitFor()
    assert.equal(await page.getByRole('navigation', { name: 'Atividades' }).count(), 0)
    assert.equal(await page.getByText('Minhas bibliotecas').count(), 0)
    await captureWidths(page, artifacts, assertFonts, 'casa-para-fazer')
    console.log('OK: K7 Atividades no tablet e o Para fazer em casa, sem rolagem lateral.')
  },
)
