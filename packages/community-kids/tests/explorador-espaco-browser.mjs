import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { pecas3dDeMentira } from './fixtures/pecas-3d.mjs'

/**
 * As oficinas e o quarto do Explorador no Chromium: nada passa da largura, toda imagem existe e as
 * janelas do quarto abrem e fecham.
 * `--fotos` guarda a foto de cada tela em `.cache/fase1-familias/explorador-espaco/`; `--so=a,b`
 * confere só essas telas.
 */
const fotos = process.argv.includes('--fotos')
const so = process.argv
  .find((a) => a.startsWith('--so='))
  ?.slice(5)
  .split(',')
const TELAS = ['oficinas', 'oficinas-vazio', 'oficina-preparar', 'oficina-fim']
const LARGURAS = [1280, 768, 390]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/explorador-espaco-browser.tsx',
    artifacts: 'explorador-espaco',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    await pecas3dDeMentira(page)
    const foto = async (nome, fullPage = false) => {
      if (fotos) await page.screenshot({ path: join(artifacts, `${nome}.png`), fullPage })
    }
    const conferir = async (nome) => {
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => i.getAttribute('src')),
        amarelos: document.querySelectorAll('main .fx-botao--amarelo').length,
      }))
      assert.ok(medida.sobra <= 0, `${nome}: passa ${medida.sobra}px da largura`)
      assert.deepEqual(medida.quebradas, [], `${nome}: imagem quebrada`)
      assert.ok(medida.amarelos <= 1, `${nome}: ${medida.amarelos} botões amarelos`)
    }
    const abrir = async (tela, largura, extra = '') => {
      await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
      await page.goto(`${origin}/?tela=${tela}${extra}`)
      await page.locator('main :is(h1, h2)').first().waitFor()
      await page.waitForLoadState('networkidle')
    }
    for (const tela of TELAS) {
      if (so && !so.includes(tela)) continue
      for (const largura of LARGURAS) {
        await abrir(tela, largura)
        await conferir(`${tela}-${largura}`)
        await foto(`${tela}-${largura}`, true)
      }
    }
    const botao = (nome) => page.getByRole('button', { name: nome, exact: true })
    const janela = async (titulo, nome) => {
      await page.getByRole('dialog', { name: titulo }).waitFor()
      await page.waitForTimeout(300)
      await conferir(nome)
      await foto(nome)
    }
    // O guia só abre na primeira visita do aparelho.
    const quarto = async (largura, extra = '') => {
      await page.goto(origin)
      await page.evaluate(() => localStorage.clear())
      await abrir('quarto', largura, extra)
      await botao('Vamos lá!').waitFor()
    }
    /** Uma peça que custa moedas, na primeira leva da categoria aberta. */
    const paga = () => page.getByRole('button', { name: /moedas/ }).first()
    if (!so || so.includes('quarto')) {
      for (const largura of LARGURAS) {
        await quarto(largura)
        await janela('Monte o seu quarto!', `quarto-guia-${largura}`)
        await botao('Vamos lá!').click()
        await page.waitForTimeout(1200)
        await conferir(`quarto-${largura}`)
        await foto(`quarto-${largura}`)
        await botao('Construir').click()
        await conferir(`quarto-construir-${largura}`)
        await foto(`quarto-construir-${largura}`)
        await botao('No quarto').click()
        await conferir(`quarto-lista-${largura}`)
        await foto(`quarto-lista-${largura}`)
      }
      await page.setViewportSize({ width: 1280, height: 900 })
      const achar = page.getByRole('button', { name: /^Achar: / }).first()
      await achar.click()
      await page
        .getByRole('button', { name: /^Mexer: / })
        .first()
        .click()
      await page.getByRole('group', { name: 'Mudar de lugar' }).waitFor()
      await foto('quarto-peca')
      await botao('Pronto').click()
      await botao('Decorar').click()
      await paga().click()
      await janela('Quer esta peça?', 'quarto-comprar')
      await botao('Quero!').click()
      await page.getByText('Toque no lugar', { exact: false }).first().waitFor()
      await foto('quarto-na-mao')
      await quarto(1280, '&cenario=sem-moedas')
      await botao('Vamos lá!').click()
      await paga().click()
      await janela('Ainda não dá.', 'quarto-sem-moedas')
      for (const [cenario, titulo] of [
        ['duas-versoes', 'Seu quarto mudou em outro lugar.'],
        ['nao-guardou', 'Não guardou agora.'],
      ]) {
        await quarto(1280, `&cenario=${cenario}`)
        await botao('Vamos lá!').click()
        await botao('Clima').click()
        await page.locator('[data-quarto] li button[aria-pressed="false"]').first().click()
        await botao('Pronto').click()
        await janela(titulo, `quarto-${cenario}`)
      }
    }
  },
)
console.log('As oficinas e o quarto do Explorador conferidos no navegador.')
