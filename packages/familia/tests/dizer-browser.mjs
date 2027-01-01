import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const id = '66666666-aaaa-4666-8666-666666666666'
const children = ['Theo', 'Lara', 'Lucas'].map((first, i) => ({
  id: first,
  answers: { nome: { first, pronoun: i === 1 ? 'ela' : 'ele' }, idade: [8, 13, 6][i] },
  games: [],
  source: {},
}))
let state = { children, active: 'Theo' }
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/dizer.tsx',
    cache: 'familia-mesa',
    artifacts: 'dizer',
    sessionId: id,
    async api(req, url, send) {
      if (url.pathname.endsWith('/tools')) {
        if (req.method === 'PUT') {
          let raw = ''
          for await (const chunk of req) raw += chunk
          const cmd = JSON.parse(raw)
          assert.equal(cmd.action, 'select')
          state.active = cmd.child
        }
        return send(state)
      }
      return send({ count: 0, items: [] })
    },
  },
  async ({ page, origin, artifacts, requests }) => {
    // Simula a disponibilidade de voz instalada nos aparelhos da família.
    await page.addInitScript(() => {
      if (window.speechSynthesis)
        window.speechSynthesis.getVoices = () => [{ lang: 'pt-BR', localService: true }]
    })
    page.setDefaultTimeout(8000)
    const open = () => page.goto(origin + '/cursos/curso-teste/ferramentas/o-que-eu-digo-agora')
    const click = (name) => page.getByRole('button', { name }).first().click()
    for (const [width, height] of [
      [360, 640],
      [768, 1024],
      [1440, 940],
    ]) {
      await page.setViewportSize({ width, height })
      const photo = async (key, fullPage = true) => {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all([...document.images].map((img) => img.decode().catch(() => {})))
          window.scrollTo(0, 0)
        })
        // Foto inteira com a barra fixa no rodapé, sem encobrir o meio do texto.
        if (fullPage && width < 1024) {
          const extent = await page.evaluate(() =>
            Math.ceil(document.querySelector('.gj-main').getBoundingClientRect().bottom),
          )
          await page.setViewportSize({ width, height: Math.max(height, extent + 105) })
        }
        await page.screenshot({
          path: join(artifacts, width + '-' + key + '.png'),
          fullPage: fullPage && width >= 1024,
        })
        await page.setViewportSize({ width, height })
      }
      state = { children, active: 'Theo' }
      await open()
      await page.locator('.dz-uses').waitFor()
      await photo('inicio', false)
      if (width === 360)
        console.log(
          'Base dos usos',
          await page
            .locator('.dz-uses button')
            .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().bottom)),
        )
      await click('Jogando')
      await photo('lista')
      await click('Perdeu e ficou bravo')
      await photo('minuto')
      const quote = page.locator('blockquote')
      const before = await quote.innerText()
      await click('Dá pra sentar')
      assert.notEqual(await quote.innerText(), before)
      await photo('raiva')
      await click('Só um minutinho')
      await page.goBack()
      await page.locator('.dz-options').waitFor()
      await page.goBack()
      await page.locator('.dz-uses').waitFor()
      await click('Conversando')
      await click('Quer mandar uma foto')
      await page.locator('.child-pill').click()
      await click(/Lara/)
      await page.locator('.child-pill').filter({ hasText: 'Lara' }).waitFor()
      await photo('cuidado')
      assert.equal(
        requests.some((path) => /quer-mandar-foto|perdeu-bravo/.test(path)),
        false,
      )
      assert.equal(
        new URL(page.url()).pathname,
        '/cursos/curso-teste/ferramentas/o-que-eu-digo-agora',
      )
      assert.equal(await page.evaluate(() => history.state.dizer), 2)
      await click(/Abrir “Aconteceu/)
      await page.locator('.dz-shield').waitFor()
      await photo('seguranca')
      await page.goBack()
      await page.locator('.dz-warning').waitFor()
      state = { children: [] }
      await open()
      await page.locator('.dz-form').waitFor()
      await photo('cadastro')
    }
  },
)
