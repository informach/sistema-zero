import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// Player, ajuda, navegação, passeio e CSS reais. Não qualifica autenticação/SQL.
const navigations = []
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/conheca-player-browser.tsx',
    artifacts: 'conheca-player',
    sessionId: '33333333-3333-4333-8333-333333333333',
    async api(request, url, send) {
      assert.equal(url.pathname, '/api/members/lessons/conheca-player/navigation')
      assert.equal(request.method, 'POST')
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = JSON.parse(raw)
      if (!body.opening) navigations.push(body)
      return send({ ok: true })
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.addInitScript(() => {
      const saved = []
      Object.assign(window, { __conhecaSaved: saved })
      window.addEventListener('qa:conheca-saved', (event) => saved.push(event.detail))
    })
    for (const band of ['faisca', 'explorador', 'realizador']) {
      for (const [width, height] of [
        [1280, 900],
        [390, 900],
        [320, 900],
        [320, 568],
      ]) {
        await page.setViewportSize({ width, height })
        await page.goto(`${origin}/?band=${band}`)
        await page.getByRole('button', { name: 'Começar', exact: true }).click()
        await assertFonts()
        const tour = page.locator('[data-sz-conheca]'),
          help = page.locator('.sz-lesson-nav-help')
        await page.waitForFunction(
          () => document.querySelector('[data-sz-conheca]')?.getAttribute('data-alvo') === 'ajuda',
        )
        const capture = async (phase) => {
          // A mudança de fase agenda a medição do alvo no quadro seguinte. Conferir o layout
          // efetivamente desenhado, sem aguardar por uma geometria específica que esconda falhas.
          await page.evaluate(
            () =>
              new Promise((resolve) => {
                requestAnimationFrame(() => requestAnimationFrame(resolve))
              }),
          )
          const { bounds, viewport, target, positioning } = await page.evaluate(() => {
            const tour = document.querySelector('[data-sz-conheca]')
            const card = document.querySelector('.sz-conheca-cartao')
            const control = document.querySelector(
              tour?.getAttribute('data-alvo') === 'proxima'
                ? '.sz-lesson-nav-next'
                : '.sz-lesson-nav-help',
            )
            const computed = card ? getComputedStyle(card) : null
            return {
              bounds: card?.getBoundingClientRect().toJSON(),
              target: control?.getBoundingClientRect().toJSON(),
              positioning: {
                inline: card?.getAttribute('style'),
                top: computed?.top,
                transform: computed?.transform,
                translate: computed?.translate,
                position: computed?.position,
                transition: computed?.transition,
                animations: card?.getAnimations().map((animation) => ({
                  state: animation.playState,
                  effect: animation.effect?.getKeyframes(),
                })),
              },
              viewport: { width: innerWidth, height: innerHeight },
            }
          })
          assert.ok(viewport)
          assert.ok(
            bounds &&
              bounds.x >= 0 &&
              bounds.y >= 0 &&
              bounds.x + bounds.width <= viewport.width &&
              bounds.y + bounds.height <= viewport.height,
            `${band}/${width}x${height}/${phase}: cartão fora da tela (${JSON.stringify(bounds)})`,
          )
          assert.ok(target)
          assert.equal(
            bounds.x < target.x + target.width &&
              bounds.x + bounds.width > target.x &&
              bounds.y < target.y + target.height &&
              bounds.y + bounds.height > target.y,
            false,
            `${band}/${viewport.width}x${viewport.height}/${phase}: cartão encobre o controle real (${JSON.stringify({ bounds, target, positioning })})`,
          )
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            true,
          )
          await page.screenshot({
            path: join(artifacts, `${band}-${width}x${height}-${phase}.png`),
            animations: 'disabled',
          })
        }
        await capture('ajuda')
        if (band === 'faisca' && width === 1280) {
          await page.setViewportSize({ width: 390, height })
          await capture('redimensionado-390')
          await page.setViewportSize({ width, height })
          await capture('redimensionado-1280')
        }
        await help.click()
        assert.equal(await help.getAttribute('aria-expanded'), 'true')
        await page.waitForFunction(
          () => document.querySelector('[data-sz-conheca]')?.getAttribute('data-fase') === 'fim',
        )
        await capture('fim')
        const saved = await page.evaluate(() => window.__conhecaSaved)
        assert.equal(saved.length, 1)
        assert.deepEqual(saved[0].answers, { conheca: 'botoes' })
        const before = navigations.length
        await page.locator('.sz-lesson-nav-next').click()
        // O cabeçalho repetido fica oculto na pele imersiva; a ação de conclusão é a entrada
        // acessível exclusiva da segunda parte, independentemente desse cabeçalho visual.
        await page.getByRole('button', { name: 'Concluir aula', exact: true }).waitFor()
        assert.equal(navigations.length, before + 1)
        assert.deepEqual(navigations.at(-1), { sectionId: 'second' })
        assert.equal(await tour.count(), 0)
        assert.equal(
          await page.getByRole('button', { name: 'Concluir aula', exact: true }).isDisabled(),
          true,
        )
      }
    }
  },
)
