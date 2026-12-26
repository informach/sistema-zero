import assert from 'node:assert/strict'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

const pasta = fileURLToPath(new URL('../public/mat-construtor/', import.meta.url))
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/matematica-rotacao-browser.mjs',
    artifacts: 'matematica-rotacao',
    api: (_pedido, _url, send) => send({}, 404),
  },
  async ({ page, origin }) => {
    await page.route('**/mat-construtor/**', (route) => {
      const arquivo = resolve(
        pasta,
        new URL(route.request().url()).pathname.split('/mat-construtor/')[1],
      )
      if (!arquivo.startsWith(pasta) || arquivo.endsWith(sep)) return route.fulfill({ status: 404 })
      return route.fulfill({ path: arquivo })
    })
    await page.goto(origin)
    const jogo = page.frameLocator('iframe')
    for (const nivel of await page.evaluate(() => window.niveis)) {
      await page.setViewportSize({ width: 390, height: 684 })
      await page.evaluate((n) => window.abrir(n), nivel)
      await jogo.locator('.kz-abertura__acao button').first().click()
      const pe = jogo.locator('.kz-pe-do-jogo')
      await pe.waitFor()
      for (const [width, height] of [
        [390, 684],
        [844, 234],
        [320, 480],
        [768, 864],
        [1200, 900],
        [390, 684],
      ]) {
        await page.setViewportSize({ width, height })
        const resultado = await pe.evaluate(async (el) => {
          await document.fonts.ready
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          )
          const aviso = document.querySelector('#maisEmbaixo button')?.getBoundingClientRect()
          const tela = document.documentElement
          return {
            flutuante: Boolean(aviso?.height),
            excesso: tela.scrollWidth - tela.clientWidth,
            sobreposicao: aviso?.height ? aviso.bottom - el.getBoundingClientRect().top : 0,
          }
        })
        const onde = `${nivel} ${width}x${height}`
        if (width < 640) assert.equal(resultado.flutuante, false, onde)
        assert.ok(resultado.excesso <= 1, `${onde} passou da largura`)
        assert.ok(resultado.sobreposicao <= 1, `${onde} o aviso Mais embaixo cobriu o pé do jogo`)
      }
      console.log(nivel, 'conferido')
    }
  },
)
