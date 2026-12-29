import assert from 'node:assert/strict'
import {
  ATIVIDADE,
  captureWidths,
  runSchoolTabletBrowser,
} from './fixtures/school-tablet-runner.mjs'

// Lote K (K4): os recados com a professora, uma conversa por atividade da escola.
await runSchoolTabletBrowser(
  { artifacts: 'escola-k4-recados' },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/recados?atividade=${ATIVIDADE}`)
    await page.getByText(/Boa pergunta!/).waitFor()
    await page.getByText('Quem cuida de você em casa também pode ler estes recados.').waitFor()
    await captureWidths(page, artifacts, assertFonts, 'recados')
    await page
      .getByLabel('Escreva para a professora')
      .fill('Testei sem a chave e o farol ficou apagado!')
    await page.getByRole('button', { name: 'Enviar' }).click()
    await page.getByText('Testei sem a chave e o farol ficou apagado!').last().waitFor()
    const enviado = posts.find((p) => p.method === 'POST' && p.path.endsWith('/recados'))
    assert.deepEqual(enviado.body, { body: 'Testei sem a chave e o farol ficou apagado!' })
    await captureWidths(page, artifacts, assertFonts, 'recados-enviado')
    console.log('OK: K4 recados com a professora, ler e mandar, sem rolagem lateral.')
  },
)
