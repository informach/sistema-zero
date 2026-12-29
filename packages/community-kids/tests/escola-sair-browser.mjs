import assert from 'node:assert/strict'
import { captureWidths, runSchoolTabletBrowser, SESSAO } from './fixtures/school-tablet-runner.mjs'

// Lote K (K6): sair do tablet com o salvamento conferido. O recado não mandado aparece antes; com
// tudo salvo, a sessão do crachá é encerrada e o tablet volta para o crachá.
// Revisão do K: o "Voltar e terminar" confere a sessão (renova) antes de voltar sem carregar.
await runSchoolTabletBrowser(
  { artifacts: 'escola-k6-sair' },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/sair?falta=recado`)
    await page.getByRole('heading', { name: 'Ainda não está tudo salvo' }).waitFor()
    await page.getByText('Recado sobre A luz do farol').waitFor()
    await page.getByText('Não enviado').waitFor()
    assert.equal(posts.filter((p) => p.path === '/api/escola/sair').length, 0)
    await captureWidths(page, artifacts, assertFonts, 'sair-falta')
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/escola/sessao/renovar') &&
          response.request().method() === 'POST',
      ),
      page.getByRole('link', { name: 'Voltar e terminar' }).click(),
    ])
    const volta = posts.find((p) => p.path === '/api/escola/sessao/renovar')
    assert.equal(volta.session, SESSAO)
    assert.equal(page.url(), `${origin}/escola/sair?falta=recado`)
    await page.goto(`${origin}/escola/sair`)
    await page.getByRole('heading', { name: 'Tudo salvo, Raio Azul!' }).waitFor()
    await page.getByText('A luz do farol').waitFor()
    const saida = posts.find((p) => p.path === '/api/escola/sair')
    assert.equal(saida.session, SESSAO)
    await captureWidths(page, artifacts, assertFonts, 'sair-tudo-salvo')
    await page.getByRole('button', { name: 'Pronto, pode passar o tablet' }).click()
    await page.waitForURL(`${origin}/escola/entrar`)
    await page.getByRole('heading', { name: 'Oi! Mostre o seu crachá' }).waitFor()
    console.log('OK: K6 sair com o salvamento conferido e o tablet de volta ao crachá.')
  },
)
