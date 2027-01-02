import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { medirLargura } from './fixtures/larguras.mjs'

const browser = process.env.ENGINE || 'chromium'
const id = '66666666-aaaa-4666-8666-666666666666'
const routes = [
  [2, 1, 0],
  [2, 0, 2, 1],
  [0, 2, 0, 1, 0, 1, 0, 2, 2],
  [1, 2, 0, 2, 0, 1],
]
const failures = []
await runFamiliaComponentBrowser(
  {
    browser,
    css: 'generated',
    entry: 'tests/fixtures/dez-atividades.tsx',
    cache: 'familia-mesa',
    artifacts: 'crises-' + browser,
    sessionId: id,
    async api(req, url, send) {
      if (url.pathname.endsWith('/tools'))
        return send({
          children: [
            {
              id,
              answers: { nome: { first: 'Theo', pronoun: 'ele' }, idade: 8 },
              source: {},
              games: [],
            },
          ],
          active: id,
        })
      if (url.pathname.endsWith('/gamification/me'))
        return send({
          xp: 0,
          streak: 0,
          longest: 0,
          activeToday: false,
          badges: [],
          recent: [],
          trackRewards: [],
        })
      if (url.pathname.endsWith('/pendencias') || url.pathname.includes('unread'))
        return send({ count: 0, items: [] })
      if (url.pathname.endsWith('/jogo-destino')) return send([])
      if (/\/learning-(progress|attempts)$/.test(url.pathname)) {
        let body = ''
        for await (const chunk of req) body += chunk
        const data = JSON.parse(body)
        const result = url.pathname.endsWith('attempts')
          ? { participated: true, passed: true, feedback: '', verifiedBy: 'server' }
          : null
        const progress = {
          ...data,
          blockId: url.pathname.split('/').at(-2),
          result,
          updatedAt: new Date().toISOString(),
          attemptsCount: result ? 1 : 0,
        }
        return send(result ? { attempt: { result }, progress } : progress)
      }
      return req.method === 'GET' ? send({ error: { code: 'NOT_FOUND' } }, 404) : send({})
    },
  },
  async ({ page, origin, artifacts }) => {
    page.setDefaultTimeout(6500)
    page.on('pageerror', (e) => failures.push(e.message))
    const story = page.locator('.fc-story')
    const click = (name) => story.getByRole('button', { name, exact: true }).first().click()
    const main = () => story.locator('.fc-body .sz-btn:visible').first().click()
    const options = story.locator('.fc-body .fa-options button:visible')
    const shotStyle =
      '#root{position:relative}.kids-menu.sticky{position:relative!important}.sz-lesson-nav-immersive{position:static!important}nav[aria-label="Principal"].fixed,#kids-lesson-outline{position:absolute!important}'
    let passed = false
    await page.route('**/api/members/courses/*/lessons/*', async (route) => {
      const model = await page.evaluate(() => window.model)
      if (passed) {
        const p = model.sectionProgress
        p.completed = p.total
        p.percent = 100
        p.sections.at(-1).status = 'completed'
        p.sections.at(-1).pending = []
      }
      await route.fulfill({ json: model })
    })
    await page.route('**/learning-attempts', async (route) => {
      const valid = await page.evaluate(
        (answers) => window.valid(answers),
        route.request().postDataJSON().answers,
      )
      if (!valid) failures.push('Tentativa antes de completar a história')
      passed = valid
      await route.continue()
    })
    const complete = page.getByRole('button', { name: 'Concluir aula', exact: true }).last()
    for (const width of [360, 768, 1440, 320, 390, 1024]) {
      await page.setViewportSize({ width, height: width < 600 ? 640 : 960 })

      for (let kind = 0; kind < 4; kind++) {
        passed = false
        const label = (n) => String(kind + 1) + '-' + n + '-' + width
        console.log(browser, width, kind)
        async function photo(n) {
          await page.evaluate(async () => {
            await document.fonts.ready
            await Promise.all(
              [...document.querySelectorAll('.fc-story img')].map((img) => img.decode()),
            )
          })
          if (width === 360 && n === '03' && kind === 1) {
            const stop = await story.locator('.fc-stop').boundingBox()
            if (!stop || stop.y < 56 || stop.y + stop.height > 576 || stop.height < 60)
              failures.push(['Paro aqui', stop])
            const reachable = await story.locator('.fc-stop').evaluate((button) => {
              const r = button.getBoundingClientRect()
              return button.contains(
                document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
              )
            })
            if (!reachable) failures.push(['Paro aqui coberto', stop])
            await page.screenshot({ path: join(artifacts, 'espera-360x640.png') })
          }
          if (
            width === 360 &&
            (await options.count()) &&
            !(await story.locator('.fc-feedback,.fc-home').count())
          ) {
            const size = await story.evaluate((el) => {
              const list = [...el.querySelectorAll('.fc-body .fa-options button')].filter(
                (b) => b.offsetWidth,
              )
              return Math.round(
                list.at(-1).getBoundingClientRect().bottom - el.getBoundingClientRect().top,
              )
            })
            if (size > 640) failures.push([label(n), 'altura', size])
          }
          // medirLargura rola até os controles pequenos. Fotografe a espera antes disso.
          const saved = await page.evaluate(() => window.scrollY)
          const issues = await page.evaluate(medirLargura)
          if (issues.length) failures.push([label(n), issues])
          await page.evaluate(() => {
            window.scrollTo({ top: 0, behavior: 'instant' })
          })
          const style = await page.addStyleTag({ content: shotStyle })
          try {
            await page.evaluate(async () => {
              const lesson = document.querySelector('.kids-aula')
              if (!lesson) return
              lesson.getBoundingClientRect()
              await Promise.all(lesson.getAnimations().map((a) => a.finished.catch(() => {})))
            })
            if (width >= 1024) {
              const covered = await page.evaluate(() => {
                const panel = document.querySelector(
                  '#kids-lesson-outline:not([aria-hidden="true"])',
                )
                if (!panel || !panel.getClientRects().length) return false
                const edge = panel.getBoundingClientRect().left
                return [
                  document.querySelector('.fc-story'),
                  ...Array.from(document.querySelectorAll('button')).filter((b) =>
                    b.innerText.includes('Texto maior'),
                  ),
                ].some((el) => el && el.getBoundingClientRect().right > edge + 1)
              })
              if (covered) failures.push([label(n), 'Aulas do curso cobre a página'])
            }
            if ([360, 768, 1440].includes(width))
              await page.screenshot({ path: join(artifacts, label(n) + '.png'), fullPage: true })
          } finally {
            await style.evaluate((el) => el.remove())
          }
          await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), saved)
        }
        try {
          await page.emulateMedia({ reducedMotion: kind === 1 ? 'no-preference' : 'reduce' })
          await page.goto(origin + '/?lesson=' + (kind + 12) + '&width=' + width)
          await story.waitFor()
          assert.equal(await complete.isDisabled(), true)
          await photo('01')
          await main()
          async function unlocked() {
            await page
              .locator('button:enabled')
              .filter({ hasText: 'Concluir aula' })
              .last()
              .waitFor({ timeout: 12000 })
            assert.equal(passed, true)
            assert.equal(await complete.isEnabled(), true)
            await photo('liberada')
          }
          async function pick(good, show, wrong) {
            if (wrong) {
              await options.nth(good === 0 ? 1 : 0).click()
              await clickWait('Tentar outra')
              await photo(wrong)
              await click('Tentar outra')
            }
            await options.nth(good).click()
            await clickWait('Ver o que as outras mostram')
            if (show) await photo(show)
            if (!(await story.locator('.fc-home').count())) {
              assert.equal(passed, false)
              assert.equal(await complete.isDisabled(), true)
            }
            await main()
          }
          function clickWait(name) {
            return story.getByRole('button', { name, exact: true }).first().waitFor()
          }
          if (kind === 0) {
            for (let i = 0; i < 3; i++) {
              if (i) await click('Voltar a cena')
              await click('Próximo quadro')
              await click('Próximo quadro')
              await click('Antes, quadro 2')
              await photo(i === 0 ? '02' : 'dia' + i)
              await pick(routes[0][i], i === 2 ? '04' : null, i === 0 ? '03' : null)
            }
            await story.locator('.fc-home').waitFor()
            await unlocked()
            await photo('05')
            for (let i = 0; i < 3; i++) await options.nth([1, 0, 3][i]).click()
            await click('Ontem')
            await click('À tarde')
            await photo('06')
            await click('Guardar')
            await clickWait('Guardado.')
          }
          if (kind === 1) {
            await options.nth(2).click()
            await options.nth(3).click()
            await photo('02')
            await click('Começar a espera')
            await story
              .locator('.fc-signal [aria-current=step]')
              .filter({ hasText: 'Ficando difícil' })
              .waitFor({ timeout: 13000 })
            await photo('03')
            await click('Paro aqui')
            await photo('04')
            await click('Tentar outro tamanho')
            await options.nth(5).click()
            await click('Ir de segundo em segundo')
            for (let i = 0; i < 6; i++) await click('Mais um segundo')
            await photo('05')
            await click('Ir pro outro dia')
            await click('Deixo pra amanhã')
            await click('Ver quando dá errado')
            await pick(0, null, '06')
            await pick(2)
            await photo('07')
            await pick(1)
          }
          if (kind === 2) {
            for (let i = 0; i < 9; i++) {
              if (i === 0 || i === 5 || i === 6) await photo(i === 0 ? '02' : i === 5 ? '04' : '06')
              await pick(routes[2][i], i === 5 ? '05' : null, i === 1 ? '03' : null)
            }
          }
          if (kind === 3) {
            for (let i = 0; i < 6; i++) {
              if (i === 2) {
                await photo('04')
                await click('Já respirei')
              }
              await photo(['02', '03', '05', '06', '07', '08'][i])
              await pick(routes[3][i], null, i === 0 ? 'alternativa' : null)
            }
          }
          if (kind) {
            await story.locator('.fc-home').waitFor()
            await unlocked()
            await options.nth(kind === 1 ? 1 : 0).click()
            if (kind === 3) await options.nth(1).click()
            await options.nth(kind === 3 ? 6 : kind === 2 ? 5 : 4).click()
            if (kind === 3) await options.nth(7).click()
            await clickWait('Vou tentar')
            await photo(['', '08', '07', '09'][kind])
          }
        } catch (e) {
          console.error(width, kind, e.message, await page.locator('body').innerText())
          await page.screenshot({ path: join(artifacts, label('falha') + '.png'), fullPage: true })
          failures.push([width, kind, e.message])
        }
      }
    }
    console.log(JSON.stringify(failures))
    assert.equal(failures.length, 0)
  },
)
