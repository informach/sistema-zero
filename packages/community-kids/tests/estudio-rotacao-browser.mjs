import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/estudio-rotacao-browser.tsx',
    artifacts: 'estudio-rotacao',
    sessionId: '66666666-6666-4666-8666-666666666666',
    api(request, url, send) {
      if (url.pathname === '/api/members/preferences' && request.method === 'GET')
        return send({ palette: null, creatorTools: { version: 1, tools: {} } })
      return send({}, 404)
    },
  },
  async ({ page, origin }) => {
    // O servidor da prova serve o CSS, mas não os efeitos sonoros do Blockly.
    for (const som of ['click', 'delete', 'disconnect']) {
      const path = fileURLToPath(
        new URL(`../../studio/node_modules/blockly/media/${som}.mp3`, import.meta.url),
      )
      await page.route(`**/${som}.mp3`, (route) => route.fulfill({ path }))
    }
    await page.setViewportSize({ width: 820, height: 900 })
    await page.goto(origin)
    const aviso = page.getByText('Deite o tablet', { exact: true })
    await aviso.waitFor()
    for (const [width, height] of [
      [1180, 820],
      [390, 844],
      [320, 640],
      [834, 1194],
    ]) {
      await page.setViewportSize({ width, height })
      await aviso.waitFor({ state: width === 834 ? 'visible' : 'hidden' })
      if (width === 834) continue
      if (width < 600) await page.getByText('Jogo', { exact: true }).first().click()
      for (const nome of ['Personagens', 'Cenários']) {
        const titulo = page.getByRole('button', { name: `Ouvir: ${nome}`, exact: true })
        await titulo.scrollIntoViewIfNeeded()
        const caixa = await titulo.boundingBox()
        assert.ok(
          caixa &&
            caixa.height >= 44 &&
            caixa.width >= 44 &&
            caixa.x >= 0 &&
            caixa.x + caixa.width <= width + 1,
          `${nome} em ${width}px`,
        )
      }
      if (width < 600) await page.getByText('Blocos', { exact: true }).first().click()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    }

    // A moldura e o cartão da aula deixam menos espaço que a janela.
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/?aula`)
    const mesa = page.locator('.kz-estudio-na-aula')
    const barra = mesa.locator('.kz-editor .kz-barra').first()
    await barra.getByRole('button', { name: 'Ouvir orientação' }).waitFor()
    await barra.getByRole('button', { name: 'Desfazer', exact: true }).waitFor()
    await barra.locator('button.kz-editor__nome').waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const largura of [390, 352, 320, 304, 284, 252, 236]) {
      await mesa.evaluate((e, w) => {
        e.style.width = `${w}px`
      }, largura)
      // Aguarde a mudança de tamanho e a transição dos botões da barra.
      await page
        .waitForFunction(
          (w) => {
            const e = document.querySelector('.kz-estudio-na-aula .kz-editor .kz-barra')
            if (!e || e.clientWidth !== w) return false
            const { left, right } = e.getBoundingClientRect()
            const alvos = Array.from(e.querySelectorAll('button'), (b) => b.getBoundingClientRect())
              .filter((a) => a.width > 0)
              .sort((a, b) => a.left - b.left)
            return (
              alvos.length >= 5 &&
              alvos.every(
                (a, i) =>
                  a.width >= 44 &&
                  a.height >= 44 &&
                  a.right <= right &&
                  a.left >= (alvos[i - 1]?.right ?? left),
              )
            )
          },
          largura,
          { timeout: 3500 },
        )
        .catch((cause) => {
          throw new Error(`Área de toque insuficiente na barra de ${largura} px`, { cause })
        })
    }
  },
)
