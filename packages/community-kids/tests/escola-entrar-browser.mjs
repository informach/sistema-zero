import assert from 'node:assert/strict'
import { captureWidths, runSchoolTabletBrowser } from './fixtures/school-tablet-runner.mjs'

// Lote K (K1): entrar com o crachá no tablet da escola. Preparar o tablet com o código de 10
// minutos, o código do crachá, o "É você?" e o entrar. Transporte controlado (não é aceite do Auth).
await runSchoolTabletBrowser(
  { artifacts: 'escola-k1-entrar' },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/entrar?tablet=novo`)
    await page.getByRole('heading', { name: 'Este tablet ainda não está pronto' }).waitFor()
    await captureWidths(page, artifacts, assertFonts, 'preparar')
    await page.getByLabel('Código do tablet').fill('ES4-8273')
    await page.getByRole('button', { name: 'Preparar o tablet' }).click()
    await page.getByRole('heading', { name: 'Oi! Mostre o seu crachá' }).waitFor()
    await page.getByLabel('Ou digite o código').fill('QM7 4P2')
    await page.getByRole('button', { name: 'Conferir o código' }).click()
    await page.getByText('É você?').waitFor()
    await page.getByText('5º ano B · Escola Ipê Amarelo').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'e-voce')
    await page.getByRole('button', { name: 'Sou eu, entrar' }).click()
    await page.waitForURL(`${origin}/escola`)
    await page.getByRole('heading', { name: 'Oi, Raio Azul!' }).waitFor()
    assert.deepEqual(
      posts.filter((p) => p.method === 'POST').map((p) => [p.path, p.body]),
      [
        ['/api/escola/tablet', { code: 'ES4-8273' }],
        ['/api/escola/cracha', { code: 'QM7 4P2' }],
        ['/api/escola/entrar', { code: 'QM7 4P2' }],
      ],
    )
    // A volta depois de 10 minutos parado avisa quem chega.
    await page.goto(`${origin}/escola/entrar?saiu=parado`)
    await page.getByText('O tablet saiu sozinho depois de 10 minutos parado.').waitFor()
    console.log(
      'OK: K1 preparar o tablet, crachá pelo código, "É você?" e entrar, sem rolagem lateral.',
    )
  },
)
