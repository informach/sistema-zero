import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// O Pinta, o Molda e o Estúdio do Família (18/12/2026): só o cabeçalho do Família (a seta
// "Voltar para Criar" e o menu das ferramentas) por cima da ferramenta original, com a barra
// dela. Uma seta só, nenhum título do Família, nenhum rodapé da moldura do lote D. Fotos em
// `.cache/familia-mesa/ferramenta-original/`.
await runFamiliaComponentBrowser(
  {
    entry: './tests/fixtures/ferramenta-original-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'ferramenta-original',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    api: async (_request, _url, send) => send({ error: { code: 'NOT_FOUND' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    for (const ferramenta of ['pinta', 'molda', 'estudio']) {
      for (const [largura, altura] of [
        [1440, 900],
        [390, 844],
      ]) {
        await page.setViewportSize({ width: largura, height: altura })
        await page.goto(`${origin}/?ferramenta=${ferramenta}`)
        const cabecalho = page.locator('header.sz-ed-top--nav')
        await cabecalho.waitFor()
        assert.equal(
          await page.locator('header.sz-ed-top').count(),
          1,
          `${ferramenta}: um cabeçalho`,
        )
        assert.equal(
          await page.locator('.sz-ed-bar, .sz-ed-foot').count(),
          0,
          `${ferramenta}: sem a moldura`,
        )
        // A ferramenta montou embaixo (a galeria ou o editor, com a barra dela).
        await page.waitForTimeout(2500)
        const voltar = page.getByRole('link', { name: /Voltar para Criar/ })
        const botoesVoltar = page.getByRole('button', { name: /Voltar para Criar/ })
        assert.equal(
          (await voltar.count()) + (await botoesVoltar.count()),
          1,
          `${ferramenta} ${largura}: uma seta só`,
        )
        const caixa = await cabecalho.boundingBox()
        assert.ok(caixa && caixa.y === 0, `${ferramenta}: o cabeçalho no topo`)
        const abaixo = await page.evaluate(() => {
          const header = document.querySelector('header.sz-ed-top--nav')
          const conteudo = header?.nextElementSibling
          return conteudo ? conteudo.getBoundingClientRect().height : 0
        })
        assert.ok(abaixo > altura / 2, `${ferramenta} ${largura}: a ferramenta ocupa o resto`)
        // Os controles com a altura de toque (18/12/2026: a regra das galerias por faixa lia o
        // `--fx-toque` do Kids, que o Família não tem, e os botões encolhiam até o texto).
        const baixos = await page.evaluate(() =>
          [...document.querySelectorAll('button, input:not([type=hidden]), select')]
            .filter((e) => e instanceof HTMLElement && e.offsetParent)
            .map((e) => [Math.round(e.getBoundingClientRect().height), e.textContent?.trim()])
            .filter(([h]) => h < 36),
        )
        assert.deepEqual(baixos, [], `${ferramenta} ${largura}: controles achatados`)
        await page.screenshot({ path: join(artifacts, `${ferramenta}-${largura}.png`) })
      }
    }
    // O editor do Pinta aberto: a barra do Pinta embaixo do cabeçalho, sem o recolhido da faixa.
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/?ferramenta=pinta`)
    await page.getByRole('button', { name: 'Criar novo' }).first().click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: join(artifacts, 'pinta-escolha-1440.png') })
  },
)
console.log('ferramenta-original: ok')
