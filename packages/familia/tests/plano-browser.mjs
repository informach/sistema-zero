import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { medirLargura } from './fixtures/larguras.mjs'

// Executada no documento da foto. O canvas converte também cores CSS em oklch e display-p3.
function checkButtons() {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const errors = []
  const colors = new Map()
  function read(color) {
    if (!colors.has(color)) {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      colors.set(
        color,
        [...context.getImageData(0, 0, 1, 1).data].map((n) => n / 255),
      )
    }
    return colors.get(color)
  }
  function over(top, bottom, opacity = 1) {
    const alpha = (top[3] ?? 1) * opacity
    return bottom.slice(0, 3).map((v, i) => top[i] * alpha + v * (1 - alpha))
  }
  function luminance(rgb) {
    const [r, g, b] = rgb.map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const notice = document.querySelector('.pl-notice')?.getBoundingClientRect()
  const seen = []
  for (const btn of document.querySelectorAll(
    'button,[role="button"],input[type="submit"],input[type="button"],input[type="reset"]',
  )) {
    const rect = btn.getBoundingClientRect()
    if (!rect.width || !rect.height || getComputedStyle(btn).visibility !== 'visible') continue
    if (
      notice?.width &&
      notice.bottom > rect.top &&
      notice.top < rect.bottom &&
      notice.left < rect.right &&
      notice.right > rect.left
    )
      errors.push('Aviso sobre ' + btn.innerText)
    const labels = new Set()
    const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.textContent.trim() || node.parentElement.closest('svg, .sr-only')) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      if (
        range.getBoundingClientRect().width > 0 &&
        getComputedStyle(node.parentElement).visibility === 'visible'
      )
        labels.add(node.parentElement)
    }
    if (!labels.size) labels.add(btn.querySelector('svg') ?? btn)
    for (const label of labels) {
      const layers = []
      for (let node = label; node; node = node.parentElement) layers.unshift(getComputedStyle(node))
      let background = [1, 1, 1]
      const below = []
      for (const layer of layers) {
        below.push(background)
        background = over(read(layer.backgroundColor), background)
      }
      let ink = over(read(getComputedStyle(label).color), background)
      for (let i = layers.length - 1; i >= 0; i--) {
        const alpha = Number(layers[i].opacity)
        ink = over(ink, below[i], alpha)
        background = over(background, below[i], alpha)
      }
      const a = luminance(ink) + 0.05,
        b = luminance(background) + 0.05
      const ratio = Math.max(a, b) / Math.min(a, b)
      seen.push(ratio)
      if (ratio < 4.5)
        errors.push(
          'Contraste ' +
            ratio.toFixed(3) +
            ' em ' +
            (btn.innerText || btn.ariaLabel || btn.className) +
            ' (' +
            getComputedStyle(label).color +
            ' sobre ' +
            background.map((n) => Math.round(n * 255)).join(',') +
            ')',
        )
    }
  }
  return { errors, count: seen.length, min: seen.length ? Math.min(...seen) : null }
}

const { state, fixtures, girls, emails } = JSON.parse(
  execFileSync('bun', ['--no-env-file', 'packages/familia/tests/fixtures/plano-server.ts'], {
    encoding: 'utf8',
  }),
)
const browser = process.env.PLAN_BROWSER ?? 'chromium'
let emptyHistory = false
let pendingPart
let current
const demo = state.children[0]
const defects = []
await runFamiliaComponentBrowser(
  {
    browser,
    entry: 'tests/fixtures/plano.tsx',
    measureNetwork: true,
    cache: 'familia-mesa',
    artifacts: `plano-${browser}`,
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    // Servir na mesma origem da página. No WebKit, trocar de dia durante o
    // page.route da parte da aula podia interromper a resposta interceptada.
    apiPaths: ['/cursos/curso-teste/ferramentas/plano-telas-aliadas/parte'],
    async api(request, url, send) {
      if (url.pathname.endsWith('/plano-telas-aliadas/parte')) {
        const values = url.searchParams
        assert.match(values.get('aula') ?? '', /^aula-[4-8]$/)
        assert.ok(values.get('video'))
        assert.ok(values.get('nome'))
        assert.equal(request.method, 'GET')
        if (pendingPart) await pendingPart.promise
        return send('video-' + values.get('video'))
      }
      if (url.pathname.endsWith('/tools')) {
        if (request.method === 'GET') return send(state)
        let raw = ''
        for await (const chunk of request) raw += chunk
        const cmd = JSON.parse(raw)
        if (cmd.action === 'week') {
          assert.equal(cmd.child, state.active)
          assert.equal(state.weekDue, true)
          state.weekDue = false
          state.reflection.week = cmd.times
          return send(state)
        }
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
          ].includes(cmd.operation) ||
          cmd.ideas
        ) {
          const result = JSON.parse(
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
          if (cmd.ideas) return send(result)
          current = result
        }
        if (cmd.operation === 'preview') current = fixtures.semana
        if (cmd.operation === 'read' && cmd.archive) {
          const history = {
            ...fixtures.historico,
            settings: current.settings,
            revision: current.revision,
          }
          current = emptyHistory ? { ...history, days: [], archive: [] } : history
        }
        if (cmd.operation === 'saveWeek') current = fixtures.corrido
        return send(current)
      }
      if (url.pathname.includes('unread')) return send({ count: 0 })
      return send({ count: 0, items: [] })
    },
  },
  async ({ page, origin, artifacts }) => {
    // A imagem do Linux pode vir sem vozes. Exercite a mesma detecção do aparelho com uma voz pt-BR de teste.
    await page.addInitScript(() => {
      // Os dois motores recebem a mesma voz de teste, inclusive no Linux sem pacote de fala.
      const synthesis = Object.assign(new EventTarget(), {
        getVoices: () => [
          { lang: 'pt-BR', name: 'Voz de prova', localService: true, default: true },
        ],
        speak: () => {},
        cancel: () => {},
        resume: () => {},
        pause: () => {},
      })
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthesis })
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        configurable: true,
        value: class extends EventTarget {},
      })
      if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: {} })
      if (!navigator.mediaDevices.getUserMedia)
        Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
          value: async () => {
            throw new Error('A prova não grava áudio')
          },
        })
      if (!window.MediaRecorder) Object.defineProperty(window, 'MediaRecorder', { value: class {} })
    })
    let pathUnderTest = 'abertura'
    page.on('pageerror', (error) => console.error(pathUnderTest, error.message, error.stack))
    const wide = [360, 768, 1440]
    const sizes = process.env.PLAN_MATRIX ? [...wide, 320, 390, 1024] : wide
    const open = async (screen) => {
      state.children[0] = girls[screen] ?? demo
      pathUnderTest =
        pathUnderTest.split(' / ')[0] + ' / abrindo-' + screen + '-' + page.viewportSize().width
      current = fixtures[screen === 'historico' ? 'corrido' : screen]
      await page.goto(`${origin}/cursos/curso-teste/ferramentas/plano-telas-aliadas`)
      await page
        .locator(
          `[data-screen="${screen === 'resumo' ? 'resumo' : screen === 'jogos' ? 'parar' : girls[screen] ? 'corrido' : screen}"]`,
        )
        .waitFor({ timeout: 12000 })
      await page.evaluate(() => document.fonts.ready)
      await paint()
      // A foto e a próxima navegação esperam o link devolvido pelo servidor.
      if (await page.locator('.pl-guide').count())
        await page
          .locator('.pl-guide a[href*="#section=video-"]')
          .first()
          .waitFor({ state: 'attached', timeout: 5000 })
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
    let samples = 0,
      minimum = Infinity
    const inspect = async () => {
      const errors = await page.evaluate(medirLargura)
      assert.equal(
        await page.evaluate(() =>
          document.documentElement.style.getPropertyValue('--sz-lesson-tabs-height'),
        ),
        '',
        'Fora da aula, a barra inferior não deve publicar a altura do rodapé da aula',
      )
      errors.push(
        ...(await page.evaluate(() => {
          const issues = []
          for (const group of document.querySelectorAll('.pl-week-day .pl-kinds')) {
            if (!group.clientWidth) continue
            const buttons = [...group.querySelectorAll('button')].sort(
              (a, b) => a.offsetTop - b.offsetTop || a.offsetLeft - b.offsetLeft,
            )
            if (
              buttons.map((b) => b.innerText.trim().replace(/\s+/g, ' ')).join('|') !==
              'Com tempo|Corrido|Sem poder parar'
            )
              issues.push('Ordem dos tipos de dia')
          }
          for (const label of document.querySelectorAll('.pl-story button span')) {
            if (!label.clientWidth) continue
            const range = document.createRange()
            range.selectNodeContents(label)
            const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
            if (
              lines.size > (innerWidth >= 360 ? 1 : 2) ||
              parseFloat(getComputedStyle(label).fontSize) < 13.5
            )
              issues.push('Resposta: ' + label.textContent + ' em ' + lines.size + ' linhas')
          }
          return issues
        })),
      )
      const result = await page.evaluate(checkButtons)
      samples += result.count
      if (result.min !== null) minimum = Math.min(minimum, result.min)
      return errors.concat(result.errors)
    }
    // Uma falha em um caminho não deve apagar a prova dos demais. Todas reprovam no final.
    page.setDefaultTimeout(9000)
    async function prove(step, width, work) {
      pathUnderTest = step + '-' + width
      try {
        await work()
        // A última captura pode ter mudado a barra de rolagem. Deixe o navegador
        // entregar as medições antes de desmontar a tela e iniciar a próxima.
        await paint()
      } catch (error) {
        const photo = step + '-' + width
        const message = String(error?.stack ?? error).slice(0, 1000)
        console.error(photo, message)
        defects.push({ photo, issues: [message] })
        await page.screenshot({
          path: join(artifacts, 'falha-' + photo + '.png'),
          fullPage: true,
          timeout: 8000,
        })
      } finally {
        emptyHistory = false
      }
    }
    const capture = async (label, width) => {
      pathUnderTest = label + '-' + width
      await page.evaluate(async () => {
        await Promise.all([...document.images].map((img) => img.decode().catch(() => null)))
        window.scrollTo(0, 0)
      })
      const errors = await inspect()
      if (errors.length) defects.push({ photo: label + '-' + width, issues: errors })
      await paint()
      await page.screenshot({ path: join(artifacts, label + '-' + width + '.png'), fullPage: true })
    }
    const voice = page
      .locator('[data-screen=frase]')
      .getByRole('button', { name: /Falar em vez de escrever/i })
      .first()
    if (browser === 'webkit') {
      // Na primeira troca, segure a resposta na própria origem e observe o cancelamento
      // do guia. Nenhum erro de página é descartado.
      await page.addInitScript(() => {
        if (location.search !== '?cancelar-parte') return
        const original = window.fetch.bind(window)
        window.fetch = async (input, init) => {
          if (typeof input !== 'string' || !input.includes('/plano-telas-aliadas/parte?'))
            return original(input, init)
          try {
            return await original(input, init)
          } catch (error) {
            window.partAborted = init?.signal?.aborted && error?.name === 'AbortError'
            throw error
          }
        }
      })
      pendingPart = Promise.withResolvers()
      current = fixtures.corrido
      try {
        const request = page.waitForRequest(/\/plano-telas-aliadas\/parte\?/)
        await page.goto(
          origin + '/cursos/curso-teste/ferramentas/plano-telas-aliadas?cancelar-parte',
        )
        await request
        await page.locator('.pl-tabs button').last().click()
        await page.locator('[data-screen=historico]').waitFor()
        await page.waitForFunction(() => window.partAborted === true)
        await paint()
        assert.equal(
          await page.evaluate(() =>
            document.documentElement.style.getPropertyValue('--sz-lesson-tabs-height'),
          ),
          '',
        )
        console.log('Hoje → histórico em 1024 px: AbortError confirmado na busca da parte')
      } finally {
        pendingPart.resolve()
        pendingPart = undefined
      }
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
        await prove(screen, width, async () => {
          await open(screen)
          const photo = `${screen}-${width}`
          if (width >= 768 && browser === 'chromium')
            await page.locator('.tool-actions button').first().waitFor({ timeout: 4500 })
          if (screen === 'dias') {
            const listen = page
              .locator('.plan-main .tool-actions button')
              .filter({ hasText: /ouvir/i })
              .first()
            await listen.waitFor({ timeout: 8000 })
            const label = await listen.innerText()
            assert.match(label.trim(), /ouvir/i)
          }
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
          const issues = await inspect()
          if (screen === 'menina13' && width === 360) {
            const visible = await page.locator('.pl-message button').evaluate((el) => {
              const rect = el.getBoundingClientRect()
              return (
                rect.top >= 0 &&
                rect.bottom <= innerHeight &&
                [rect.top + 2, rect.bottom - 2].every((y) =>
                  el.contains(document.elementFromPoint(rect.left + rect.width / 2, y)),
                )
              )
            })
            assert.ok(visible, 'Mandar a mensagem está encoberto')
          }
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
        })
      }
    }

    for (const width of sizes) {
      await viewport({ width, height: width === 360 ? 640 : width < 600 ? 800 : 1000 })
      if (width === 360)
        await prove('mensagem-longa', width, async () => {
          const original = fixtures.menina13
          const draft = structuredClone(original)
          const day = draft.days.find((d) => d.date === draft.today)
          day.frase =
            'Me conta no jantar o que mais chamou sua atenção nesse vídeo e como você descobriu isso. '
              .repeat(3)
              .slice(0, 240)
          fixtures.menina13 = draft
          try {
            await open('menina13')
            await capture('mensagem-longa', width)
            const button = page.locator('.pl-message button')
            assert.ok(
              await button.evaluate((el) => {
                const r = el.getBoundingClientRect()
                return (
                  r.top >= 0 &&
                  r.bottom <= innerHeight &&
                  el.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 2))
                )
              }),
            )
          } finally {
            fixtures.menina13 = original
          }
        })
      await prove('acesso', width, async () => {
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
      })
      await prove('frase', width, async () => {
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
        await voice.waitFor({ timeout: 7800 })
        assert.equal(await page.locator('.pl-today,.pl-week,.pl-tabs').count(), 0)
        await capture('editar', width)
        await page.locator('.pl-form header button').first().click()
        await page.locator('.pl-today').waitFor({ timeout: 6500 })
        await page
          .locator('.pl-phrase')
          .getByRole('button', { name: /Mudar do meu jeito/ })
          .first()
          .click()
        await voice.waitFor({ timeout: 7800 })
        const sentence = 'Me conta no jantar de quem era o avião e como você descobriu.'
        await page.locator('.pl-form textarea').fill(sentence)
        await page.locator('.pl-form button:visible').last().click()
        await page
          .locator('.pl-phrase [data-first]')
          .filter({ hasText: sentence })
          .waitFor({ timeout: 7500 })
        await page
          .locator('.pl-notice')
          .filter({ hasText: /Guardad/ })
          .waitFor({ state: 'hidden', timeout: 4600 })
      })
      for (const [i, code] of ['yes', 'no', 'later'].entries()) {
        await prove(code, width, async () => {
          if (i > 0 || !(await page.locator('.pl-invite').count())) await open('corrido')
          await page.locator('.pl-invite .pl-story button').nth(i).click()
          assert.ok(!(await page.locator('.pl-notice').textContent({ timeout: 2000 })))
          const panel = page.locator(`[data-screen="${code}"]`)
          await panel.waitFor({ timeout: 6000 })
          if (i === 0) {
            await panel.locator('.pl-actions button').first().click()
            await panel
              .locator('textarea')
              .fill('Ele me explicou como reconheceu o avião pela asa.')
          }
          if (i === 0) {
            await panel.locator('[data-preview]').waitFor({ timeout: 12000 })
            const quote = panel.locator('[data-preview]')
            const old = await quote.textContent()
            await panel.locator('[data-topics] button[aria-pressed="false"]').first().click()
            await page.waitForFunction(
              (before) => {
                const el = document.querySelector('[data-preview]')
                return el && el.textContent !== before
              },
              old,
              { timeout: 12000 },
            )
            const changed = await quote.textContent()
            const other = panel.getByRole('button', { name: 'Outra frase', exact: true })
            await other.click({ timeout: 6000 })
            assert.notEqual(await quote.textContent(), old)
            assert.notEqual(await quote.textContent(), changed)
          }
          await capture(code, width)
          const shown =
            i === 0 ? (await panel.locator('[data-preview]').textContent()).slice(1, -1) : undefined
          const chosenDate =
            i === 0 ? await panel.locator('[data-preview]').getAttribute('data-preview') : undefined
          await panel.locator(':scope > button').last().click()
          await page.locator('.pl-invite').waitFor({ timeout: 9000 })
          // Antes da próxima navegação completa, confirme que o guia restaurado recebeu a parte.
          await page.locator('.pl-guide a[href*="#section=video-"]').waitFor({ state: 'attached' })
          if (i === 0) {
            const planned = current.days.find((d) => d.date === chosenDate)
            assert.equal(planned?.pergunta ?? planned?.frase, shown)
          }
        })
      }
      await prove('cartoes', width, async () => {
        await open('corrido')
        emptyHistory = true
        await page.locator('.pl-tabs button').last().click()
        await page.locator('[data-screen=historico]').waitFor({ timeout: 8000 })
        await capture('sem-historico', width)
        // O histórico vazio é mais curto que o histórico preenchido. Encerre a
        // navegação anterior antes de trocar os dados e recalcular a barra lateral.
        await paint()
        await page.goto('about:blank')
        await paint()
        emptyHistory = false
        await open('corrido')
        await page.locator('.pl-tabs button').last().click()
        await page.locator('[data-screen=historico]').waitFor({ timeout: 7000 })
        await capture('historico-fechado', width)
        await page.locator('.pl-cards button:enabled').first().click()
        await page.locator('.pl-all').waitFor({ timeout: 7500 })
        await capture('historico', width)
        await page.locator('.pl-cards button[aria-expanded=true]').first().click()
        await page.locator('.pl-all').waitFor({ state: 'detached', timeout: 3000 })
        await capture('usos', width)
        assert.equal(await page.locator('.pl-cards button:enabled').count(), 5)
        const suggested = page.locator('[data-screen=historico] button.pl-topic')
        assert.equal(await suggested.count(), 4)
        const topicsBefore = current.settings.topics.length
        const firstTopic = await suggested.first().textContent()
        await suggested.first().click()
        await page.waitForFunction(
          (before) =>
            document.querySelector('[data-screen=historico] button.pl-topic')?.textContent !==
              before && !!document.querySelector('[data-screen=historico] button.pl-topic:enabled'),
          firstTopic,
          { timeout: 10000 },
        )
        assert.equal(current.settings.topics.length, topicsBefore + 1)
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
      })
      await prove('pergunta-sete-dias', width, async () => {
        state.weekDue = true
        state.reflection = { child: state.active, start: { times: 0 } }
        try {
          await open('semana')
          await page.getByText('Uma pergunta rápida sobre a sua semana').waitFor()
          await page.getByText('Essa pergunta só aparece uma vez.').waitFor()
          await capture('semana-com-pergunta', width)
          const question = page
            .getByRole('heading', { name: 'Uma pergunta rápida sobre a sua semana' })
            .locator('..')
          // A captura longa duplica a barra fixa no meio do documento no celular.
          // Guarde também a tela real, no ponto da leitura, sem reposicionar as barras.
          if (width < 600)
            await question.evaluate((el) => {
              // Mantenha o título abaixo do cabeçalho e todas as opções acima das abas.
              const box = el.getBoundingClientRect()
              const top = Math.min(72, Math.max(0, innerHeight - box.height - 74))
              window.scrollBy({ top: box.top - top, behavior: 'instant' })
            })
          await paint()
          const answers = await question.getByRole('button').all()
          assert.equal(answers.length, 4)
          for (const button of answers) {
            assert.ok(
              await button.evaluate((el) => {
                const r = el.getBoundingClientRect()
                return [r.top + 4, r.bottom - 4].every((y) =>
                  el.contains(document.elementFromPoint(r.x + r.width / 2, y)),
                )
              }),
              'A barra cobre uma resposta em ' + width,
            )
          }
          await page.screenshot({ path: join(artifacts, 'pergunta-sete-dias-' + width + '.png') })
          for (const button of answers) {
            await button.evaluate((el) =>
              el.scrollIntoView({ block: 'center', behavior: 'instant' }),
            )
            await button.click({ trial: true, timeout: 5000 })
          }
          await page.getByRole('button', { name: 'Duas ou três', exact: true }).click()
          await page.getByText(/Na primeira aula, você marcou/).waitFor()
          assert.equal(state.reflection.week, 2)
          await open('semana')
          assert.equal(await page.getByText('Uma pergunta rápida sobre a sua semana').count(), 0)
        } finally {
          delete state.weekDue
          delete state.reflection
        }
      })
      await prove('editar-semana', width, async () => {
        await open('semana')
        await page.locator('.pl-week').waitFor({ timeout: 7000 })
        const weekEdit = page
          .locator('.pl-week-day .pl-edit button:visible')
          .filter({ hasText: /Mudar do meu jeito/ })
          .first()
        await weekEdit.click({ timeout: 8500 })
        await page.locator('[data-screen=frase]').waitFor()
        await voice.waitFor({ timeout: 6000 })
        assert.equal(await page.locator('.pl-today,.pl-week,.pl-tabs').count(), 0)
        await capture('editar-semana', width)
        await page
          .locator('[data-screen=frase]')
          .getByRole('button', { name: 'Voltar', exact: true })
          .click()
        await page.locator('[data-screen=frase]').waitFor({ state: 'detached' })
        await weekEdit.waitFor({ timeout: 6000 })
        assert.equal(await page.locator('.pl-week').isVisible(), true)
      })
      await prove('nova', width, async () => {
        await open('resumo')
        await page
          .locator('[data-screen=resumo] .pl-actions button')
          .filter({ hasText: /Ver a semana/ })
          .click()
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
      })
      await prove('lembrete', width, async () => {
        await open('corrido')
        await page.locator('.pl-tabs button').nth(1).click()
        await page.locator('.pl-week').waitFor({ timeout: 7000 })
        await page.locator('.pl-reminder button[aria-expanded]').first().click()
        await page.getByRole('button', { name: 'Outra hora' }).click()
        const picker = page.locator('[data-screen=lembrete]')
        await picker.locator('select').first().selectOption('18', { timeout: 6000 })
        await picker.locator('select').last().selectOption('35', { timeout: 6000 })
        await capture('lembrete', width)
        await page.getByRole('button', { name: 'Ligar o lembrete' }).click()
        await page.locator('.pl-reminder [aria-checked=true]').waitFor({ timeout: 7000 })
        await page.locator('fieldset:enabled').first().waitFor({ timeout: 7500 })
        await capture('ligado', width)
        await page.locator('.pl-reminder [role=switch]').click()
        await page.locator('.pl-reminder [aria-checked=false]').waitFor({ timeout: 7000 })
      })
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
        const issues = await inspect()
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
      await prove('confirmar', width, async () => {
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
      })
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
    const letter = await page.context().newPage()
    await letter.route('**/*', (route) => route.abort())
    try {
      for (const [kind, fields] of Object.entries(emails)) {
        const values = {
          ...fields,
          link: 'https://example.invalid/hoje',
          parar: 'https://example.invalid/parar',
        }
        const html = email.replace(/\{\{(\w+)\}\}/g, (_, key) => {
          assert.ok(Object.hasOwn(values, key), key)
          return values[key]
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
        })
        await letter.setContent(html)
        const body = await letter.locator('body').innerText()
        const signals = body.match(/Repare se/g) ?? []
        assert.equal(signals.length, kind === 'parar' ? 0 : 1)
        if (kind === 'parar') assert.ok(body.includes(fields.sinal))
        else assert.match(body, /Repare se \p{Ll}/u)
        await letter.evaluate(() => document.fonts.ready.then(() => true))
        for (const width of sizes) {
          await letter.setViewportSize({ width, height: 800 })
          assert.ok(
            await letter.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          )
          await letter.screenshot({
            path: join(artifacts, 'email-' + kind + '-' + width + '.png'),
            fullPage: true,
            timeout: 30000,
          })
        }
      }
    } finally {
      await letter.close()
    }
    if (browser === 'chromium') {
      await viewport({ width: 360, height: 640 })
      const cdp = await page.context().newCDPSession(page)
      try {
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
      } catch (error) {
        console.error('Medição da frase', error)
        throw error
      } finally {
        await cdp.detach()
      }
    }

    console.log('Medições de contraste', samples, 'mínimo', minimum)
    assert.ok(samples > 0)
    console.log(JSON.stringify(defects))
    assert.deepEqual(defects, [])
  },
)
