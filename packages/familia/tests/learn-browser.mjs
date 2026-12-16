import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.8 (proposta Família): o Aprender em prateleiras, com o CSS e as fontes reais. "Minha lista" é
// privada e só guarda (o Members é a autoridade, `members` testa a gravação); aqui, a tela.
const writes = []

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/learn-browser.tsx',
    artifacts: 'aprender',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      const saved = url.pathname.match(/^\/api\/members\/courses\/([^/]+)\/saved$/)
      if (saved && (request.method === 'PUT' || request.method === 'DELETE')) {
        writes.push({ slug: decodeURIComponent(saved[1]), method: request.method })
        return send(
          request.method === 'PUT'
            ? { saved: true, savedAt: new Date().toISOString() }
            : { saved: false },
        )
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/aprender`)
    await page.getByRole('heading', { name: /Continue assistindo/ }).waitFor()
    await assertFonts()

    // As prateleiras da aba de todas: começados (sem o concluído), a lista, as trilhas e o catálogo.
    const watching = page.getByRole('region', { name: /Continue assistindo/ })
    assert.deepEqual(await watching.locator('strong').allTextContents(), [
      'O farol que pisca',
      'Primeiro mundo 3D',
    ])
    const mine = page.getByRole('region', { name: /^Minha lista/ })
    assert.deepEqual(await mine.locator('strong').allTextContents(), ['Ilha dos símbolos'])
    // Trilhas para você (trilhas por faixa, U2): um cartão por trilha, com o link para a sequência.
    const forYou = page.getByRole('region', { name: 'Trilhas para você' })
    assert.equal(
      await forYou
        .getByRole('link', { name: 'Ver a trilha Vida digital em família' })
        .getAttribute('href'),
      '/aprender/trilhas/11111111-1111-4111-8111-111111111111',
    )
    await page.getByRole('heading', { name: 'Todos os cursos' }).waitFor()
    // O curso fora do acesso leva ao pacote na mesma aba (o cadeado que mostra valor).
    const all = page.getByRole('region', { name: /^Todos os cursos/ })
    const locked = all
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { name: 'Cabana das peças' }) })
      .getByRole('link', { name: 'Ver como abrir' })
    assert.equal(await locked.getAttribute('target'), null)
    assert.equal(await locked.getAttribute('href'), '/pacote?curso=curso-5')
    await page.screenshot({ path: join(artifacts, 'aprender-1280.png'), fullPage: true })

    // Guardar um curso: PUT no caminho dele e a prateleira "Minha lista" ganha o curso na frente.
    await watching.getByRole('button', { name: 'Guardar O farol que pisca na Minha lista' }).click()
    await mine
      .getByRole('button', { name: 'Tirar O farol que pisca da Minha lista' })
      .first()
      .waitFor()
    assert.deepEqual(writes, [{ slug: 'curso-2', method: 'PUT' }])
    assert.deepEqual(await mine.locator('strong').allTextContents(), [
      'O farol que pisca',
      'Ilha dos símbolos',
    ])

    // A aba Minha lista mostra a grade, marcada como a atual.
    await page
      .getByRole('link', { name: /^Minha lista/ })
      .first()
      .click()
    await page.waitForURL((url) => url.search === '?aba=minha-lista')
    assert.equal(
      await page
        .getByRole('link', { name: /^Minha lista/ })
        .first()
        .getAttribute('aria-current'),
      'page',
    )
    await page.getByRole('heading', { name: 'Minha lista', exact: true }).waitFor()
    assert.equal(await page.getByRole('heading', { name: 'Todos os cursos' }).count(), 0)

    // A busca troca as prateleiras pelos resultados.
    await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('farol')
    await page.getByRole('heading', { name: 'Resultados para “farol”' }).waitFor()
    assert.equal(await page.getByRole('navigation', { name: 'Seções do Aprender' }).count(), 0)
    await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('')

    await page.goto(`${origin}/aprender`)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('heading', { name: /Continue assistindo/ }).waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'o Aprender não rola para o lado no celular (só as prateleiras rolam por dentro)',
    )
    await page.screenshot({ path: join(artifacts, 'aprender-390.png'), fullPage: true })
  },
)
