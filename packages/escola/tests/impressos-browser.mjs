import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G10 Bilhetes e crachás: gerar o PDF baixa o arquivo e diz o que saiu. O PDF de verdade (4 por
// folha, 8 por folha, QR) é provado em `impressos-pdf.test.ts`; aqui a resposta é de mentira.
const posts = []
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n')
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/impressos-browser.tsx',
    artifacts: 'g10-impressos',
    async api(request, url, send) {
      posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === '/api/escola/impressos')
        return send(PDF, 200, {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="bilhetes-e-crachas-5-b.pdf"',
          'x-escola-impressos': JSON.stringify({
            tickets: { issued: 7, redeemed: 15, noProfile: 0, failed: false },
            badges: { issued: 22, noProfile: 0, failed: false },
          }),
        })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Bilhetes e crachás' }).waitFor()
    await page.getByText('Prévia do bilhete · folha A4, 4 por página').waitFor()
    // Revisão final: ao lado de imprimir, o bilhete vai para casa antes da primeira aula no tablet.
    await page
      .getByText('Entregue os bilhetes às famílias antes da primeira aula no tablet')
      .waitFor()
    await page
      .getByText('Use uma vez só, de preferência antes da primeira aula no tablet.')
      .waitFor()
    await capture('impressos')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Gerar PDF para imprimir' }).click()
    assert.equal((await download).suggestedFilename(), 'bilhetes-e-crachas-5-b.pdf')
    await page.getByText('7 bilhetes no PDF.', { exact: false }).waitFor()
    assert.deepEqual(posts.at(-1).body, {
      classId: '44444444-4444-4444-8444-000000000003',
      tickets: true,
      badges: true,
    })
    await capture('impressos-gerado')
    await page.goto(`${origin}/?vazio=1`)
    await page.getByText('Nenhuma turma com alunos ainda').waitFor()
    await capture('impressos-sem-turma')
  },
)
