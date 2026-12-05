import assert from 'node:assert/strict'
import { captureWidths, runSchoolTabletBrowser } from './fixtures/school-tablet-runner.mjs'

// Lote K (K7): Atividades. No tablet, o "Da escola"; em casa, Para fazer, Minhas bibliotecas e
// Continuar (o "Da escola" e o "De casa" em casa dependem da frente Família e não aparecem).
await runSchoolTabletBrowser(
  { artifacts: 'escola-k7-atividades' },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/escola/atividades`)
    await page.getByRole('heading', { name: 'Da escola' }).waitFor()
    await page.getByText('Biblioteca Escolar · Pizzaria das frações').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'tablet-para-fazer')
    await page.goto(`${origin}/atividades`)
    const abas = page.getByRole('navigation', { name: 'Atividades' })
    assert.deepEqual(await abas.getByRole('link').allTextContents(), [
      'Para fazer',
      'Minhas bibliotecas',
      'Continuar',
    ])
    assert.equal(await page.getByRole('heading', { name: 'Da escola' }).count(), 0)
    assert.equal(await page.getByText('De casa').count(), 0)
    await page.getByText('Cada coisa no seu lugar').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'casa-para-fazer')
    await page.goto(`${origin}/atividades?parte=bibliotecas`)
    await page.getByText('Mercadinho', { exact: true }).waitFor()
    await captureWidths(page, artifacts, assertFonts, 'casa-bibliotecas')
    await page.goto(`${origin}/atividades?parte=continuar`)
    await page.getByText('Mercadinho do troco').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'casa-continuar')
    console.log('OK: K7 Atividades no tablet e em casa, nas três partes, sem rolagem lateral.')
  },
)
