import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { medirLargura } from './fixtures/larguras.mjs'

const browser = process.env.ENGINE || 'chromium'
const id = '66666666-aaaa-4666-8666-666666666666'
const readPlan = (file) =>
  JSON.parse(
    readFileSync(
      new URL('../../members/src/domain/learning/plan-data/' + file + '.json', import.meta.url),
      'utf8',
    ),
  )
const topics = [6, 0, 51]
let reflection = {}
let usages
let skill
const general = readPlan('geral')
let daughter = false,
  guest = false
await runFamiliaComponentBrowser(
  {
    browser,
    css: 'generated',
    entry: 'tests/fixtures/dez-atividades.tsx',
    cache: 'familia-mesa',
    artifacts: 'atividades-' + browser,
    sessionId: id,
    async api(req, _url, send) {
      if (_url.pathname.endsWith('/jogo-destino')) return send([])
      if (/\/learning-(progress|attempts)$/.test(_url.pathname)) {
        let body = ''
        for await (const chunk of req) body += chunk
        const data = JSON.parse(body)
        const attempt = _url.pathname.endsWith('attempts')
        const result = attempt
          ? { participated: true, passed: true, feedback: '', verifiedBy: 'server' }
          : null
        const progress = {
          ...data,
          blockId: _url.pathname.split('/').at(-2),
          result,
          updatedAt: new Date().toISOString(),
          attemptsCount: attempt ? 1 : 0,
        }
        return send(attempt ? { attempt: { result }, progress } : progress)
      }
      if (_url.pathname.endsWith('/gamification/me'))
        return send({
          xp: 0,
          streak: { current: 0, longest: 0, activeToday: false },
          badges: [],
          recent: [],
          trackRewards: [],
        })
      if (_url.pathname.endsWith('/pendencias') || _url.pathname.includes('unread'))
        return send({ count: 0, items: [] })
      if (!_url.pathname.endsWith('/tools'))
        return req.method === 'GET' ? send({ error: { code: 'NOT_FOUND' } }, 404) : send({})
      let command
      let participar
      if (req.method === 'PUT') {
        let body = ''
        for await (const chunk of req) body += chunk
        command = JSON.parse(body)
        participar = command.data?.participar
        if (participar) assert.equal(participar, 'corrido')
      }
      const who = daughter ? 'ela' : 'ele'
      if (command?.action === 'survey') reflection[command.phase] = command.data
      if (command?.action === 'map')
        usages = Object.fromEntries(command.topics.map((t, i) => [t, command.uses[i]]))
      const { help, alternatives, ready, trains } = general['8'][who]
      const ideas =
        command?.action === 'ideas'
          ? {
              help,
              trains,
              alternatives,
              ready,
              topics: Object.fromEntries(
                (guest ? [] : topics).map((t) => [t, readPlan(t)['8'][who]]),
              ),
            }
          : undefined
      if (guest) return send({ ideas, children: [], active: null })
      return send({
        ideas,
        active: id,
        reflection,
        children: [
          {
            id,
            usos: usages,
            answers: {
              nome: { first: daughter ? 'Lara' : 'Theo', pronoun: daughter ? 'ela' : 'ele' },
              idade: 8,
              assunto: topics,
              exercitar: skill ? [skill] : undefined,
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
    page.on('pageerror', (e) => console.error(e.stack ?? e.message))
    const issues = []
    let passed = false
    const readLesson = async (route) => {
      const model = await page.evaluate(() => window.model)
      assert.ok(model)
      if (passed) {
        const progress = model.sectionProgress
        progress.completed = progress.total
        progress.percent = 100
        progress.sections.at(-1).status = 'completed'
        progress.sections.at(-1).pending = []
      }
      await route.fulfill({ json: model })
    }
    const gradeGame = async (route) => {
      passed = await page.evaluate(
        (answers) => window.valid(answers),
        route.request().postDataJSON().answers,
      )
      assert.equal(
        passed,
        true,
        'A tentativa precisa ser válida para ' + route.request().postDataJSON().revision,
      )
      await route.continue()
    }
    for (const width of [360, 768, 1440, 320, 390, 1024]) {
      await page.setViewportSize({ width, height: width < 600 ? 640 : 960 })
      async function photo(name) {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all([...document.images].map((img) => img.decode()))
        })
        if ([360, 768, 1440].includes(width)) {
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
          await page.screenshot({
            path: join(artifacts, name + '-' + width + '.png'),
            // Só na foto longa: ancorar as barras ao início e ao fim do documento.
            // O primeiro quadro e a medição de largura mantêm o comportamento real de rolagem.
            style:
              '#root{position:relative}.kids-menu.sticky{position:relative!important}.sz-lesson-nav-immersive{position:static!important}nav[aria-label="Principal"].fixed,#kids-lesson-outline{position:absolute!important}',
            fullPage: true,
          })
        }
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
        if (name.startsWith('aula-') || name.startsWith('passo-'))
          clipped.push(...(await page.evaluate(medirLargura)))
        if (clipped.length) issues.push({ width, name, clipped })
      }
      const click = (s, i = 0) => page.locator(s).nth(i).click()
      reflection = {}
      usages = undefined
      for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
        console.log(browser, width, n)
        passed = false
        daughter = n === 4
        guest = n === 3
        // Aviões só treina freio num dia corrido. Mudar e persistir vêm dos outros dois assuntos.
        skill =
          n !== 11 || width === 1024
            ? undefined
            : width === 320
              ? 'mudar'
              : width === 390
                ? 'persistir'
                : 'freio'
        const gated = [1, 3, 10].includes(n)
        const complete = page.getByRole('button', { name: 'Concluir aula', exact: true }).last()
        if (gated) {
          await page.route('**/api/members/courses/*/lessons/*', readLesson)
          await page.route('**/learning-attempts', gradeGame)
        }
        async function completed() {
          await page
            .locator('button:enabled')
            .filter({ hasText: 'Concluir aula' })
            .last()
            .waitFor({ timeout: 12000 })
          assert.equal(passed, true)
          assert.equal(await complete.isEnabled(), true)
          await page.unroute('**/learning-attempts', gradeGame)
          await page.unroute('**/api/members/courses/*/lessons/*', readLesson)
        }
        await page.goto(origin + '/?lesson=' + n + '&width=' + width)
        await page
          .locator('.fa-lesson')
          .waitFor({ timeout: 8000 })
          .catch(async (err) => {
            console.error(n, await page.locator('body').innerText())
            throw err
          })
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all([...document.images].map((img) => img.decode()))
        })
        if (width === 360)
          await page.screenshot({ path: join(artifacts, 'abertura-' + n + '.png') })
        if (n === 0 || n === 11) await page.locator('.fa-survey').waitFor()
        if (n === 1) await page.locator('.fa-next').waitFor()
        if (gated) assert.equal(await complete.isDisabled(), true)
        assert.equal(
          await page.getByText('Leve uma ideia para casa', { exact: true }).count(),
          [0, 3, 11].includes(n) ? 1 : 0,
        )
        assert.ok(await page.getByText('Parar e anotar onde parei', { exact: true }).count())
        if (width === 1440 && n === 1) {
          for (const sel of [
            'header.sz-community-chrome b',
            '#kids-lesson-outline',
            '.fa-lesson',
          ]) {
            const font = await page
              .locator(sel)
              .first()
              .evaluate((el) => getComputedStyle(el).fontFamily)
            assert.match(font, /Nunito/)
          }
        }
        await photo('aula-' + n)
        if (n === 0 || n === 11) {
          await click('.fa-options button', n === 0 ? 0 : 3)
          await page
            .locator('.fa-survey textarea')
            .first()
            .fill(
              n === 0
                ? 'Colocaria um vídeo educativo.'
                : 'Hoje eu pediria pra voltar o vídeo e me mostrar quando percebeu que o gato ia pular.',
            )
          await click('.fa-options button', n === 0 ? 4 : 6)
          if (n === 0) {
            await click('.fa-options button', 7)
            await page.getByText(/Guardado. Não tem/).waitFor()
            await photo('passo-antes')
          } else {
            await page
              .locator('.fa-survey textarea')
              .last()
              .fill('No jogo de construção, ele planeja a base antes de subir a torre.')
            await photo('passo-depois')
            await page.getByRole('button', { name: 'Ver o que mudou' }).click()
            await page.getByText(/Colocaria um vídeo/).waitFor()
            await page.locator('.fa-outcome').waitFor()
            const recap = await page.locator('.fa-lesson').innerText()
            assert.equal(recap.includes('e com o que você marcou na aula 2.'), !!skill)
            if (skill)
              assert.ok(
                recap.includes(
                  'Com ' +
                    (skill === 'mudar'
                      ? 'animais'
                      : skill === 'persistir'
                        ? 'blocos e encaixes'
                        : 'aviões') +
                    ',',
                ),
              )
            await photo('passo-lado')
            const [file] = await Promise.all([
              page.waitForEvent('download'),
              page.getByText('Baixar em PDF').click(),
            ])
            assert.equal(await file.failure(), null)
            await page.getByText('Mudar as minhas respostas').click()
            await page.getByText('Apagar o que escrevi').first().click()
            assert.equal(await page.locator('.fa-survey textarea').first().inputValue(), '')
          }
        }
        if (n === 1) {
          await click('.fa-next')
          await photo('passo-temas')
          await page.locator('.fa-topics button[aria-pressed=false]').first().click()
          await page.getByText(/Você já escolheu três/).waitFor()
          await page.getByText('Continuar com 3 assuntos').click()
          assert.equal(await complete.isDisabled(), true)
          await click('.fa-map button', 1)
          await click('.fa-chip', 0)
          await page.locator('[data-idea]').waitFor()
          await completed()
          await photo('passo-mapa')
          await click('.fa-chip', 3)
          await page.getByRole('heading', { name: /O que uma pesquisa/ }).waitFor()
          await click('.fa-chip', 3)
          await page.getByRole('heading', { name: /O que um vídeo/ }).waitFor()
          await click('.fa-steps button', 1)
          await page.getByText('Ainda não sei dizer', { exact: true }).click()
          await page.getByText('Quando souber, volte aqui e marque.').waitFor()
          await photo('passo-indeciso')
        }
        if (n === 2) {
          for (let i = 0; i < 6; i++) {
            await click('.fa-options button', i % 4)
            await photo('passo-cena-' + i)
            await click('.fa-next')
          }
          await photo('passo-seis')
        }
        if (n === 3) {
          for (const opt of [7, 8, 2]) await click('.fa-methods button', opt)
          assert.equal(await page.locator('.fa-methods [aria-pressed=true]').count(), 2)
          await completed()
          await photo('passo-duas')
        }
        if (n === 5 || n === 7) {
          for (const [i, opt] of (n === 5 ? [1, 2, 1] : [1, 1, 2]).entries()) {
            if (n === 5)
              await page
                .locator('.fa-media button')
                .filter({ hasText: /quadro/ })
                .click()
            await click('.fa-options button', opt)
            await photo('passo-' + n + '-' + i)
            await click('.fa-next')
          }
          await page.locator('[data-idea]').waitFor()
          await photo('passo-' + n + '-fim')
        }
        if (n === 6) {
          await click('.fa-options button')
          await click('.fa-next')
          await click('.fa-options button', 1)
          await photo('passo-cesta')
          await click('.fa-next')
          await click('.fa-chip', 4)
          await page.locator('[data-idea]').waitFor()
          await photo('passo-jogo')
          await page.goto(origin + '/?lesson=6&open')
          await click('.fa-options button')
          await click('.fa-next')
          await click('.fa-options button', 1)
          await click('.fa-next')
          await click('.fa-chip', 0)
          await page.getByText('Abrir o Criar um jogo').waitFor()
          await page.locator('[data-idea]').waitFor()
          await photo('passo-jogo-aberto')
        }
        if (n === 8) {
          for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) await click('.fa-chip', 2 * j + ((i + j) % 2 ? 0 : 1))
            await photo('passo-fontes-' + i)
            await click('.fa-next')
          }
          await click('.fa-options button', 1)
          await page.locator('[data-idea]').waitFor()
          await photo('passo-pista')
        }
        if (n === 9) {
          for (const i of [0, 1, 2]) await click('.fa-requests button', i)
          await photo('passo-pedidos')
          await click('.fa-next')
          for (const i of [0, 1, 2]) {
            await click('.fa-options button', i)
            await photo('passo-aviao-' + i)
          }
          await click('.fa-next')
          const phrase = page.locator('[data-idea]')
          await phrase.waitFor()
          const prior = await phrase.innerText()
          await click('.fa-subject', 1)
          assert.notEqual(await phrase.innerText(), prior)
          await photo('passo-pedido')
          const selected = await phrase.innerText()
          await click('.fa-partner', 3)
          assert.equal(await phrase.innerText(), selected)
          await page.getByText(/Deixa eu olhar sem/).waitFor()
          await photo('passo-voce')
          await page.getByRole('button', { name: 'Vou tentar', exact: true }).click()
          await page.getByText(/Combinado. A gente pergunta/).waitFor()
          await page.getByRole('button', { name: 'Outra ideia', exact: true }).click()
          await page.getByRole('button', { name: 'Vou tentar', exact: true }).waitFor()
          assert.notEqual(await phrase.innerText(), selected)
        }
        if (n === 10) {
          await click('.fa-chip', 0)
          await click('.fa-chip', 1)
          await click('.fa-options button', 1)
          await photo('passo-caminhos')
          await click('.fa-next')
          await click('.fa-options button')
          await photo('passo-festa')
          await click('.fa-next')
          await click('.fa-options button')
          await photo('passo-urso')
          await click('.fa-next')
          await page.getByText('Ir pra ponte', { exact: true }).click()
          await photo('passo-achou')
          await click('.fa-next')
          for (const i of [0, 2, 1]) await click('.fa-options button', i)
          await photo('passo-seta')
          assert.equal(await complete.isDisabled(), true)
          await click('.fa-next')
          await completed()
          await page.getByText(/Fiz um jogo pra você/).waitFor()
          assert.equal(await page.locator('.fa-home').getByText('Vou tentar').count(), 0)
          await photo('passo-concluir')
          await page.getByRole('button', { name: 'Passar pro Theo' }).click()
          const game = page.getByRole('dialog')
          const play = (label) => game.getByRole('button', { name: label, exact: true }).click()
          async function childPhoto(key) {
            const original = page.viewportSize()
            const height = await game.evaluate((el) => el.scrollHeight)
            if (height > original.height) await page.setViewportSize({ width, height: height + 10 })
            await game.evaluate((el) => el.scrollTo(0, 0))
            await page.screenshot({ path: join(artifacts, key + '-' + width + '.png') })
            await page.setViewportSize(original)
          }
          await game.waitFor()
          issues.push(...(await page.evaluate(medirLargura)))
          await childPhoto('filho')
          await play('Ir pra caverna')
          await play('Voltar')
          await play('Ir pra ponte')
          await play('Outra ideia minha')
          await game.locator('input').fill('Um tucano de chapéu')
          issues.push(...(await page.evaluate(medirLargura)))
          await childPhoto('troca')
          await play('Mudar a caverna')
          await play('Jogar')
          await play('Ir pra caverna')
          await game.getByText('Um tucano de chapéu').waitFor()
          await play('Sair do jogo')
        }
        if (n === 4) {
          for (const [i, method] of [1, 1, 2, 0].entries()) {
            if (i >= 2) {
              const day = i === 2 ? 'sexta' : 'sabado'
              const initial = page.locator('.fa-scene img[src$="' + day + '-antes.svg"]')
              await initial.waitFor()
              await photo(day + '-antes')
              await click('.fa-methods button', method)
              for (const opt of [0, 2, 1]) {
                await click('.fa-options button', opt)
                await page.locator('.fa-result img[src$="' + day + '-' + opt + '.svg"]').waitFor()
                assert.equal(await initial.count(), 1)
                await photo(day + '-' + opt)
              }
              await click('.fa-link')
              for (const opt of [0, 1, 2])
                assert.equal(
                  await page.locator('.fa-result img[src$="' + day + '-' + opt + '.svg"]').count(),
                  1,
                )
              await click('.fa-link')
              if (i === 3) {
                for (const dest of [0, 2, 3]) {
                  await click('.fa-week button', dest)
                  if (dest > 0)
                    await page
                      .locator(
                        '.fa-result img[src$="' + (dest === 2 ? 'sexta' : 'sabado') + '-1.svg"]',
                      )
                      .waitFor()
                }
              }
            } else await click('.fa-methods button', method)
            await click('.fa-options button', [1, 2, 1, 1][i])
            await click('.fa-next')
          }
          await page.locator('.fa-home').waitFor()
          await photo('resumo-filha')
          await click('.fa-actions [aria-label="Fazer de novo"]')
          assert.equal(await page.locator('.fa-result').count(), 0)
          for (const method of [1, 1, 2, 0]) {
            await click('.fa-methods button', method)
            await click('.fa-options button', 0)
            await click('.fa-next')
          }
          await photo('resumo-alternativo')
        }
      }
      daughter = guest = false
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
