import assert from 'node:assert/strict'
import {
  AULA,
  captureWidths,
  runSchoolTabletBrowser,
  SESSAO,
} from './fixtures/school-tablet-runner.mjs'

// C2 (Sistema Zero Escola): a aula da Jornada no tablet com o player comum. O player chama os
// caminhos de sempre e o documento do tablet manda tudo ao BFF do crachá (`/api/escola/membros/*`),
// com a prova da sessão. A regra real da aula decide: com o quiz por fazer, "Concluir aula" fica
// travado e o rodapé diz o que falta. "Chamar a professora" manda o recado da atividade.
await runSchoolTabletBrowser(
  { artifacts: 'escola-c2-aula', overrides: () => null },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/aula/${AULA}`)
    await page.getByText('O farol acende quando a chave está com você.').waitFor()
    await page.getByText('Quando o farol acende?').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Concluir aula' }).isDisabled(), true)
    await page.getByText('Passe no quiz da aula para concluir').first().waitFor()
    await captureWidths(page, artifacts, assertFonts, 'aula')
    await page.getByRole('button', { name: 'Chamar a professora' }).click()
    await page.getByText(/A professora foi chamada/).waitFor()
    const resume = posts.find(
      (p) => p.path === `/api/escola/membros/courses/a-chave-do-farol/lessons/${AULA}`,
    )
    assert.ok(resume, 'o player leu a aula pelo BFF do crachá')
    assert.equal(resume.session, SESSAO)
    const ajuda = posts.find((p) => p.path.endsWith('/ajuda'))
    assert.equal(ajuda.session, SESSAO)
    assert.equal(
      posts.some((p) => p.path.startsWith('/api/members/')),
      false,
      'nada vai para o BFF do Kids de casa',
    )
    await captureWidths(page, artifacts, assertFonts, 'aula-chamou')
    console.log('OK: C2 aula no player comum pelo BFF do crachá, sem rolagem lateral.')
  },
)
