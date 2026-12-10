import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G8 Importar alunos: mandar o CSV, conferir a prévia e salvar. BFF falso; a régua da planilha é
// provada no core e no serviço das escolas.
const BATCH = 'abababab-abab-4bab-8bab-ababababab01'
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/importar-browser.tsx',
    artifacts: 'g8-importar',
    async api(request, url, send) {
      const body = await bodyOf(request)
      posts.push({ path: url.pathname, body })
      if (url.pathname === '/api/escola/planilhas')
        return send({ batch: { id: BATCH }, ignoredColumns: ['Turno'] }, 201)
      if (url.pathname === `/api/escola/planilhas/${BATCH}/salvar`)
        return send({ batch: { id: BATCH } })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Importar alunos' }).waitFor()
    await page.getByRole('link', { name: 'Baixar a planilha modelo' }).waitFor()
    await capture('importar')
    await page.getByLabel('Arquivo CSV da secretaria').setInputFiles({
      name: 'alunos-2027.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'nome;turma;nascimento;turno\nTheo Almeida Costa;5º B;14/03/2016;manhã\n',
      ),
    })
    await page.waitForURL(/planilha=/)
    assert.equal(posts[0].body.fileName, 'alunos-2027.csv')
    assert.match(posts[0].body.csv, /Theo Almeida Costa/)
    await page.getByText('Colunas ignoradas: Turno.').waitFor()
    await page.getByText('31/02/2016').waitFor()
    await capture('importar-previa')
    await page.getByRole('button', { name: 'Todas · 4' }).click()
    await page.getByText('Estuda com o crachá. A família assume pelo bilhete.').waitFor()
    await page.getByRole('button', { name: 'Salvar 2 alunos' }).click()
    await page.waitForFunction(() => (window.__escolaRefreshes ?? 0) > 0)
    assert.equal(posts.at(-1).path, `/api/escola/planilhas/${BATCH}/salvar`)
  },
)
