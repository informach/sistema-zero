import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

let posts = 0,
  state = 'ready'
const sessionId = '00000000-0000-4000-8000-0000000000aa'
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/criar-browser.tsx',
    artifacts: 'ajuda-kids',
    sessionId,
    api: (req, url, send) => {
      if (url.pathname !== '/api/ajuda-acesso') return send({}, 404)
      assert.equal(req.headers['x-sz-session'], sessionId)
      if (req.method === 'POST') {
        posts++
        state = 'pending'
      }
      send({ state, binding: 'a'.repeat(64), recipient: 'Rita' })
    },
  },
  async ({ page, origin, artifacts }) => {
    page.setDefaultTimeout(4000)
    for (const faixa of [
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ]) {
      for (const width of [360, 768, 1366]) {
        state = 'ready'
        const before = posts
        await page.setViewportSize({ width, height: 830 })
        await page.goto(`${origin}/?faixa=${faixa}&tela=porta&cena=guardada`)
        await page.getByText('Voltar para Criar', { exact: true }).first().waitFor()
        const ensure = async () => {
          assert.equal(await page.locator('a[href*="oferta"],a[href*="assinar"]').count(), 0)
          assert.doesNotMatch(
            await page.locator('body').innerText(),
            /assinatura|R\$|assinar|compre/i,
          )
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        }
        await ensure()
        const ask = page.getByRole('button', { name: /Pedir ajuda|Avisar meu responsável/ })
        if (faixa === 'realizador') {
          assert.equal(await ask.count(), 0)
          await page.getByText('Consultar ajuda').waitFor()
        } else {
          await ask.first().click()
          await page.getByText(/Posso avisar Rita/).waitFor()
          await ensure()
          if (width === 360)
            await page.screenshot({ path: join(artifacts, `${faixa}.png`), fullPage: false })
          await page.getByRole('button', { name: 'Voltar', exact: true }).first().click()
          assert.equal(posts, before)
          await ask.first().click()
          await page.getByText('Sim, avisar').click()
          await page.getByText(/Pedido enviado/).waitFor()
          assert.equal(posts, before + 1)
          await ensure()
          await page.reload()
          await ask.first().click()
          await page.getByText(/já recebeu seu pedido/).waitFor()
          assert.equal(posts, before + 1)
        }
        console.log('ok', faixa, width, posts)
      }
    }
  },
)
