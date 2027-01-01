import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

import { medirLargura } from './fixtures/larguras.mjs'

const browser = process.env.TRAINING_BROWSER ?? 'chromium'
async function checkScenes(page) {
  const scenes = page.locator('.dz-scene:visible')
  if (!(await scenes.count())) return
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.dz-scene')].every(
      (img) => img.complete && img.naturalWidth > 0,
    ),
  )
  await scenes.evaluateAll(async (images) => {
    for (const image of images) {
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 122
      canvas.height = 88
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0)
      const rgba = ctx.getImageData(0, 0, 122, 88).data
      if (rgba.filter((v, i) => i % 4 === 3 && v > 80).length < 300) throw Error('Desenho vazio')
    }
  })
}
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
    browser,
    artifacts: 'dizer-' + browser,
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
        return send({
          ...state,
          activityLessons: [
            { id: 'e', readyId: 'uma-rodada-do-seu-lado' },
            { id: 'f', readyId: 'quem-ta-do-outro-lado' },
          ],
        })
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
    // Reproduz o caminho antigo sob rede lenta. A espera por document.images
    // termina antes do símbolo externo, que ainda não tem geometria.
    await open()
    await page.locator('.dz-uses').waitFor()
    let release
    const pending = new Promise((ok) => {
      release = ok
    })
    await page.route('**/prova-antiga.svg', async (route) => {
      await pending
      await route.fulfill({
        path: new URL('../public/dizer/grupo-Jogar.svg', import.meta.url).pathname,
        contentType: 'image/svg+xml',
      })
    })
    const empty = await page.evaluate(async () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.id = 'antiga'
      svg.innerHTML = '<use href="/prova-antiga.svg#ele0"/>'
      document.body.append(svg)
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
      return svg.getBBox().width === 0
    })
    release()
    assert(empty)
    await page.waitForFunction(() => document.querySelector('#antiga').getBBox().width > 0)
    console.log(browser, 'símbolo vazio antes da resposta e visível depois')
    await page.unroute('**/prova-antiga.svg')
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [640, 360],
      [1024, 768],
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
        if (key === 'lista') assert.equal(await page.locator('.dz-options img:visible').count(), 5)
        await checkScenes(page)
        const defects = await page.evaluate(medirLargura)
        if (defects.length) console.log(browser, width, key, defects)
        assert.deepEqual(defects, [])
        await page.evaluate(() => window.scrollTo(0, 0))
        if (width === 360 && ['raiva', 'minuto', 'cuidado'].includes(key)) {
          assert(
            await page
              .locator('blockquote')
              .evaluate((el) => el.getBoundingClientRect().bottom <= 570),
          )
          if (key === 'raiva')
            assert(
              await page
                .locator('.dz-card h3')
                .evaluate(
                  (el) => el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) * 2 + 1,
                ),
            )
        }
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
      await photo('inicio', width === 320)
      if (width === 360)
        console.log(
          'Base dos usos',
          await page
            .locator('.dz-uses button')
            .evaluateAll((buttons) => buttons.map((b) => b.getBoundingClientRect().bottom)),
        )
      await click('Jogando')
      await page.locator('.dz-options button').first().waitFor()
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
      if (await page.locator('.dz-another').isVisible()) await click('Ver outra situação')
      await click(/Ficou chateada/)
      await checkScenes(page)
      await page.goBack()
      await page.goBack()
      await page.locator('.dz-uses').waitFor()
      state = { children: [] }
      await open()
      await page.locator('.dz-form').waitFor()
      await photo('cadastro')
      if (width === 360) {
        for (const active of ['Theo', 'Lara']) {
          state = { children: children.slice(0, 2), active }
          await open()
          await page.locator('.dz-uses').waitFor()
          await page.waitForFunction(
            () =>
              performance
                .getEntriesByType('resource')
                .filter((e) => e.name.includes('/dizer/grupo-')).length === 5,
          )
          await page.context().setOffline(true)
          for (const label of ['Assistindo', 'Jogando', 'Conversando', 'Pesquisando', 'Criando']) {
            await click(label)
            const options = page.locator('.dz-options button')
            await options.first().waitFor()
            assert.equal(
              await page.locator('.dz-options img:visible').count(),
              label === 'Criando' ? 6 : 5,
            )
            await checkScenes(page)
            for (let i = 0; i < (await options.count()); i++) {
              await options.nth(i).click()
              await page.locator('blockquote').waitFor()
              await checkScenes(page)
              for (const button of ['Dá pra sentar', 'Só um minutinho']) {
                await click(button)
                await page.evaluate(() => window.scrollTo(0, 0))
                assert(
                  await page
                    .locator('blockquote')
                    .evaluate((el) => el.getBoundingClientRect().bottom <= 570),
                  label + ' ' + i + ' ' + button,
                )
              }
              await click('Ver outra situação')
              await options.first().waitFor()
            }
            await page.goBack()
            await page.locator('.dz-uses').waitFor()
          }
          await page.context().setOffline(false)
        }
      }
    }
  },
)
