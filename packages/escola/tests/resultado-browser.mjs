import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P7 Resultado da atividade (A3): os números, a tabela por aluno, a aula que não conclui no tablet,
// mudar o prazo, a planilha para baixar, o filtro "Para você olhar" e o rascunho.
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/resultado-browser.tsx',
    artifacts: 'p7-resultado',
    async api(request, url, send) {
      posts.push({ method: request.method, path: url.pathname, body: await bodyOf(request) })
      if (url.pathname.startsWith('/api/escola/atividades/')) return send({ activity: {} })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'A luz do farol', level: 1 }).waitFor()
    await page.getByText('fizeram antes, em casa').waitFor()
    await page
      .getByText('No tablet da escola esta aula não é concluída', { exact: false })
      .waitFor()
    await page.getByText('não é nota', { exact: false }).waitFor()
    await capture('resultado')
    await page.getByRole('button', { name: 'Mudar o prazo' }).click()
    await page.getByLabel('Novo prazo').fill('2027-03-19')
    await page.getByRole('button', { name: 'Salvar o prazo' }).click()
    await page.waitForFunction(() => (window.__escolaRefreshes ?? 0) > 0)
    assert.deepEqual(posts.at(-1), {
      method: 'PATCH',
      path: '/api/escola/atividades/aaaaaaaa-aaaa-4aaa-8aaa-000000000012',
      body: { dueOn: '2027-03-19' },
    })
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Baixar a planilha' }).click(),
    ])
    assert.equal(download.suggestedFilename(), 'resultado-da-atividade.csv')
    const csv = readFileSync(await download.path(), 'utf8')
    // A planilha usa a célula segura do core (`schoolCsvCell`): aspas só quando o valor precisa.
    assert.match(csv, /(^|\n)Theo Almeida Costa;Para você olhar;1 de 3;;1\r?(\n|$)/)
    await page.goto(`${origin}/?filtro=olhar`)
    await page.getByRole('link', { name: 'Para você olhar · 1' }).waitFor()
    assert.equal(await page.getByText('Ana Clara Ferreira').count(), 0)
    await capture('resultado-olhar')
    await page.goto(`${origin}/?rascunho=1`)
    await page.getByText('Rascunho guardado').waitFor()
    await capture('resultado-rascunho')
  },
)
