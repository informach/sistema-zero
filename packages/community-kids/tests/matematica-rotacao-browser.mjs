import assert from 'node:assert/strict'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

const pasta = fileURLToPath(new URL('../public/mat-construtor/', import.meta.url))
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/matematica-rotacao-browser.mjs',
    artifacts: 'matematica-rotacao',
    api: (_pedido, _url, send) => send({}, 404),
  },
  async ({ page, origin }) => {
    await page.route('**/mat-construtor/**', (route) => {
      const arquivo = resolve(
        pasta,
        new URL(route.request().url()).pathname.split('/mat-construtor/')[1],
      )
      if (!arquivo.startsWith(pasta) || arquivo.endsWith(sep)) return route.fulfill({ status: 404 })
      return route.fulfill({ path: arquivo })
    })
    await page.goto(origin)
    const jogo = page.frameLocator('iframe')
    for (const nivel of await page.evaluate(() => window.niveis)) {
      await page.setViewportSize({ width: 390, height: 684 })
      await page.evaluate((n) => window.abrir(n), nivel)
      await jogo.locator('.kz-abertura__acao button').first().click()
      const pe = jogo.locator('.kz-pe-do-jogo')
      await pe.waitFor()
      for (const [width, height] of [
        [390, 684],
        [844, 234],
        [320, 480],
        [768, 864],
        [1200, 900],
        [390, 684],
      ]) {
        await page.setViewportSize({ width, height })
        const resultado = await pe.evaluate(async (el) => {
          await document.fonts.ready
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          )
          const aviso = document.querySelector('#maisEmbaixo button')?.getBoundingClientRect()
          const tela = document.documentElement
          return {
            flutuante: Boolean(aviso?.height),
            excesso: tela.scrollWidth - tela.clientWidth,
            sobreposicao: aviso?.height ? aviso.bottom - el.getBoundingClientRect().top : 0,
          }
        })
        const onde = `${nivel} ${width}x${height}`
        if (width < 640) assert.equal(resultado.flutuante, false, onde)
        assert.ok(resultado.excesso <= 1, `${onde} passou da largura`)
        assert.ok(resultado.sobreposicao <= 1, `${onde} o aviso Mais embaixo cobriu o pé do jogo`)
      }
      if (nivel === 'realizador-basico') {
        const abrir = jogo.getByRole('button', { name: 'Calculadora', exact: true })
        const painel = jogo.getByRole('dialog', { name: 'Calculadora' })
        await abrir.click()
        for (const [width, height] of [
          [1200, 900],
          [768, 864],
          [390, 684],
          [320, 480],
          [844, 234],
        ]) {
          await page.setViewportSize({ width, height })
          const medidas = await painel.evaluate(async (el) => {
            await new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            )
            const caixa = el.getBoundingClientRect()
            return {
              direita: Math.abs(innerWidth - caixa.right),
              excesso: el.scrollWidth - el.clientWidth,
              altura: el.scrollHeight - el.clientHeight,
              menores: [...el.querySelectorAll('button')].filter(
                (b) => b.offsetHeight < 44 || b.offsetWidth < 44,
              ).length,
            }
          })
          assert.ok(
            medidas.direita <= 1 && medidas.excesso <= 1,
            JSON.stringify({ width, medidas }),
          )
          if (height >= 480) assert.ok(medidas.altura <= 1, JSON.stringify({ width, medidas }))
          assert.equal(medidas.menores, 0)
        }
        await painel.getByRole('button', { name: 'Voltar ao jogo' }).click()
        await painel.waitFor({ state: 'hidden' })
        await page.setViewportSize({ width: 390, height: 684 })
        await abrir.click()
        await page.keyboard.press('Escape')
        await painel.waitFor({ state: 'hidden' })
        await abrir.click()
        for (const key of ['1', '8', '-', '3', 'Enter']) await page.keyboard.press(key)
        assert.equal(await painel.locator('output').textContent(), '15')
        await painel.getByRole('button', { name: 'Usar na resposta' }).click()
        assert.equal(await jogo.locator('#num').inputValue(), '15')
      }
      if (nivel === 'inventor') {
        await jogo.getByRole('button', { name: '4', exact: true }).click()
        for (const offline of [true, false]) {
          await page.context().setOffline(offline)
          try {
            await jogo.getByRole('button', { name: 'Conferir', exact: true }).click()
            await jogo.getByText('Estou conferindo.', { exact: true }).waitFor()
            await page.waitForFunction((n) => window.envios.length === n, offline ? 1 : 2)
            await page.evaluate(() => window.falhar())
            await jogo
              .getByText(
                offline
                  ? 'Estamos sem internet. A sua resposta continua aqui.'
                  : 'Não consegui guardar. Toque em Conferir de novo.',
                { exact: true },
              )
              .waitFor()
          } finally {
            await page.context().setOffline(false)
          }
        }
        assert.deepEqual(await page.evaluate(() => window.envios), ['4', '4'])
        const conferir = jogo.getByRole('button', { name: 'Conferir', exact: true })
        await conferir.click()
        await page.waitForFunction(() => window.envios.length === 3)
        await page.evaluate(() => window.quase())
        await jogo.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
        await conferir.waitFor()
        assert.deepEqual(await page.evaluate(() => window.envios), ['4', '4', '4'])
        await conferir.click()
        await page.waitForFunction(() => window.envios.length === 4)
        assert.equal(await page.evaluate(() => window.envios.at(-1)), '4')
        await page.evaluate(() => window.falhar())
        await conferir.waitFor()
      }
      // A conclusão substitui o tabuleiro. Nenhum ajuste de tamanho pode depender dele.
      await pe.evaluate(() => window.mostrarFim())
      const fim = jogo.locator('.kz-fim')
      await fim.waitFor()
      for (const [width, height] of [
        [1200, 900],
        [768, 864],
        [320, 480],
      ]) {
        await page.setViewportSize({ width, height })
        const excesso = await fim.evaluate(async () => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          )
          return document.documentElement.scrollWidth - document.documentElement.clientWidth
        })
        assert.ok(excesso <= 1, `${nivel} conclusão passou da largura em ${width}px`)
        const celular = width < 640
        const mapa = pe.getByRole('button', {
          name: celular ? 'Mapa' : 'Voltar ao mapa',
          exact: true,
        })
        const repetir = pe.getByRole('button', {
          name: celular ? 'De novo' : 'Jogar de novo',
          exact: true,
        })
        await repetir.scrollIntoViewIfNeeded()
        const posicao = (alvo) => alvo.evaluate((el) => el.getBoundingClientRect().top)
        assert.equal(await posicao(mapa), await posicao(repetir), nivel)
        const proxima = pe.getByRole('button', { name: 'Próxima parada' })
        if (celular && (await proxima.isVisible())) {
          assert.ok((await posicao(proxima)) < (await posicao(mapa)), nivel)
        }
      }
      console.log(nivel, 'conferido')
    }
  },
)
