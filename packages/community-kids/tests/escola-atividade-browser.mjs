import assert from 'node:assert/strict'
import {
  ATIVIDADE,
  AULA,
  BIBLIOTECA,
  captureWidths,
  runSchoolTabletBrowser,
  SESSAO,
} from './fixtures/school-tablet-runner.mjs'

// Lote K (K3): a atividade da escola (a instrução, as partes, "Chamar a professora"), a aula no
// tablet com a conclusão que fica com a professora, e a atividade da biblioteca com o "Começar".
await runSchoolTabletBrowser(
  {
    artifacts: 'escola-k3-atividade',
    overrides: (path) =>
      path.endsWith('/concluir')
        ? { status: 409, body: { error: { code: 'SCHOOL_LESSON_GATED' } } }
        : null,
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
    await page.goto(`${origin}/escola/aula/${AULA}`)
    await page.getByText('Esta parte você faz com a professora.').waitFor()
    await page.getByRole('button', { name: 'Concluir a aula' }).click()
    await page
      .getByText('Essa aula você termina com a professora. Chame a professora quando chegar lá.')
      .waitFor()
    await captureWidths(page, artifacts, assertFonts, 'aula-com-a-professora')
    await page.goto(`${origin}/escola/atividades/${BIBLIOTECA}`)
    await page.getByRole('button', { name: 'Começar a atividade' }).click()
    await page.getByText(/Você começou a atividade/).waitFor()
    await captureWidths(page, artifacts, assertFonts, 'biblioteca')
    console.log(
      'OK: K3 atividade, chamado da professora, aula no tablet e biblioteca, sem rolagem lateral.',
    )
  },
)
