import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Fotos da apresentação do Arquiteto (13–14 anos, proposta visual de 11/12/2026) para conferir ao
 * lado das pranchas do canvas: computador (1440), tablet deitado (1180) e em pé (820). Componentes,
 * CSS e fontes reais; o transporte é o fixture de sempre. Confere também que a faixa chega à raiz
 * do documento e que nada passa da largura.
 * Uso: `node packages/community-kids/tests/arquiteto-visual-browser.mjs [tela...]`.
 */
const only = process.argv.slice(2)
const telas = [
  ['inicio-retomar', '/?band=arquiteto&state=resume'],
  ['inicio-primeira-vez', '/?band=arquiteto&state=start'],
  ['aprender', '/trilhas?band=arquiteto'],
  ['trilha-lista', '/trilha?band=arquiteto&state=lista'],
  ['trilha-mapa', '/trilha?band=arquiteto&state=mapa'],
  ['curso', '/curso?band=arquiteto'],
  ['aula-trancada', '/aula-trancada?band=arquiteto'],
  ['criacoes', '/criar?band=arquiteto'],
].filter(([nome]) => !only.length || only.some((o) => nome.includes(o)))
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/kids-platform-browser.tsx',
    artifacts: 'arquiteto-visual',
    sessionId: '33333333-3333-4333-8333-333333333333',
    async api(_req, url, send) {
      if (url.pathname === '/api/members/teacher-threads/unread-count') return send({ count: 0 })
      return send({ error: { code: 'UNSUPPORTED_VISUAL_FIXTURE_ROUTE' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    for (const width of [1440, 1180, 820]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const [nome, rota] of telas) {
        await page.goto(`${origin}${rota}`)
        await page.locator('main[data-ready]').waitFor()
        await assertFonts()
        await page.waitForTimeout(300)
        assert.equal(
          await page.evaluate(() => document.documentElement.dataset.band),
          'arquiteto',
          `${nome}/${width}: a faixa não chegou ao documento`,
        )
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
        assert.equal(overflow, false, `${nome}/${width}: horizontal overflow`)
        await page.screenshot({ path: join(artifacts, `${nome}-${width}.png`), fullPage: true })
      }
    }
  },
)
