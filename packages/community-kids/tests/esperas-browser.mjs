import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { comApoiosAmpliados } from './fixtures/medir-apoios.mjs'

/**
 * As esperas, as demoras e as falhas das sete faixas no Chromium (24/12/2026): a cena aparece, as
 * imagens existem, nada passa da largura da tela e o movimento respeita a escolha da pessoa.
 * `--fotos` guarda também a foto de cada tela em `.cache/fase1-familias/esperas/`.
 */
const fotos = process.argv.includes('--fotos')
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const TELAS = [
  'retomar',
  'retomar-falha',
  'chegando',
  'chegando-dentro',
  'atividade',
  'falha',
  'falha-ferramenta',
]
const MOMENTOS = [
  'mapa',
  'jogo',
  'estudio',
  'pinta',
  'molda',
  'pensa',
  'sonora',
  'livro',
  'personagem',
  'quarto',
  'oficina',
  'pecas',
  'listas',
]
const LARGURAS = [1280, 768, 390]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/esperas-browser.tsx',
    artifacts: 'esperas',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    const abrir = async (band, tela, largura, extra = '') => {
      await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
      await page.goto(`${origin}/?band=${band}&tela=${tela}${extra}`)
      await page.locator('[data-espera], [role="alert"]').first().waitFor()
      // A espera aparece depois de 0,4 s.
      await page.waitForTimeout(fotos ? 1900 : 700)
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
        visivel: getComputedStyle(document.querySelector('[data-espera], [role="alert"]')).opacity,
        mexendo:
          document.querySelectorAll('animate, animateMotion, animateTransform').length +
          document.getAnimations().filter(({ playState }) => playState === 'running').length,
      }))
      assert.ok(medida.sobra <= 0, `${band}/${tela}/${largura}: passa ${medida.sobra}px da largura`)
      assert.equal(medida.quebradas, 0, `${band}/${tela}: imagem quebrada`)
      assert.equal(medida.visivel, '1', `${band}/${tela}: a espera não apareceu`)
      if (fotos)
        await page.screenshot({
          path: join(artifacts, `${tela}-${band}-${largura}${extra.replace(/\W+/g, '-')}.png`),
        })
      return medida
    }
    // Na retomada, o rodapé desativado não deve tapar a leitura nem as saídas da falha.
    const conferirRodape = async (faixa, estado) => {
      // Na rotação o texto pode mudar de linha entre duas chamadas ao navegador.
      // Compare as bordas na mesma leitura de layout, com os apoios ainda ativos.
      const espaco = await page.locator('.kz-retomada').evaluate((tela) => {
        const conteudo = tela.querySelector(':scope > :nth-child(2)')
        const barra = tela.querySelector('.sz-lesson-nav-immersive')
        return barra.getBoundingClientRect().top - conteudo.getBoundingClientRect().bottom
      })
      const { width, height } = page.viewportSize()
      assert.ok(
        espaco >= -0.5,
        `${faixa}/${estado}/${width}x${height}: a barra cobre a retomada da aula`,
      )
    }
    // O navegador da prova pede menos movimento: nenhuma animação é desenhada.
    assert.equal((await abrir('explorador', 'retomar', 1280)).mexendo, 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.ok((await abrir('explorador', 'retomar', 1280)).mexendo > 0)
    for (const band of FAIXAS)
      for (const tela of TELAS) for (const largura of LARGURAS) await abrir(band, tela, largura)
    for (const faixa of FAIXAS) {
      for (const estado of ['retomar', 'retomar-falha', 'chegando-aula']) {
        await abrir(faixa, estado, 320)
        await comApoiosAmpliados(page, async () => {
          for (const [width, height] of [
            [320, 568],
            [390, 844],
            [667, 375],
          ]) {
            await page.setViewportSize({ width, height })
            await conferirRodape(faixa, estado)
          }
        })
      }
    }
    for (const tela of MOMENTOS)
      for (const largura of [1280, 390]) await abrir('explorador', tela, largura)
    for (const tela of ['estudio', 'mapa', 'jogo'])
      for (const largura of [1280, 390]) await abrir('arquiteto', tela, largura)
    for (const tela of ['estudio', 'pecas', 'livro'])
      await abrir('explorador', tela, 768, '&lugar=parte')
    await abrir('construtor', 'jogo', 1280, '&capa')
    await abrir('faisca', 'chegando-aula', 1280)
    // A demora: 8 segundos depois, a saída da faixa e a leitura continuando por trás.
    await abrir('explorador', 'retomar', 1280)
    await page.locator('[data-espera="demorando"]').waitFor({ timeout: 15_000 })
    await page.getByRole('button', { name: 'Chamar um adulto' }).waitFor()
    if (fotos) await page.screenshot({ path: join(artifacts, 'demora-explorador-1280.png') })
    await abrir('inventor', 'atividade', 1280)
    await page.locator('[data-espera="demorando"]').waitFor({ timeout: 15_000 })
    await page.getByRole('button', { name: 'Voltar', exact: true }).waitFor()
    if (fotos) await page.screenshot({ path: join(artifacts, 'demora-inventor-1280.png') })
  },
)
console.log('Esperas das sete faixas conferidas no navegador.')
