import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * As bibliotecas do Explorador no Chromium: o mapa da plataforma nas três matérias, os jogos da
 * Computação no quadro com o menu à vista, a janela do adulto por cima do mapa e o simulado de
 * Computação. Nada passa da largura.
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
    // Enquanto a página já está interativa, o código do primeiro jogo ainda pode estar na rede.
    let reteveJogo = false
    let enviarJogo
    const jogoPendente = new Promise((resolve) => {
      enviarJogo = resolve
    })
    // O servidor da prova só entrega imagens: os arquivos da Computação saem do `public/`.
    await page.route(/\/computacao-[a-z]+\//, async (route) => {
      const { pathname } = new URL(route.request().url())
      if (
        pathname === '/computacao-explorador/jogos.js' ||
        pathname === '/computacao-mapas/v1/explorador-basico.json'
      ) {
        reteveJogo = true
        await jogoPendente
      }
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

    const paradaUm = page.locator('.kz-parada').first()
    const adulto = page.getByRole('button', { name: /^Para o adulto/ })
    /** O mapa inteiro na largura, com o nome da biblioteca, as paradas e a volta para a trilha. */
    const conferirMapa = async (onde, nome) => {
      await page.getByRole('heading', { name: nome }).waitFor()
      await paradaUm.waitFor()
      assert.match(await paradaUm.getAttribute('aria-label'), /^Parada 1, /)
      assert.equal(
        await page.getByRole('link', { name: 'Voltar para a trilha' }).getAttribute('href'),
        `/trilhas/${TRILHA}`,
      )
      await conferirLargura(onde)
    }

    for (const [largura, altura] of TELAS) {
      const largo = largura >= 1024
      // ── Computação: o mapa e o jogo dos três níveis ──
      for (const [nivel, nome] of [
        ['comandos', 'Vila dos Comandos'],
        ['estacao', 'Estação dos Comandos'],
        ['parque', 'Parque das Descobertas'],
      ]) {
        const onde = `${nivel}/${largura}`
        const antecipar = nivel === 'comandos' && largura === 1440
        await abrir(mapa(nivel, true) + (antecipar ? '&antecipar' : ''), largura, altura)
        await conferirMapa(onde, nome)
        assert.equal(await menu.isVisible(), largo)
        await foto(`${nivel}-mapa`, largura)

        await paradaUm.click()
        if (antecipar) {
          await page.locator('.kz-jogo-pendente').waitFor()
          assert.ok(reteveJogo, 'o primeiro toque deve chegar durante a carga do jogo')
          enviarJogo()
        }
        const quadro = page.locator('iframe.kz-quadro-do-jogo')
        const jogo = page.frameLocator('iframe.kz-quadro-do-jogo')
        const volta = jogo.getByRole('button', { name: /^Voltar ao mapa/ })
        await volta.waitFor()
        // O jogo ocupa o que o menu, o alto e a barra de baixo deixam: nada fica por cima dele.
        const caixa = await quadro.boundingBox()
        const livre = await page.evaluate(() => {
          const lado = document.querySelector('nav')?.offsetWidth ?? 0
          const topo = document.querySelector('[data-topo]')?.offsetHeight ?? 0
          const barra = document.querySelector('[data-barra]')?.offsetHeight ?? 0
          return { x: lado, y: topo, width: innerWidth - lado, height: innerHeight - topo - barra }
        })
        assert.deepEqual(
          Object.fromEntries(Object.keys(livre).map((k) => [k, Math.round(caixa[k])])),
          livre,
          `${onde}: o jogo não ocupou o espaço livre`,
        )
        assert.equal(await menu.isVisible(), largo)
        assert.equal(await paradaUm.count(), 0, `${onde}: o mapa ficou junto do jogo`)
        const sobra = await jogo.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth)
        assert.ok(sobra <= 0, `${onde}: o jogo passa ${sobra}px da largura`)
        await foto(`${nivel}-jogo`, largura)
        if (largura === 390) {
          // A barra do celular não pode cobrir o final do quadro após a rotação.
          await page.setViewportSize({ width: 844, height: 390 })
          const alturaLivre = await quadro.evaluate((el) => {
            const fim = document.querySelector('[data-barra]').getBoundingClientRect().top
            return fim - el.getBoundingClientRect().bottom
          })
          assert.ok(Math.abs(alturaLivre) <= 1, `${onde}: quadro fora da área útil ao girar`)
          await page.setViewportSize({ width: largura, height: altura })
        }

        const orientacao = jogo.getByRole('button', { name: 'Para o adulto', exact: true })
        await orientacao.click()
        const painel = jogo.getByRole('dialog', { name: 'Para o adulto' })
        await painel.waitFor()
        // O diálogo fica visível no iframe antes que a mensagem chegue ao Kids.
        // Medir só depois que a página também cobrir a navegação e ampliar o quadro.
        const cobertura = page.locator('.kz-atras-da-janela')
        await cobertura.waitFor()
        // O véu já está no DOM quando o documento do jogo ainda mede a altura
        // entre as barras. Espere o resize dentro do iframe antes de medir a ficha.
        if (!largo) {
          const frame = await (await quadro.elementHandle()).contentFrame()
          assert.ok(frame, onde)
          await frame.waitForFunction((h) => innerHeight === h, altura, { timeout: 5000 })
        }
        const ficha = await painel.boundingBox()
        assert.equal(Math.round(ficha.x + ficha.width), largura, onde)
        assert.equal(Math.round(ficha.y + ficha.height), altura, onde)
        if (largura < 640) assert.ok(ficha.y > 0 && ficha.x === 0, onde)
        else assert.equal(ficha.width, 540, onde)
        await page.keyboard.press('Escape')
        await painel.waitFor({ state: 'hidden' })
        await page.waitForFunction(() => !document.querySelector('.kz-atras-da-janela'))
        assert.deepEqual(await quadro.boundingBox(), caixa, onde)
        assert.ok(await orientacao.evaluate((botao) => botao === document.activeElement), onde)
        // No meio do jogo, sair pergunta antes: a janela escurece também o menu.
        await volta.click()
        await jogo.getByRole('dialog', { name: 'Quer parar agora?' }).waitFor()
        await cobertura.waitFor()
        assert.equal(await cobertura.count(), 1)
        await jogo.getByRole('button', { name: 'Parar' }).click()
        await paradaUm.waitFor()
        // A janela do adulto é do jogo e abre por cima do mapa, com a página inteira escurecida.
        await adulto.click()
        const janela = jogo.getByRole('dialog')
        await janela.waitFor()
        const porCima = await quadro.boundingBox()
        assert.deepEqual([porCima.width, porCima.height], [largura, altura])
        await foto(`${nivel}-adulto`, largura)
        await page.waitForFunction(() =>
          document.activeElement?.matches('iframe.kz-quadro-do-jogo'),
        )
        await page.keyboard.press('Escape')
        await janela.waitFor({ state: 'hidden' })
        await page.waitForFunction(() => !document.querySelector('[inert] .kz-parada'))
        assert.ok(await adulto.evaluate((el) => el === document.activeElement), onde)
        await paradaUm.click({ trial: true })
      }

      // ── Matemática e Educação financeira: o mesmo mapa, com os jogos da plataforma ──
      for (const [qual, nome] of [
        ['expedicao', 'A Floresta dos Números'],
        ['expedicaoLonga', 'A Montanha dos Enigmas'],
        ['vila', 'O Dia da Feira'],
      ]) {
        await abrir(mapa(qual, true), largura, altura)
        await conferirMapa(`${qual}/${largura}`, nome)
        assert.match(await paradaUm.getAttribute('href'), new RegExp(`&de=mapa-${TRILHA}$`))
        await foto(qual, largura)
      }
      await adulto.click()
      await page.getByRole('dialog').waitFor()
      await conferirLargura(`vila-adulto/${largura}`)
      await foto('vila-adulto', largura)

      // ── O simulado de Computação ──
      await abrir('tela=ficha', largura, altura)
      await page.getByRole('heading', { name: 'Simulado final' }).waitFor()
      await page.getByText('Hoje é dia de simulado!').waitFor()
      await conferirLargura(`ficha/${largura}`)
      assert.equal(await page.getByText('olimpíada').count(), 0)
      await foto('simulado-ficha', largura)
      await abrir('tela=tentativa', largura, altura)
      const alternativas = page.getByRole('group', { name: 'Alternativas' }).getByRole('button')
      await alternativas.first().waitFor()
      assert.equal(await alternativas.count(), 4)
      await alternativas.nth(2).click()
      await conferirLargura(`questao/${largura}`)
      const pe = page.locator('.kz-pe-do-jogo')
      const visivel = await pe.evaluate((el) => {
        const { top, bottom } = el.getBoundingClientRect()
        const barra = document.querySelector('[data-barra]').getBoundingClientRect()
        return top >= 0 && bottom <= (barra.height ? barra.top : innerHeight) + 1
      })
      assert.ok(visivel, `questão/${largura}: pé da prova fora da área útil`)
      await foto('simulado-questao', largura)
      await abrir('tela=entregue', largura, altura)
      await page.getByRole('heading', { name: 'Vale treinar' }).waitFor()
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
