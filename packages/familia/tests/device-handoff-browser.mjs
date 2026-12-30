import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.7 (proposta Família): "Abrir o Kids do Theo" com DUAS abas do Família abertas. A aba que entrega
// vai ao Kids com uma URL sem segredo (só o perfil e a aula interna); a outra aba sai na hora para
// `/bloqueado`. Transporte controlado: a revogação da sessão é do servidor
// (`tests/device-handoff.test.ts`), aqui só o navegador.
const sessionId = '66666666-aaaa-4666-8666-666666666666'
const child = '44444444-aaaa-4444-8444-444444444444'
const posts = []
let origin = ''

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/device-handoff-browser.tsx',
    artifacts: 'entrega-do-aparelho',
    sessionId,
    async api(request, url, send) {
      if (request.method === 'POST' && url.pathname === '/api/familia/entregar-aparelho') {
        let raw = ''
        for await (const chunk of request) raw += chunk
        posts.push({ body: JSON.parse(raw), session: request.headers['x-sz-session'] })
        return send({
          ok: true,
          kidsUrl: `${origin}/login/aluno?perfil=${child}&next=%2Fcursos%2Ffarol`,
        })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin: base, artifacts, assertFonts }) => {
    origin = base
    const other = await page.context().newPage()
    await other.goto(`${base}/minha-familia`)
    await other.getByRole('heading', { name: 'Minha família' }).waitFor()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${base}/minha-familia`)
    await assertFonts()
    await page.getByRole('button', { name: 'Abrir o Kids de Theo' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByText('Entregar este aparelho para Theo?').waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'o diálogo não pode empurrar a página para o lado no celular',
    )
    await page.waitForTimeout(400)
    await page.screenshot({ path: join(artifacts, 'confirmar-390.png'), fullPage: true })
    assert.equal(posts.length, 0, 'nada vai ao servidor antes da confirmação')

    await dialog.getByRole('checkbox').check()
    await Promise.all([
      page.waitForURL((url) => url.pathname === '/login/aluno'),
      dialog.getByRole('button', { name: 'Entregar e abrir o Kids de Theo' }).click(),
    ])
    assert.deepEqual(posts, [
      { body: { profileId: child, next: '/cursos/farol' }, session: sessionId },
    ])
    const kids = new URL(page.url())
    assert.deepEqual([...kids.searchParams.keys()].sort(), ['next', 'perfil'])
    assert.equal(kids.searchParams.get('perfil'), child)

    await other.waitForURL((url) => url.pathname === '/bloqueado')
    await other.close()
  },
)
console.log('Entrega do aparelho: a aba que entrega abre o Kids sem segredo e a outra fecha.')
