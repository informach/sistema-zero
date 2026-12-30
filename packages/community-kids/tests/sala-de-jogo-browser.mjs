import assert from 'node:assert/strict'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

const faixas = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const tamanhos = [
  [1440, 900],
  [834, 1112],
  [390, 844],
  [320, 568],
  [667, 375],
]
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/sala-de-jogo-browser.tsx',
    artifacts: 'sala-de-jogo',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, _url, send) => send({}, 404),
  },
  async ({ page, origin, assertFonts }) => {
    await page.goto(origin)
    const botao = (name) => page.getByRole('button', { name, exact: true })
    const chave = page.getByRole('switch', { name: 'Mostrar as reações dos outros' })
    await botao('Estou pronto').waitFor()
    await assertFonts()
    for (const jogando of [false, true]) {
      if (jogando) await botao('Estou pronto').click()
      for (const faixa of faixas) {
        await page.evaluate((f) => {
          document.documentElement.dataset.band = f
        }, faixa)
        for (const [width, height] of tamanhos) {
          await page.setViewportSize({ width, height })
          // O tamanho da janela muda antes de a grade terminar a rotação.
          // Aguarde o layout na nova largura. Um estouro persistente reprova a tela.
          await page.evaluate(async () => {
            await document.fonts.ready
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
          })
          const onde = [faixa, width, jogando ? 'partida' : 'espera'].join('/')
          // A rotação pode ajustar a rolagem. Compare os dois botões no mesmo quadro.
          const topo = await page
            .locator('header button')
            .evaluateAll((botoes) => botoes.map((b) => b.getBoundingClientRect().toJSON()))
          const [ajuda, sair] = topo
          assert.ok(
            ajuda &&
              sair &&
              ajuda.y === sair.y &&
              ajuda.right <= sair.left &&
              ajuda.height >= 44 &&
              sair.height >= 44 &&
              sair.right <= width,
            `${onde} ${JSON.stringify(topo)}`,
          )
          await page.waitForFunction(
            (alvo) => innerWidth === alvo && document.documentElement.scrollWidth <= alvo,
            width,
            { timeout: 1500 },
          )
          const nome = page
            .getByText('PinguimDaFloresta', { exact: true })
            .filter({ visible: true })
          assert.ok(
            await nome.evaluate(
              (e) =>
                e.scrollWidth <= e.clientWidth &&
                e.getBoundingClientRect().width <= e.closest('li').clientWidth,
            ),
            onde,
          )
          if (!jogando) continue
          const caixa = await chave.boundingBox()
          assert.ok(caixa && caixa.width >= 44 && caixa.height >= 44, onde)
          await chave.click({ position: { x: 8, y: 8 } })
          assert.equal(await chave.getAttribute('aria-checked'), 'false', onde)
          await chave.press('Space')
          assert.equal(await chave.getAttribute('aria-checked'), 'true', onde)
        }
      }
    }

    // A janela de espera precisa permitir cancelar mesmo com o celular deitado.
    for (const pedido of ['esperando-responsavel', 'esperando-sala', 'nao-deu']) {
      await page.goto(origin + '/?pedido=' + pedido)
      const janela = page.getByRole('dialog')
      await janela.waitFor()
      await assertFonts()
      for (const faixa of faixas) {
        await page.evaluate((valor) => {
          document.documentElement.dataset.band = valor
          document.getElementById('root').removeAttribute('data-acionado')
        }, faixa)
        for (const [width, height] of [
          [320, 568],
          [568, 320],
          [834, 1112],
          [1440, 900],
        ]) {
          await page.setViewportSize({ width, height })
          const onde = [pedido, faixa, width].join('/')
          await janela.getByRole('button').click({ timeout: 3000 })
          const caixa = await janela.boundingBox()
          assert.ok(
            caixa &&
              caixa.y >= 0 &&
              caixa.x >= 0 &&
              caixa.y + caixa.height <= height &&
              caixa.x + caixa.width <= width,
            onde,
          )
          assert.equal(await page.locator('#root').getAttribute('data-acionado'), 'sim', onde)
          await page.locator('#root').evaluate((el) => el.removeAttribute('data-acionado'))
        }
      }
    }

    await page.goto(origin + '/?pedido=convite')
    const convite = page.getByRole('region', { name: 'Convite' })
    await convite.waitFor()
    for (const [width, height] of [
      [320, 568],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.mouse.move(width / 2, height / 2)
      await page.mouse.wheel(0, 1200)
      await page.waitForFunction(() => window.scrollY > 0, undefined, { timeout: 2000 })
      assert.ok(await convite.evaluate((el) => el.scrollHeight <= el.clientHeight + 1))
      await page.waitForFunction(
        () =>
          document.querySelector('a[href="#voltar"]').getBoundingClientRect().bottom <= innerHeight,
        undefined,
        { timeout: 2000 },
      )
    }
  },
)
