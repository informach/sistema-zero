import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { medirLargura } from './fixtures/larguras.mjs'

const { state, fixtures, girls } = JSON.parse(
  execFileSync('bun', ['--no-env-file', 'packages/familia/tests/fixtures/plano-server.ts'], {
    encoding: 'utf8',
  }),
)
const browser = process.env.PLAN_BROWSER ?? 'chromium'
let current
const demo = state.children[0]
const defects = []
await runFamiliaComponentBrowser(
  {
    browser,
    entry: 'tests/fixtures/plano.tsx',
    cache: 'familia-mesa',
    artifacts: `plano-${browser}`,
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      if (url.pathname.endsWith('/tools')) {
        if (request.method === 'GET') return send(state)
        let raw = ''
        for await (const chunk of request) raw += chunk
        const cmd = JSON.parse(raw)
        assert.equal(cmd.action, 'plan')
        assert.equal(cmd.child, state.active)
        if (
          [
            'phrase',
            'result',
            'closeReview',
            'deleteDay',
            'settings',
            'change',
            'reminder',
          ].includes(cmd.operation)
        ) {
          current = JSON.parse(
            execFileSync(
              'bun',
              ['--no-env-file', 'packages/familia/tests/fixtures/plano-server.ts', '--operation'],
              {
                input: JSON.stringify({ cmd, view: current }),
                encoding: 'utf8',
                maxBuffer: 2 * 1024 * 1024,
              },
            ),
          )
        }
        if (cmd.operation === 'preview') current = fixtures.semana
        if (cmd.operation === 'read' && cmd.archive) return send(fixtures.historico)
        if (cmd.operation === 'saveWeek') current = fixtures.corrido
        return send(current)
      }
      if (url.pathname.includes('unread')) return send({ count: 0 })
      return send({ count: 0, items: [] })
    },
  },
  async ({ page, origin, artifacts }) => {
    // A imagem do Linux pode vir sem vozes. Exercite a mesma detecção do aparelho com uma voz pt-BR de teste.
    if (browser === 'chromium')
      await page.addInitScript(() => {
        if (!('speechSynthesis' in window))
          Object.defineProperty(window, 'speechSynthesis', { value: new EventTarget() })
        if (!window.SpeechSynthesisUtterance)
          Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} })
        Object.defineProperty(window.speechSynthesis, 'getVoices', {
          value: () => [{ lang: 'pt-BR' }],
        })
      })
    await page.route(/\/ferramentas\/plano-telas-aliadas\/parte\?/, (route) => {
      const values = new URL(route.request().url()).searchParams
      assert.match(values.get('aula') ?? '', /^aula-[4-8]$/)
      assert.ok(values.get('nome'))
      return route.fulfill({ json: 'video-' + values.get('video') })
    })
    page.on('pageerror', (error) => console.error(error.stack))
    const wide = [360, 768, 1440]
    const sizes = process.env.PLAN_MATRIX ? [320, 360, 390, 768, 1024, 1440] : wide
    const open = async (screen) => {
      state.children[0] = girls[screen] ?? demo
      current = fixtures[screen === 'historico' ? 'corrido' : screen]
      await page.goto(`${origin}/cursos/curso-teste/ferramentas/plano-telas-aliadas`)
      await page
        .locator(
          `[data-screen="${screen === 'resumo' ? 'resumo' : screen === 'jogos' ? 'parar' : girls[screen] ? 'corrido' : screen}"]`,
        )
        .waitFor({ timeout: 12000 })
      await page.evaluate(() => document.fonts.ready)
      await paint()
    }

    // WebKit termina a entrega de mudanças da barra no quadro seguinte ao redimensionamento.
    // Espere o desenho terminar antes de redimensionar de novo ou abrir outra tela.
    const paint = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))),
          ),
      )
    const viewport = async (size) => {
      const before = page.viewportSize()
      if (before.width === size.width && before.height === size.height) return
      await page.goto('about:blank')
      await page.setViewportSize(size)
      await paint()
    }
    const capture = async (label, width) => {
      await page.evaluate(async () => {
        await Promise.all([...document.images].map((img) => img.decode().catch(() => null)))
        window.scrollTo(0, 0)
      })
      const errors = await page.evaluate(medirLargura)
      if (errors.length) defects.push({ photo: label + '-' + width, issues: errors })
      await paint()
      await page.screenshot({ path: join(artifacts, label + '-' + width + '.png'), fullPage: true })
    }
    for (const width of sizes) {
      const height = width === 360 ? 640 : width < 600 ? 800 : 1000
      await viewport({ width, height })
      for (const screen of [
        'dias',
        'semana',
        'corrido',
        'tempo',
        'parar',
        'livre',
        'resumo',
        'jogos',
        'menina5',
        'menina13',
      ]) {
        await open(screen)
        const photo = `${screen}-${width}`
        if (width >= 768 && browser === 'chromium')
          await page.locator('.tool-actions button').first().waitFor({ timeout: 4500 })
        if (screen === 'menina13') {
          await page.evaluate((desktop) => {
            if (desktop)
              Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
            else
              Object.defineProperty(navigator, 'share', {
                configurable: true,
                value: () => Promise.reject(new DOMException('Cancelado', 'AbortError')),
              })
            Object.defineProperty(navigator, 'clipboard', {
              configurable: true,
              value: {
                writeText: async (text) => {
                  window.copiedMessage = text
                },
              },
            })
            document.execCommand = (command) => {
              if (command !== 'copy') return false
              window.copiedMessage = document.querySelector('textarea[readonly]')?.value
              return !!window.copiedMessage
            }
          }, width >= 1024)
          await page
            .getByRole('button', { name: /a mensagem$/ })
            .first()
            .click()
          if (width >= 1024)
            await page.getByText('Copiado', { exact: true }).waitFor({ timeout: 5000 })
          else assert.equal(await page.evaluate(() => window.copiedMessage), undefined)
        }
        if (screen.startsWith('menina')) await page.locator('.pl-guide button').first().click()
        await page.evaluate(async () => {
          await Promise.all([...document.images].map((img) => img.decode().catch(() => null)))
          window.scrollTo(0, 0)
        })
        const issues = await page.evaluate(medirLargura)
        issues.push(
          ...(await page.evaluate(() => {
            const errors = []
            for (const el of document.querySelectorAll('.pl-uses button')) {
              if (!el.clientWidth) continue
              const range = new Range()
              const text = [...el.childNodes].find(
                (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
              )
              if (!text) throw new Error('Falta o nome do uso')
              range.selectNodeContents(text)
              const label = range.getBoundingClientRect(),
                box = el.getBoundingClientRect()
              if (
                label.left < box.left + 4 ||
                label.right > box.right - 4 ||
                range.getClientRects().length > 1
              )
                errors.push(
                  el.textContent + ' não cabe com folga: ' + label.width + ' / ' + box.width,
                )
            }
            const heading = document.querySelector('.pl-today-top h2')?.getBoundingClientRect()
            const picker = document.querySelector('.pl-shift .pl-kinds')?.getBoundingClientRect()
            if (heading && picker && heading.bottom > picker.top) errors.push('Título coberto')
            return errors
          })),
        )
        await page.evaluate(() => window.scrollTo(0, 0))
        if (screen === 'jogos') {
          assert.equal(await page.locator('.pl-games button').count(), 3)
          assert.equal(await page.locator('.pl-alone [aria-pressed="true"]').count(), 1)
        }
        if (width === 360 && ['tempo', 'corrido', 'parar'].includes(screen)) {
          const box = await page.locator('[data-first]').first().boundingBox()
          const usable = await page.evaluate(() => {
            const nav = [...document.querySelectorAll('nav')]
              .map((el) => el.getBoundingClientRect())
              .find((r) => r.width > 0 && r.bottom >= innerHeight - 1 && r.top > 0)
            return nav?.top ?? innerHeight
          })
          if (!box || box.y + box.height > usable)
            issues.push(`Frase abaixo da primeira tela: ${JSON.stringify(box)}`)
        }
        if (width === 360)
          await page.screenshot({ path: join(artifacts, `primeira-${screen}.png`) })
        if (issues.length) defects.push({ photo, issues })
        await paint()
        await page.screenshot({ path: join(artifacts, photo + '.png'), fullPage: true })
        if (screen === 'corrido') {
          await page.getByRole('button', { name: /Como fazer/ }).click()
          await page.getByText('Treino de hoje').first().waitFor()
          await page.locator('.pl-steps a').first().waitFor({ timeout: 5000 })
          await page.screenshot({ path: join(artifacts, `como-${width}.png`), fullPage: true })
        }
      }
    }

    for (const width of sizes) {
      await viewport({ width, height: width === 360 ? 640 : width < 600 ? 800 : 1000 })
      await page.goto(origin + '/cursos/curso-teste/ferramentas/plano-telas-aliadas?fechado')
      await page.locator('.plan, h1').filter({ hasText: /ainda/ }).waitFor({ timeout: 7000 })
      await capture('fechado', width)
      state.children[0] = { ...demo, answers: {} }
      await page.goto(origin + '/cursos/curso-teste/ferramentas/plano-telas-aliadas')
      await page
        .getByLabel(/Primeiro nome/)
        .first()
        .waitFor({ timeout: 7000 })
      await capture('ficha', width)
      await open('corrido')
      await page.evaluate(() => window.dispatchEvent(new Event('offline')))
      await page
        .getByText(/Sem internet/)
        .first()
        .waitFor({ timeout: 5000 })
      await capture('offline', width)
      await page.evaluate(() => window.dispatchEvent(new Event('online')))
      await page
        .locator('.pl-phrase')
        .getByRole('button', { name: /Mudar do meu jeito/ })
        .first()
        .click()
      await page.locator('[data-screen=frase]').waitFor()
      await capture('editar', width)
      const sentence = 'Me conta no jantar de quem era o avião e como você descobriu.'
      await page.locator('.pl-form textarea').fill(sentence)
      await page.locator('.pl-form button').last().click()
      await page
        .locator('.pl-phrase [data-first]')
        .filter({ hasText: sentence })
        .waitFor({ timeout: 7500 })
      for (const [i, code] of ['yes', 'no', 'later'].entries()) {
        await page.locator('.pl-invite .pl-story button').nth(i).click()
        const panel = page.locator(`[data-screen="${code}"]`)
        await panel.waitFor({ timeout: 6000 })
        if (i === 0) {
          await panel.locator('.pl-actions button').first().click()
          await panel.locator('textarea').fill('Ele me explicou como reconheceu o avião pela asa.')
        }
        await capture(code, width)
        await panel.locator('button').last().click()
        await page.locator('.pl-invite').waitFor({ timeout: 7000 })
      }
      await open('corrido')
      await page.locator('.pl-tabs button').last().click()
      await page.locator('[data-screen=historico]').waitFor({ timeout: 7000 })
      await page.locator('.pl-record summary').first().click()
      await capture('historico', width)
      await page.locator('.pl-record summary').first().click()
      await capture('usos', width)
      await page.getByRole('button', { name: 'Apagar o plano', exact: true }).click()
      await capture('apagar', width)
      if (width === 360) {
        await page
          .getByRole('button', { name: /Baixar em PDF/ })
          .first()
          .click()
        const file = page.getByRole('link', { name: 'Abrir PDF' }).first()
        await file.waitFor({ timeout: 12000 })
        const bytes = await file.evaluate(async (a) =>
          Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer())),
        )
        const { writeFile } = await import('node:fs/promises')
        await writeFile(join(artifacts, 'usos.pdf'), Buffer.from(bytes))
      }
      await open('resumo')
      await page.locator('[data-screen=resumo] button').last().click()
      await page.locator('[data-screen=semana] .pl-week').waitFor({ timeout: 7000 })
      await capture('nova', width)
      if (width === 360) {
        await page
          .getByRole('button', { name: /Baixar em PDF/ })
          .first()
          .click()
        const href = await page.getByRole('link', { name: 'Abrir PDF' }).first()
        await href.waitFor({ timeout: 12000 })
        assert.equal(
          await href.evaluate(async (a) => (await (await fetch(a.href)).blob()).type),
          'application/pdf',
        )
        const pdf = await href.evaluate(async (a) =>
          Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer())),
        )
        const { writeFile } = await import('node:fs/promises')
        await writeFile(join(artifacts, 'semana.pdf'), Buffer.from(pdf))
      }
      await page.getByRole('button', { name: 'Mudar a hora' }).click()
      await page.getByRole('button', { name: 'Outra hora' }).click()
      const picker = page.locator('[data-screen=lembrete]')
      await picker.getByLabel('Hora', { exact: true }).selectOption('18')
      await picker.getByLabel('Minutos', { exact: true }).selectOption('35')
      await capture('lembrete', width)
      await page.getByRole('button', { name: 'Ligar o lembrete' }).click()
      await page.locator('.pl-reminder [aria-checked=true]').waitFor({ timeout: 7000 })
      await page.locator('.pl-reminder [role=switch]').click()
      await page.locator('.pl-reminder [aria-checked=false]').waitFor({ timeout: 7000 })
    }
    await viewport({ width: 360, height: 640 })
    await open('dias')
    await page.getByRole('button', { name: /Montar a semana/ }).click()
    await page.locator('[data-screen=semana]').waitFor()
    await page.getByRole('button', { name: /Guardar a semana/ }).click()
    await page.locator('[data-screen=corrido]').waitFor()
    for (const [width, height, scale] of [
      [640, 360, 100],
      [360, 640, 200],
    ]) {
      await viewport({ width, height })
      for (const screen of ['dias', 'semana', 'corrido', 'parar', 'resumo']) {
        await open(screen)
        await page.evaluate((percent) => {
          document.documentElement.style.fontSize = percent + '%'
        }, scale)
        await page.evaluate(() => document.fonts.ready)
        const issues = await page.evaluate(medirLargura)
        if (issues.length) defects.push({ photo: screen + '-' + width + '-' + scale, issues })
        await page.screenshot({
          path: join(artifacts, screen + '-' + width + '-' + scale + '.png'),
          fullPage: true,
        })
      }
    }
    let cancellations = 0
    const token = 'teste.' + 'a'.repeat(43)
    await page.route('**/lembrete-do-plano/parar', (route) => {
      assert.equal(route.request().method(), 'POST')
      assert.deepEqual(route.request().postDataJSON(), { token })
      assert.equal(route.request().headers().cookie, undefined)
      cancellations++
      return route.fulfill({ json: { ok: true } })
    })
    for (const width of sizes) {
      await viewport({ width, height: width === 360 ? 640 : 800 })
      await page.goto(origin + '/lembrete-do-plano#' + token)
      const action = page.getByRole('button', { name: 'Parar de receber' })
      await action.waitFor()
      await capture('confirmar', width)
      const previous = cancellations
      await action.click()
      await page
        .getByRole('status')
        .filter({ hasText: /Pronto/ })
        .waitFor({ timeout: 6000 })
      assert.equal(cancellations, previous + 1)
      assert.equal(new URL(page.url()).hash, '')
      await capture('cancelado', width)
      await page.goto('about:blank')
      await page.goto(origin + '/lembrete-do-plano#incompleto')
      await page.getByRole('button', { name: 'Parar de receber' }).click()
      await page.getByRole('alert').waitFor({ timeout: 6000 })
      assert.equal(cancellations, previous + 1)
      await capture('vencido', width)
    }
    if (browser === 'chromium') {
      await viewport({ width: 360, height: 640 })
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: 200000,
        uploadThroughput: 93750,
        connectionType: 'cellular4g',
      })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      const times = []
      for (let n = 0; n < 4; n++) {
        await open('corrido')
        const measure = await page
          .locator('.pl-today [data-first]')
          .first()
          .evaluate(async (el) => {
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
            const box = el.getBoundingClientRect()
            return {
              ms: Math.round(performance.now()),
              visible: box.top >= 0 && box.bottom <= innerHeight,
              bytes: performance
                .getEntriesByType('resource')
                .reduce((sum, r) => sum + r.transferSize, 0),
            }
          })
        assert.equal(measure.visible, true)
        times.push(measure)
      }
      console.log(
        'Frase em curso fictício, servidor de componentes, 4G, CPU 4x',
        JSON.stringify(times),
      )
      await cdp.detach()
    }
    const email = execFileSync(
      'bun',
      [
        '--no-env-file',
        '-e',
        "import {seeds} from './packages/messaging/scripts/seed-templates'; process.stdout.write(seeds.find(t=>t.key==='plano-telas-aliadas').body)",
      ],
      { encoding: 'utf8' },
    )
    const { readFile } = await import('node:fs/promises')
    let rendered = email
    for (const scheme of ['light', 'dark']) {
      const bytes = await readFile('packages/messaging/assets/logo-sistema-zero-' + scheme + '.png')
      rendered = rendered.replaceAll(
        'cid:logo-sz-' + scheme,
        'data:image/png;base64,' + bytes.toString('base64'),
      )
    }
    const letter = await page.context().newPage()
    await letter.route('**/*', (route) => route.abort())
    await letter.setContent(
      rendered
        .replaceAll('{{frase}}', 'Theo, me mostra como você descobriu de quem era o avião?')
        .replaceAll('{{sinal}}', 'ele volta ao vídeo pra conferir uma pista.')
        .replaceAll('{{link}}', 'https://example.invalid/hoje')
        .replaceAll('{{parar}}', 'https://example.invalid/parar'),
    )
    await letter.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    for (const width of sizes) {
      await letter.setViewportSize({ width, height: 800 })
      assert.ok(await letter.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
      await letter.screenshot({ path: join(artifacts, 'email-' + width + '.png'), fullPage: true })
    }
    await letter.close()
    console.log(JSON.stringify(defects))
    assert.deepEqual(defects, [])
  },
)
