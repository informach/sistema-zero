import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * As bibliotecas do Explorador no Chromium (proposta de 24/12/2026): a Computação nas cores da
 * plataforma e o jogo em tela cheia, a Expedição dos Números com o Começar, a Vila das Moedas aberta
 * por dentro da trilha e o simulado de Computação na tela do de Matemática. Nada passa da largura.
 * `--fotos` guarda as telas em `.cache/fase1-familias/explorador-bibliotecas/`.
 */
const fotos = process.argv.includes('--fotos')
const kids = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const daProva = (arquivo) =>
  JSON.parse(
    execFileSync('bun', ['--no-env-file', arquivo], {
      cwd: kids,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      windowsHide: true,
    }),
  )
const acervos = daProva('tests/fixtures/explorador-bibliotecas-acervos.ts')
const simulado = daProva('tests/fixtures/simulado-computacao-view.ts')
const TRILHA = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
const TELAS = [
  [1440, 900],
  [1280, 800],
  [768, 1024],
  [390, 844],
]
const TIPOS = { '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css' }

const pagina = (items) => ({ items, hasMore: false, nextCursor: null })
function api(_request, url, send) {
  if (url.pathname === '/api/prova/simulado') return send(simulado)
  if (url.pathname === '/api/bibliotecas')
    return send({
      libraries: pagina(Object.values(acervos).map((a) => a.biblioteca)),
      attempts: [],
    })
  if (url.pathname === '/api/bibliotecas/tentativas') return send([])
  const [, tipo, id] =
    /^\/api\/bibliotecas\/(acervo|acesso)\/([0-9a-f-]+)$/.exec(url.pathname) ?? []
  const acervo = Object.values(acervos).find((a) => a.biblioteca.libraryId === id)
  if (acervo && tipo === 'acesso') return send(acervo.biblioteca)
  if (acervo) {
    // Do tamanho pedido em `limit`, como o servidor.
    const limite = Number(url.searchParams.get('limit') ?? 20)
    const depois = url.searchParams.get('after')
    const inicio = depois
      ? acervo.items.findIndex((i) => i.activityId === JSON.parse(depois).id) + 1
      : 0
    const items = acervo.items.slice(inicio, inicio + limite)
    const hasMore = inicio + limite < acervo.items.length
    return send({
      items,
      hasMore,
      nextCursor: hasMore
        ? {
            kind: 'activities',
            libraryId: id,
            createdAt: '2026-12-15T00:00:00.000000Z',
            id: items.at(-1).activityId,
          }
        : null,
    })
  }
  return send({ error: { code: 'NOT_USED' } }, 404)
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/explorador-bibliotecas-browser.tsx',
    artifacts: 'explorador-bibliotecas',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api,
  },
  async ({ page, origin, artifacts }) => {
    // O servidor da prova só entrega imagens: os arquivos da Computação saem do `public/`.
    await page.route(/\/computacao-[a-z]+\//, (route) => {
      const { pathname } = new URL(route.request().url())
      const base = join(kids, 'public')
      const arquivo = resolve(base, `.${pathname}`)
      if (!arquivo.startsWith(base + sep) || !existsSync(arquivo))
        return route.fulfill({ status: 404 })
      return route.fulfill({
        contentType: TIPOS[extname(arquivo)] ?? 'application/octet-stream',
        body: readFileSync(arquivo),
      })
    })
    const foto = async (nome, largura) => {
      if (fotos) await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`) })
    }
    const conferirLargura = async (nome) => {
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
      }))
      assert.ok(medida.sobra <= 0, `${nome}: passa ${medida.sobra}px da largura`)
      assert.equal(medida.quebradas, 0, `${nome}: imagem quebrada`)
    }
    const abrir = async (query, largura, altura) => {
      await page.setViewportSize({ width: largura, height: altura })
      await page.goto(`${origin}/?${query}`)
    }
    const menu = page.locator('nav[aria-label="Menu"]')
    const mapa = (nome, trilha) =>
      `tela=mapa&biblioteca=${acervos[nome].biblioteca.libraryId}${trilha ? `&trilha=${TRILHA}` : ''}`
    const destinos = () => page.evaluate(() => globalThis.destinosDaProva)

    for (const [largura, altura] of TELAS) {
      const largo = largura >= 768
      // ── Computação: o mapa e o jogo dos três níveis ──
      for (const [nivel, nome] of [
        ['comandos', 'Vila dos Comandos'],
        ['estacao', 'Estação dos Comandos'],
        ['parque', 'Parque das Descobertas'],
      ]) {
        await abrir(mapa(nivel, true), largura, altura)
        const quadro = page.frameLocator(`iframe[title="${nome}"]`)
        await quadro.getByRole('heading', { name: nome }).waitFor()
        await conferirLargura(`${nivel}/${largura}`)
        const cores = await quadro.locator('header .brand').evaluate((el) => ({
          cartao: getComputedStyle(el).backgroundColor,
          chao: getComputedStyle(document.documentElement).backgroundColor,
        }))
        assert.deepEqual(cores, { cartao: 'rgb(12, 122, 85)', chao: 'rgb(233, 238, 246)' })
        assert.equal(await menu.isVisible(), largo)
        await foto(`${nivel}-mapa`, largura)
        await quadro.getByRole('button', { name: 'Começar' }).click()
        await quadro.locator('.stage').waitFor()
        // O menu pode sumir um quadro antes de o iframe ocupar também a altura dele.
        // Aguarde o layout real e mantenha a prova independente das quatro medidas abaixo.
        await page.waitForFunction(
          () => {
            const jogo = document.querySelector('iframe')?.getBoundingClientRect()
            return (
              document.documentElement.hasAttribute('data-faisca-tela-cheia') &&
              !document.querySelector('nav[aria-label="Menu"]')?.offsetWidth &&
              jogo &&
              Math.round(jogo.height) === window.innerHeight
            )
          },
          undefined,
          { timeout: 3_000 },
        )
        const caixa = await page.locator('iframe').boundingBox()
        assert.deepEqual(
          [
            Math.round(caixa.width),
            Math.round(caixa.height),
            Math.round(caixa.x),
            Math.round(caixa.y),
          ],
          [largura, altura, 0, 0],
          `${nivel}/${largura}: o jogo não ocupou a tela`,
        )
        await foto(`${nivel}-jogo`, largura)
        // Voltar ao mapa devolve o menu.
        await quadro.locator('.back').click()
        await quadro.getByRole('heading', { name: nome }).waitFor()
        await page.waitForFunction(
          () => !document.documentElement.hasAttribute('data-faisca-tela-cheia'),
        )
        assert.equal(await menu.isVisible(), largo)
      }

      // ── Matemática: a Expedição ──
      for (const [nome, lugar] of [
        ['expedicao', 'A Floresta dos Números'],
        ['expedicaoLonga', 'A Montanha dos Enigmas'],
      ]) {
        await abrir(mapa(nome, true), largura, altura)
        await page.getByRole('heading', { name: lugar }).waitFor()
        const comecar = page.getByRole('link', { name: /^Começar: / })
        await comecar.waitFor()
        await page.waitForTimeout(fotos ? 500 : 100)
        await conferirLargura(`${nome}/${largura}`)
        // Sem rolar a página, o botão já está na tela (ele acompanha a rolagem).
        const botao = await comecar.boundingBox()
        assert.ok(botao.y + botao.height <= altura, `${nome}/${largura}: Começar fora da tela`)
        // O alto cabe numa linha no computador; no tablet e no celular, o voltar e o nome vão antes.
        const adulto = await page.getByRole('button', { name: 'Para o adulto' }).boundingBox()
        const ouvir = await page
          .getByRole('button', { name: /^Ouvir/ })
          .first()
          .boundingBox()
        assert.ok(Math.abs(adulto.y - ouvir.y) < 12, `${nome}/${largura}: o Ouvir caiu de linha`)
        assert.match(await comecar.getAttribute('href'), new RegExp(`&de=mapa-${TRILHA}$`))
        assert.equal(
          await page.getByRole('link', { name: 'Voltar à trilha' }).getAttribute('href'),
          `/trilhas/${TRILHA}`,
        )
        await foto(nome, largura)
      }
      await page.getByRole('button', { name: 'Para o adulto' }).click()
      await page.getByText('O que cada parada treina').waitFor()
      await foto('expedicao-adulto', largura)

      // ── Educação financeira: o mesmo mapa por dentro da trilha ──
      await abrir(mapa('vila', true), largura, altura)
      await page.getByRole('button', { name: 'Voltar à trilha' }).waitFor()
      await foto('vila', largura)
      await page.getByRole('button', { name: 'Voltar à trilha' }).click()
      assert.deepEqual(await destinos(), [`/trilhas/${TRILHA}`])

      // ── O simulado de Computação ──
      await abrir('tela=ficha', largura, altura)
      await page.getByRole('heading', { name: 'Hoje é dia de simulado!' }).waitFor()
      await page.getByText('Simulado final', { exact: true }).waitFor()
      await conferirLargura(`ficha/${largura}`)
      assert.equal(await page.getByText('olimpíada').count(), 0)
      await foto('simulado-ficha', largura)
      await abrir('tela=tentativa', largura, altura)
      const alternativas = page.getByRole('group', { name: 'Alternativas' }).getByRole('button')
      await alternativas.first().waitFor()
      assert.equal(await alternativas.count(), 4)
      await alternativas.nth(2).click()
      await conferirLargura(`questao/${largura}`)
      await foto('simulado-questao', largura)
      await abrir('tela=entregue', largura, altura)
      await page.getByText('Vale treinar').waitFor()
      assert.equal(await page.getByText(/EF0\dCO/).count(), 0)
      await foto('simulado-resultado', largura)
      await page.getByRole('button', { name: 'Questão 2, vale treinar' }).click()
      await page.getByText('Como pensar:').waitFor()
      await conferirLargura(`correcao/${largura}`)
      await foto('simulado-correcao', largura)
    }
  },
)
console.log('Bibliotecas do Explorador conferidas no navegador.')
