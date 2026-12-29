import assert from 'node:assert/strict'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/desafio-final-browser.tsx',
    artifacts: 'desafio-final',
    api: (_req, _url, send) => send({}, 404),
  },
  async ({ page, origin }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const materia of [0, 1, 2]) {
      await page.goto(`${origin}/?${materia}`)
      const mao = page.locator('.kz-abertura__mao')
      await mao.waitFor({ timeout: 12000 })
      for (const [width, height] of [
        [1366, 768],
        [1440, 900],
        [834, 1112],
        [390, 844],
        [320, 568],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height })
        const resultado = await mao.evaluate(async (el) => {
          await document.fonts.ready
          const animacoes = el.parentElement
            .getAnimations({ subtree: true })
            .filter((a) => ['kz-aponta', 'kz-chama'].includes(a.animationName))
          for (const a of animacoes) a.pause()
          const tela = document.documentElement
          const medidas = []
          // Amostra o início, os extremos e a volta sem depender do relógio da máquina.
          for (const t of [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3]) {
            for (const a of animacoes) a.currentTime = t * a.effect.getTiming().duration
            await new Promise((resolve) => requestAnimationFrame(resolve))
            const r = el.getBoundingClientRect()
            medidas.push({
              largura: tela.scrollWidth,
              altura: tela.scrollHeight,
              area: tela.clientWidth,
              x: r.x,
              base: r.bottom,
              limite: el.parentElement.getBoundingClientRect().bottom,
            })
          }
          return medidas
        })
        const onde = `${materia} ${width}x${height}`
        assert.notEqual(resultado[0].x, resultado[2].x, `${onde} sem animação`)
        for (const m of resultado) {
          assert.equal(m.largura, m.area, `${onde} rolagem lateral`)
          assert.equal(m.area, resultado[0].area, `${onde} largura oscilou`)
          assert.equal(m.altura, resultado[0].altura, `${onde} rolagem oscilou`)
          assert.ok(m.base <= m.limite + 1, `${onde} mão saiu do botão`)
        }
        const adulto = page.getByRole('button', { name: 'Para o adulto', exact: true })
        await adulto.click()
        const ficha = page.getByRole('dialog', { name: 'Para o adulto' })
        await ficha.waitFor()
        assert.equal(await ficha.locator('.kz-linhas-do-adulto > li').count(), 4, onde)
        const rosto = ficha.locator('.kz-janela__rosto')
        await rosto.waitFor({ state: 'visible' })
        const imagem = await rosto.evaluate(async (el) => {
          const antes = el.getBoundingClientRect()
          await el.decode()
          const depois = el.getBoundingClientRect()
          return {
            carregou: el.naturalWidth > 0 && el.naturalHeight > 0,
            estavel: antes.width === depois.width && antes.height === depois.height,
          }
        })
        assert.ok(imagem.carregou && imagem.estavel, onde)
        assert.ok(await rosto.isVisible(), onde)
        const largura = await ficha.evaluate((el) => {
          const r = el.getBoundingClientRect()
          return {
            centro: Math.abs(r.left + r.right - document.documentElement.clientWidth) < 3,
            excesso: el.scrollWidth - el.clientWidth,
          }
        })
        assert.ok(largura.centro && largura.excesso === 0, onde)
        await page.keyboard.press('Escape')
        await ficha.waitFor({ state: 'hidden' })
        await adulto.evaluate((el) => el.blur())
      }
      const vamos = page.getByRole('button', { name: 'Vamos!', exact: true })
      await page.keyboard.press('Tab')
      await vamos.focus()
      const foco = await vamos.evaluate((botao) => {
        const estilo = getComputedStyle(botao)
        return {
          visivel: botao.matches(':focus-visible'),
          contorno: parseFloat(estilo.outlineWidth),
          pulso: botao.getAnimations().some((a) => a.animationName === 'kz-chama'),
        }
      })
      assert.ok(foco.visivel && foco.contorno > 0 && !foco.pulso, 'O pulso escondeu o foco')
      if (materia === 0) await page.keyboard.press('Enter')
      else await vamos.click()
      assert.equal(await page.locator('#root').getAttribute('data-iniciou'), 'sim')
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(
      await page.locator('.kz-abertura__mao').evaluate((el) => el.getAnimations().length),
      0,
    )
  },
)
