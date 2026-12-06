import assert from 'node:assert/strict'
import {
  ATIVIDADE,
  BIBLIOTECA,
  captureWidths,
  runSchoolTabletBrowser,
  SESSAO,
} from './fixtures/school-tablet-runner.mjs'

// Lote K (K3): a atividade da escola (a instrução, as partes, "Chamar a professora"), o aviso da
// aula que não conclui no tablet e a atividade da biblioteca com o "Começar". C2: a aula em si
// (o player comum) tem a prova própria, `escola-aula-browser.mjs`. Revisão do C2: a aula trancada
// pela sequência tem o texto próprio.
await runSchoolTabletBrowser(
  {
    artifacts: 'escola-k3-atividade',
    overrides: () => null,
  },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/atividades/${ATIVIDADE}`)
    await page.getByText('O que a professora pediu').waitFor()
    await page.getByText('Testar com e sem a chave').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'atividade')
    await page.getByRole('button', { name: 'Chamar a professora' }).click()
    await page.getByText(/a professora foi chamada/).waitFor()
    const ajuda = posts.find((p) => p.path.endsWith('/ajuda'))
    assert.equal(ajuda.session, SESSAO)
    await captureWidths(page, artifacts, assertFonts, 'atividade-chamou')
    await page.goto(`${origin}/escola/atividades/${ATIVIDADE}?trava=sim`)
    await page
      .getByText('Essa aula você termina com a professora: algumas partes só abrem com ela.')
      .waitFor()
    // Revisão do C2: a aula trancada pela sequência diz que abre depois das anteriores.
    await page.goto(`${origin}/escola/atividades/${ATIVIDADE}?trava=sequencia`)
    await page.getByText('Esta aula abre depois das anteriores. Fale com a professora.').waitFor()
    assert.equal(await page.getByText('A aula não carregou agora.').count(), 0)
    await captureWidths(page, artifacts, assertFonts, 'atividade-trancada')
    await page.goto(`${origin}/escola/atividades/${BIBLIOTECA}`)
    await page.getByRole('button', { name: 'Começar a atividade' }).click()
    await page.getByText(/Você começou a atividade/).waitFor()
    await captureWidths(page, artifacts, assertFonts, 'biblioteca')
    console.log(
      'OK: K3 atividade, chamado da professora, aviso da aula e biblioteca, sem rolagem lateral.',
    )
  },
)
