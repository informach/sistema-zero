import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { medirLargura } from './fixtures/larguras.mjs'

const { state, fixtures } = JSON.parse(
  execFileSync('bun', ['--no-env-file', 'packages/familia/tests/fixtures/plano-server.ts'], {
    encoding: 'utf8',
  }),
)
const browser = process.env.PLAN_BROWSER ?? 'chromium'
let current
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
        if (cmd.operation === 'preview') current = fixtures.semana
        if (cmd.operation === 'saveWeek') current = fixtures.corrido
        return send(current)
      }
      if (url.pathname.includes('unread')) return send({ count: 0 })
      return send({ count: 0, items: [] })
    },
  },
  async ({ page, origin, artifacts }) => {
    page.on('pageerror', (error) => console.error(error.stack))
    const wide = [360, 768, 1440]
    const sizes = process.env.PLAN_MATRIX ? [320, 360, 390, 768, 1024, 1440] : wide
    const open = async (screen) => {
      current = fixtures[screen]
      await page.goto(`${origin}/cursos/curso-teste/ferramentas/plano-telas-aliadas`)
      await page.locator(`[data-screen="${screen}"]`).waitFor({ timeout: 12000 })
      await page.evaluate(() => document.fonts.ready)
    }
    for (const width of sizes) {
      const height = width === 360 ? 640 : width < 600 ? 800 : 1000
      await page.setViewportSize({ width, height })
      for (const screen of ['dias', 'semana', 'corrido', 'tempo', 'parar', 'livre']) {
        await open(screen)
        const photo = `${screen}-${width}`
        await page.evaluate(async () => {
          await Promise.all([...document.images].map((img) => img.decode().catch(() => null)))
          window.scrollTo(0, 0)
        })
        const issues = await page.evaluate(medirLargura)
        await page.evaluate(() => window.scrollTo(0, 0))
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
        // A barra fixa precisa aparecer no rodapé da captura inteira. A medida acima é sempre
        // feita na altura original do aparelho, inclusive a navegação.
        const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
        await page.setViewportSize({ width, height: Math.max(height, pageHeight) })
        await page.screenshot({ path: join(artifacts, photo + '.png'), fullPage: true })
        await page.setViewportSize({ width, height })
        if (screen === 'corrido') {
          await page.getByRole('button', { name: /Como fazer/ }).click()
          await page.getByText('Treino de hoje').first().waitFor()
          await page.screenshot({ path: join(artifacts, `como-${width}.png`), fullPage: true })
        }
      }
    }
    await page.setViewportSize({ width: 360, height: 640 })
    await open('dias')
    await page.getByRole('button', { name: /Montar a semana/ }).click()
    await page.locator('[data-screen=semana]').waitFor()
    await page.getByRole('button', { name: /Guardar a semana/ }).click()
    await page.locator('[data-screen=corrido]').waitFor()
    console.log(JSON.stringify(defects))
    assert.deepEqual(defects, [])
  },
)
