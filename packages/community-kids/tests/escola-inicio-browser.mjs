import assert from 'node:assert/strict'
import {
  ATIVIDADE,
  captureWidths,
  runSchoolTabletBrowser,
} from './fixtures/school-tablet-runner.mjs'

// Lote K (K2): o Início no tablet da escola, com o menu reduzido e o cartão "Da escola" no topo.
await runSchoolTabletBrowser(
  { artifacts: 'escola-k2-inicio' },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/escola`)
    await page.getByRole('heading', { name: 'Oi, Raio Azul!' }).waitFor()
    await page.getByText('Da escola · Professora Paula').waitFor()
    const menu = page.getByRole('navigation', { name: 'Menu' })
    assert.deepEqual(await menu.getByRole('link').allTextContents(), [
      'Início',
      'Atividades2 atividades para fazer',
      'Mural da escola',
    ])
    for (const fora of ['Criar', 'Oficinas', 'Arquipélago', 'Comunidade'])
      assert.equal(await page.getByRole('link', { name: fora, exact: true }).count(), 0)
    assert.equal(
      await page.getByRole('link', { name: /A Chave do Farol · aula 3/ }).getAttribute('href'),
      `/escola/atividades/${ATIVIDADE}`,
    )
    await page.getByText('A professora Paula respondeu').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'inicio')
    await page.goto(`${origin}/escola?vazio=1`)
    await page.getByText('Nenhuma atividade da escola para fazer agora.').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'inicio-vazio')
    console.log('OK: K2 Início no tablet com o menu reduzido e o "Da escola" no topo.')
  },
)
