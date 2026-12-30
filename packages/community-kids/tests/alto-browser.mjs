import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * O alto das páginas nas sete faixas: a ordem (Voltar, título, Ouvir, ação, números e Apoios), a
 * frase só do Construtor em diante, nada fora da tela e nenhuma palavra comum partida ao meio.
 * Só algumas: `FAIXA=inventor,faisca`.
 */
const TODAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const faixas = process.env.FAIXA ? process.env.FAIXA.split(',') : TODAS
const telas = ['inicio', 'criar', 'cheio', 'dentro', 'trilha', 'nome']

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/moldura-browser.tsx',
    artifacts: 'alto',
    async api(_pedido, _url, send) {
      return send({ count: 0 })
    },
  },
  async ({ page, origin, artifacts }) => {
    for (const faixa of faixas)
      for (const [largura, altura] of [
        [1440, 900],
        [1280, 800],
        [1024, 768],
        [834, 1112],
        [768, 1024],
        [390, 844],
        [320, 640],
      ])
        for (const tela of telas) {
          const onde = `${faixa} ${tela} ${largura}`
          await page.setViewportSize({ width: largura, height: altura })
          await page.goto(`${origin}/?faixa=${faixa}&alto=${tela}`)
          await page.waitForFunction((f) => document.documentElement.dataset.band === f, faixa)
          const alto = page.locator('.kz-cabecalho')
          await alto.waitFor()
          await page.evaluate(() => document.fonts.ready)
          const medida = await alto.evaluate((no) => {
            const caixa = (seletor) => {
              const achado = no.querySelector(seletor)
              const r = achado?.getBoundingClientRect()
              return r?.width ? { x: r.x, y: r.y, w: r.width, h: r.height } : null
            }
            // Cada palavra do título, quantas linhas ela ocupa.
            const texto = no.querySelector('h1')?.firstChild
            const partidas = [...(texto?.textContent ?? '').matchAll(/\S+/g)].filter((palavra) => {
              const trecho = document.createRange()
              trecho.setStart(texto, palavra.index)
              trecho.setEnd(texto, palavra.index + palavra[0].length)
              return new Set([...trecho.getClientRects()].map((r) => Math.round(r.y))).size > 1
            })
            return {
              rola: document.documentElement.scrollWidth > innerWidth,
              voltar: caixa('.kz-linha > .kz-quadrado'),
              titulo: caixa('h1'),
              numeros: caixa('.kz-cabecalho__numeros'),
              acao: caixa('.kz-cabecalho__lado'),
              apoios: caixa('.kz-cabecalho__apoios'),
              frase: Boolean(caixa('.kz-cabecalho__frase')),
              partidas: partidas.map(([palavra]) => palavra),
            }
          })
          assert.equal(medida.rola, false, `${onde}: a página rola de lado`)
          assert.equal(
            medida.frase,
            !['trilha', 'cheio'].includes(tela) && TODAS.indexOf(faixa) >= 2,
            `${onde}: frase`,
          )
          if (tela !== 'nome') assert.deepEqual(medida.partidas, [], `${onde}: palavra partida`)
          assert.equal(
            Boolean(medida.numeros),
            largura >= (tela === 'criar' ? 1280 : 640) &&
              ['inicio', 'criar'].includes(tela) &&
              ['explorador', 'construtor', 'inventor'].includes(faixa),
            `${onde}: números`,
          )
          // Na ordem, da esquerda para a direita. No celular estreito, com Voltar, o título ganha a própria linha.
          const { voltar, titulo, numeros, acao, apoios } = medida
          // No tablet, mais de uma ação desce junta para a linha de baixo.
          const largo = largura >= (tela === 'cheio' ? 1280 : 640)
          const linha = [
            voltar,
            largura >= 384 || !voltar ? titulo : null,
            largo ? acao : null,
            numeros,
            apoios,
          ].filter(Boolean)
          if (acao && !largo)
            assert.ok(acao.y >= apoios.y + apoios.h - 1, `${onde}: a ação não desceu`)
          for (const [i, peca] of linha.slice(1).entries())
            assert.ok(peca.x >= linha[i].x + linha[i].w - 1, `${onde}: peça ${i + 1} fora da ordem`)
          if (tela !== 'trilha') assert.ok(titulo?.w >= 40, `${onde}: o título sumiu`)
          assert.ok(apoios.h >= 44 && apoios.w >= 44, `${onde}: Apoios pequeno`)
          if (voltar) assert.ok(voltar.h >= 44 && voltar.w >= 44, `${onde}: Voltar pequeno`)
          if (voltar && faixa === 'faisca') {
            assert.deepEqual([voltar.w, voltar.h], [64, 64], onde)
            const botao = alto.locator('.kz-linha > .kz-quadrado').first()
            await page.evaluate(() => {
              document.documentElement.dataset.szLargeControls = 'true'
            })
            const maior = await botao.boundingBox()
            assert.deepEqual([maior.width, maior.height], [84, 84], onde)
            await page.evaluate(() => {
              delete document.documentElement.dataset.szLargeControls
            })
          }
          await page.screenshot({
            path: join(artifacts, `${faixa}-${tela}-${largura}.png`),
            clip: { x: 0, y: 0, width: largura, height: Math.min(altura, 420) },
          })
        }
    if (faixas.includes('explorador')) {
      await page.goto(`${origin}/?faixa=explorador&alto=inicio`)
      await page.getByRole('button', { name: 'Apoios', exact: true }).click()
      const titulo = page.locator('.kz-janela--apoios .kz-janela__titulo .kz-secao')
      await titulo.waitFor()
      await page.getByText('Para ficar mais fácil', { exact: true }).first().waitFor()
      assert.equal((await titulo.innerText()).trim(), 'Para ficar mais fácil')
      await page.evaluate(() => document.fonts.ready)
      for (const width of [320, 360, 375, 390, 412]) {
        await page.setViewportSize({ width, height: 844 })
        for (const ampliado of [false, true]) {
          await page.evaluate(async (ativo) => {
            document.documentElement.dataset.szLargeControls = String(ativo)
            // Ao mudar a largura e os botões, a consulta de contêiner ainda pode
            // medir a linha da configuração anterior até o próximo quadro.
            await new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            )
          }, ampliado)
          const linhas = await titulo.evaluate((el) =>
            Math.round(el.offsetHeight / Number.parseFloat(getComputedStyle(el).lineHeight)),
          )
          assert.ok(
            linhas > 0 && linhas <= 2,
            `Apoios em ${width}px tem ${linhas} linhas (ampliado=${ampliado})`,
          )
          if (width === 390 && !ampliado) assert.equal(linhas, 2)
        }
      }
    }
  },
)
console.log(`Alto das páginas conferido no navegador: ${faixas.join(', ')}.`)
