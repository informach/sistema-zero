import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const browser = process.env.ENGINE || 'chromium'
const id = '66666666-aaaa-4666-8666-666666666666'
let daughter = false,
  guest = false
await runFamiliaComponentBrowser(
  {
    browser,
    entry: 'tests/fixtures/dez-atividades.tsx',
    cache: 'familia-mesa',
    artifacts: 'atividades-' + browser,
    sessionId: id,
    async api(req, _url, send) {
      if (!_url.pathname.endsWith('/tools')) return send({})
      if (guest) return send({ children: [], active: null })
      let participar
      if (req.method === 'PUT') {
        let body = ''
        for await (const chunk of req) body += chunk
        participar = JSON.parse(body).data.participar
        assert.equal(participar, 'corrido')
      }
      return send({
        active: id,
        children: [
          {
            id,
            answers: {
              nome: { first: daughter ? 'Lara' : 'Theo', pronoun: daughter ? 'ela' : 'ele' },
              idade: 8,
              participar,
            },
            source: {},
            games: [],
          },
        ],
      })
    },
  },
  async ({ page, origin, artifacts }) => {
    const issues = []
    for (const width of [360, 768, 1440, 320, 390, 1024]) {
      await page.setViewportSize({ width, height: width < 600 ? 640 : 960 })
      async function photo(name) {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all([...document.images].map((img) => img.decode()))
        })
        if ([360, 768, 1440].includes(width))
          await page.screenshot({
            path: join(artifacts, name + '-' + width + '.png'),
            fullPage: true,
          })
        const clipped = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              '.fa-lesson, .fa-lesson button,.fa-lesson p,.fa-lesson h2,.fa-lesson h3',
            ),
          ]
            .filter(
              (el) =>
                el.scrollWidth > el.clientWidth + 2 ||
                el.getBoundingClientRect().right > innerWidth + 1,
            )
            .map((el) => el.className + ':' + el.innerText.slice(0, 22)),
        )
        if (clipped.length) issues.push({ width, name, clipped })
      }
      const click = (s, i = 0) => page.locator(s).nth(i).click()
      if ([360, 768, 1440].includes(width)) {
        for (const n of [2, 3, 4, 5, 6, 7, 8]) {
          daughter = n === 4
          guest = n === 3
          await page.goto(origin + '/?lesson=' + n)
          await page.locator('.fa-lesson').waitFor({ timeout: 8000 })
          await page.evaluate(async () => {
            await document.fonts.ready
            await Promise.all([...document.images].map((img) => img.decode()))
          })
          if (width === 360)
            await page.screenshot({ path: join(artifacts, 'abertura-' + n + '.png') })
          await photo('aula-' + n)
          if (n === 4) {
            for (const [i, method] of [1, 1, 2, 0].entries()) {
              await click('.fa-methods button', method)
              await click('.fa-options button', [1, 2, 1, 1][i])
              await click('.fa-next')
            }
            await page.locator('.fa-home').waitFor()
            await photo('resumo-filha')
          }
        }
        daughter = guest = false
      }
      await page.goto(origin + '/?memory')
      await page.locator('.child-pill').waitFor()
      for (const i of [1, 2, 3, 0]) {
        await click('.fa-options button', i)
        await page.locator('.fa-outcome').waitFor()
      }
      await photo('07')
      for (const alt of [false, true]) {
        await page.goto(origin + '/')
        await page.locator('.child-pill').waitFor()
        for (const [i, method] of [1, 1, 2, 0].entries()) {
          await click('.fa-methods button', alt ? (method + 1) % 3 : method)
          await click('.fa-options button', alt ? 0 : [1, 2, 1, 1][i])
          await page.locator('.fa-bar').waitFor()
          if (!alt) await photo(['segunda', '11', '12', '43'][i])
          await click('.fa-link')
          assert.equal(await page.locator('.fa-bar').count(), 3)
          await click('.fa-next')
        }
        await page.locator('.fa-home').waitFor()
        assert.equal(await page.locator('.fa-summary').count(), 4)
        await page.getByRole('button', { name: 'Corrido' }).click()
        await page.getByText('Num dia corrido', { exact: false }).waitFor()
        if (!alt) await photo('13')
        await click('.fa-actions button:last-child')
        await page.locator('.fa-messages').waitFor()
      }
    }
    assert.deepEqual(issues, [])
  },
)
