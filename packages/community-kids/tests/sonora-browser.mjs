import assert from 'node:assert/strict'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/sonora-browser.tsx',
    artifacts: 'sonora',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    emPartes: true,
    api: (_r, _u, send) => send({}, 404),
  },
  async ({ page, origin }) => {
    await page.addInitScript(() => {
      window.escritas = 0
      const gravar = Storage.prototype.setItem
      Storage.prototype.setItem = function (chave, valor) {
        if (chave.startsWith('sz-sonora-v1:')) {
          if (window.cheio) throw new DOMException('Sem espaço', 'QuotaExceededError')
          window.escritas++
        }
        return gravar.call(this, chave, valor)
      }
    })
    await page.setViewportSize({ width: 1440, height: 960 })
    page.setDefaultTimeout(5500)
    const botao = (name) => page.getByRole('button', { name, exact: true })
    const escritas = () => page.evaluate(() => window.escritas)
    await page.goto(origin)
    await botao('Abrir').waitFor()
    assert.equal(await escritas(), 1)
    await page.reload()
    await botao('Abrir').click()
    await botao('Versões').click()
    assert.equal(await escritas(), 0)
    await page.evaluate(() => {
      window.cheio = true
    })
    await botao('Guardar versão').click()
    await page.getByText('Não foi possível guardar esta versão.', { exact: false }).waitFor()
    assert.equal(await botao('Restaurar').count(), 0)
    await page.evaluate(() => {
      window.cheio = false
    })
    await botao('Guardar versão').click()
    await page.getByText('Versão guardada neste navegador.').waitFor()
    assert.equal(await escritas(), 1)
    await page.reload()
    await botao('Abrir').click()
    await botao('Versões').click()
    assert.equal(await botao('Restaurar').count(), 1)
    assert.equal(await escritas(), 0)
  },
)
