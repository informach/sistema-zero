import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Aprender da Mesa da família (lote 4: Bibliotecas, Oficinas, Certificados e Seu percurso), com o
// CSS e as fontes reais, a 1440 e a 390 px. Confere os blocos de cada prancha (chips da criança,
// "Incluída no acesso atual", a tabela com "Para Theo", a ficha com o guia; o próximo encontro com
// "A sala abre 15 minutos antes" e "Você esteve"; a lista e a prévia do certificado; a semana, "Onde
// parei", a ideia marcada como feita e o ranking desligado de saída), as cinco abas de Aprender, a
// letra de no mínimo 15 px, os alvos de 44 px e a página sem rolagem para o lado. As fotos ficam em
// `.cache/familia-mesa/aprender/`, ao lado das fotos das pranchas abertas no mesmo navegador.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIB_MAT = '33333333-aaaa-4333-8333-333333333331'
const LIB_FIN = '33333333-aaaa-4333-8333-333333333332'
const REVISION = '55555555-aaaa-4555-8555-555555555555'
const VARIANT = '66666666-aaaa-4666-8666-666666666661'
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const atividade = (n, title, progress) => ({
  activityId: `44444444-aaaa-4444-8444-${String(n).padStart(12, '0')}`,
  revisionId: REVISION,
  number: n,
  title,
  publishedAt: '2026-12-01T12:00:00.000Z',
  variants: [{ id: VARIANT, title: 'Completar a regra' }],
  levels: { from: n > 2 ? 2 : 1, to: n > 2 ? 2 : 1 },
  ageBand: 'explorador',
  learningArea: 'matematica',
  suggestedAges: { from: 7, to: 8 },
  learnerProgress: progress,
})
const ATIVIDADES = [
  atividade(1, 'Contar de dois em dois', 'not_started'),
  atividade(2, 'O jogo dos múltiplos', 'completed'),
  atividade(3, 'Moedas do mercadinho', 'in_progress'),
  atividade(4, 'Labirinto dos números', 'not_started'),
]
const sugestao = {
  suggestionId: '77777777-aaaa-4777-8777-777777777771',
  profileId: THEO,
  libraryId: LIB_MAT,
  activityId: ATIVIDADES[0].activityId,
  revisionId: REVISION,
  variantId: null,
  activityTitle: 'Contar de dois em dois',
  state: 'open',
  progress: 'not_started',
  mine: true,
  suggestedAt: '2026-12-12T12:00:00Z',
}
const guia = {
  libraryId: LIB_MAT,
  activityId: ATIVIDADES[0].activityId,
  revisionId: REVISION,
  title: 'Contar de dois em dois',
  description: '',
  objectives: ['Contar de dois em dois até 20 sem pular número.'],
  criteria: [],
  curricularReferences: [],
  record: null,
  startingInstructions: 'Mostre a primeira fase e deixe a criança escolher o personagem.',
  playtestProcedure: ['Jogue junto uma rodada e peça para a criança explicar a regra.'],
  hasHomeGuideDocument: false,
  homeGuidance: [
    'Pergunte o que acontece quando o personagem pula duas casas.',
    'Deixe errar e tentar de novo, sem dar a resposta.',
  ],
  variants: [],
}
const demo = (n, libraryId, title, dias) => ({
  demoId: `88888888-aaaa-4888-8888-${String(n).padStart(12, '0')}`,
  libraryId,
  activityId: ATIVIDADES[0].activityId,
  revisionId: REVISION,
  variantId: VARIANT,
  title,
  createdAt: new Date(Date.now() - dias * 86_400_000).toISOString().replace('Z', '000Z'),
  originState: 'recorded',
})

/** A página não rola para o lado; se rolar, diz quem passou da janela. */
async function semRolagemLateral(page, onde) {
  const { cabe, largura, quem } = await page.evaluate(() => {
    const janela = window.innerWidth
    const quem = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.right > janela + 1 && quem.length < 5) {
        let pai = el.parentElement
        let rola = false
        while (pai) {
          const style = getComputedStyle(pai)
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') rola = true
          pai = pai.parentElement
        }
        if (!rola) quem.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120))
      }
    }
    return {
      cabe: document.documentElement.scrollWidth <= janela,
      largura: document.documentElement.scrollWidth,
      quem,
    }
  })
  assert.equal(cabe, true, `${onde}: a página rola para o lado (${largura}px): ${quem.join(' | ')}`)
}

/** Nenhum alvo de toque menor que 44 px de altura (botões e links fora do texto corrido). */
async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.sz-btn, main a.sz-btn-outline, main a.sz-filtro, main input, main [role="switch"]',
      ),
    ]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        return rect.height < 43.5
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.ariaLabel || '').trim()}"`)
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra abaixo de 15 px no conteúdo (`main`), fora das peças da moldura que são menores por
 * desenho: `sz-tag`, `sz-kicker` e o título das colunas da `sz-tabela`.
 */
async function letraMinima(page, onde) {
  const pequenas = await page.evaluate(() => {
    const fora = (el) =>
      el.closest('.sz-tag, .sz-kicker, .sz-tabela th, .sr-only, [aria-hidden="true"]')
    const achadas = []
    const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const texto = walker.currentNode
      const el = texto.parentElement
      if (!el || !texto.textContent.trim() || fora(el)) continue
      const rect = el.getBoundingClientRect()
      if (!rect.width) continue
      const tamanho = Number.parseFloat(getComputedStyle(el).fontSize)
      if (tamanho < 14.9) achadas.push(`${tamanho}px "${texto.textContent.trim().slice(0, 40)}"`)
    }
    return achadas.slice(0, 5)
  })
  assert.deepEqual(pequenas, [], `${onde}: letra menor que 15 px`)
}

const TELAS_DA_PROVA = [
  ['bibliotecas', '/aprender/bibliotecas', 'Bibliotecas de atividades'],
  ['oficinas', '/aprender/oficinas', 'Oficinas ao vivo'],
  ['oficinas-vazio', '/aprender/oficinas?variacao=vazio', 'Oficinas ao vivo'],
  ['oficinas-falha', '/aprender/oficinas?variacao=falha', 'Oficinas ao vivo'],
  ['certificados', '/aprender/certificados', 'Meus certificados'],
  ['percurso', '/aprender/percurso', 'Seu percurso'],
  ['percurso-falha', '/aprender/percurso?variacao=falha', 'Seu percurso'],
]

const escritas = []
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-aprender-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'aprender',
    sessionId: MARIANA,
    async api(request, url, send) {
      const caminho = url.pathname
      if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
      if (caminho.includes('unread')) return send({ count: 1 })
      // Bibliotecas.
      const base = `/api/familia/children/${THEO}/bibliotecas`
      if (caminho === `/api/familia/children/${THEO}/dashboard`)
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      if (caminho === `${base}/demonstracoes`)
        return send({
          items: [
            demo(1, LIB_MAT, 'O jogo dos múltiplos', 1),
            demo(2, LIB_FIN, 'Mesada em moedas', 11),
          ],
          nextCursor: null,
          hasMore: false,
        })
      if (caminho === `${base}/sugestoes`) {
        if (request.method === 'POST') {
          escritas.push(caminho)
          return send(sugestao)
        }
        return send({ suggestions: [sugestao], nextCursor: null, hasMore: false })
      }
      if (caminho.endsWith('/guia')) return send(guia)
      if (caminho === base && url.searchParams.has('libraryId'))
        return send({
          kind: 'activities',
          libraryId: url.searchParams.get('libraryId'),
          access: 'included',
          page: { items: ATIVIDADES, nextCursor: null, hasMore: false },
        })
      if (caminho === base)
        return send({
          kind: 'libraries',
          page: {
            items: [
              {
                libraryId: LIB_MAT,
                title: 'Matemática olímpica',
                description: '',
                access: 'included',
              },
              {
                libraryId: LIB_FIN,
                title: 'Educação financeira',
                description: '',
                access: 'included',
              },
              {
                libraryId: '33333333-aaaa-4333-8333-333333333333',
                title: 'Lógica com blocos',
                description: '',
                access: 'standalone',
              },
            ],
            nextCursor: null,
            hasMore: false,
          },
        })
      // Seu percurso: a escolha do ranking (quem nunca escolheu não aparece) e a ideia feita.
      if (caminho === '/api/members/preferences') {
        if (request.method === 'PUT') {
          escritas.push(caminho)
          return send({ ok: true })
        }
        return send({ platform: null, leagueVisibility: { selfOnly: true, chosen: false } })
      }
      if (caminho.endsWith('/next-step/idea') && request.method === 'PATCH') {
        escritas.push(caminho)
        return send({ nextStep: null })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const fromShell = createRequire(new URL('../../member-shell/package.json', import.meta.url))
    const { PDFDocument, rgb } = fromShell('@cantoo/pdf-lib')
    await page.route('**/pdfjs-dist/build/pdf.worker.min.mjs', (route) =>
      route.fulfill({
        path: fromShell.resolve('pdfjs-dist/build/pdf.worker.min.mjs'),
        contentType: 'text/javascript',
      }),
    )
    let failOnce = true
    await page.route('**/api/certificates/*/download', async (route) => {
      assert.equal(route.request().method(), 'GET')
      const second = route.request().url().endsWith('000000000002/download')
      if (second && failOnce) {
        failOnce = false
        return route.fulfill({ status: 503 })
      }
      const pdf = await PDFDocument.create()
      pdf.addPage([420, 300]).drawRectangle({
        x: 100,
        y: 100,
        width: 220,
        height: 100,
        color: second ? rgb(0, 0, 1) : rgb(1, 0, 0),
      })
      return route.fulfill({ contentType: 'application/pdf', body: Buffer.from(await pdf.save()) })
    })
    let fontes = false
    for (const [nome, caminho, titulo] of TELAS_DA_PROVA) {
      for (const largura of [1440, 390]) {
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: titulo }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')
        // As cinco abas de Aprender, com a atual marcada.
        const abas = main.getByRole('navigation', { name: 'Aprender' })
        assert.equal(await abas.getByRole('link').count(), 5, `${onde}: as cinco abas`)
        assert.equal(
          await abas.locator('[aria-current="page"]').count(),
          1,
          `${onde}: a aba atual marcada`,
        )

        if (nome === 'bibliotecas') {
          const chips = main.getByRole('navigation', { name: 'Escolher a criança' })
          assert.equal(
            await chips.getByRole('link', { name: 'Theo' }).getAttribute('aria-current'),
            'page',
          )
          await chips.getByRole('link', { name: 'Sofia' }).waitFor()
          await main.getByText('Incluída no acesso atual').first().waitFor()
          assert.equal(await main.getByText('Incluída no acesso atual').count(), 2)
          assert.equal(await main.getByText('Avulsa', { exact: true }).count(), 0)
          await main.getByRole('heading', { name: /^Matemática olímpica/ }).waitFor()
          await main.getByRole('button', { name: 'Moedas do mercadinho' }).waitFor()
          await main.getByText('Já fez', { exact: true }).waitFor()
          await main.getByText('Em andamento', { exact: true }).waitFor()
          await main.getByText('Sugerida', { exact: true }).waitFor()
          await main.getByRole('heading', { name: 'Meus experimentos' }).waitFor()
          await main.getByRole('link', { name: 'Abrir o experimento Mesada em moedas' }).waitFor()
          if (largura === 1440) {
            // A ficha já abre ao lado, com a primeira atividade e o guia.
            await main.getByRole('heading', { name: 'Guia de mediação' }).waitFor()
            await main.getByText('Deixe errar e tentar de novo, sem dar a resposta.').waitFor()
            await main.getByRole('link', { name: 'Experimentar como adulto' }).waitFor()
            await main.getByText('Matemática olímpica · incluída').waitFor()
          } else {
            await main.getByRole('button', { name: 'O jogo dos múltiplos' }).click()
            await main.getByRole('heading', { name: 'Guia de mediação' }).waitFor()
            await main.getByRole('button', { name: 'Sugerir para Theo' }).click()
            await main.getByText(/Sugerida\. Theo encontra a atividade/).waitFor()
            assert.equal(
              escritas.includes(`/api/familia/children/${THEO}/bibliotecas/sugestoes`),
              true,
            )
            await page.screenshot({
              path: join(artifacts, 'bibliotecas-ficha-390.png'),
              fullPage: true,
            })
          }
        }
        if (nome === 'oficinas') {
          await main.getByText('Próximo encontro', { exact: true }).waitFor()
          await main.getByText('Jogo de plataforma · encontro 3 de 4').waitFor()
          await main.getByText('A sala abre 15 minutos antes.').waitFor()
          await main.getByRole('columnheader', { name: 'Você esteve' }).waitFor()
          await main.getByText('Sim, você esteve').waitFor()
          await main.getByRole('heading', { name: 'Oficinas das crianças' }).waitFor()
          assert.equal(await main.getByRole('button', { name: /Comprar/ }).count(), 0)
        }
        if (nome === 'oficinas-vazio') {
          await main.getByRole('heading', { name: 'Nenhum encontro marcado agora' }).waitFor()
          assert.equal(await main.getByRole('table').count(), 0)
        }
        if (nome === 'oficinas-falha') {
          await main.getByText('Não deu para ler agora').waitFor()
          assert.equal(await main.getByText('Nenhum encontro marcado agora').count(), 0)
        }
        if (nome === 'certificados') {
          await main.getByRole('button', { name: 'Baixar PDF: Brincar junto' }).waitFor()
          await main
            .getByRole('button', { name: 'Copiar link de validação: Brincar junto' })
            .waitFor()
          await main.getByText('com Vivianne Lima · 6 aulas', { exact: false }).first().waitFor()
          const previa = main.locator('figure')
          const pixel = () =>
            previa
              .locator('canvas:visible')
              .evaluate((canvas) => [
                ...canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1)
                  .data,
              ])
          assert.deepEqual(await pixel(), [255, 0, 0, 255])
          await main.getByRole('button', { name: /Ver a prévia: Histórias/ }).click()
          if (largura === 1440) {
            await previa.getByRole('button', { name: 'Tentar novamente' }).click()
          }
          assert.deepEqual(await pixel(), [0, 0, 255, 255])
          await main.getByText('Criando meu primeiro jogo').waitFor()
        }
        if (nome === 'percurso') {
          await main.getByText('2 dias', { exact: true }).waitFor()
          await main.getByRole('heading', { name: 'Onde parei' }).waitFor()
          await main.getByText('Ideia para casa', { exact: true }).waitFor()
          await main.getByText(/Sem anotação\. Você fez/).waitFor()
          await main.getByText('Primeiro curso concluído').waitFor()
          const chave = main.getByRole('switch')
          await page.waitForFunction(
            () =>
              document.querySelector('main [role="switch"]')?.getAttribute('aria-checked') ===
              'false',
          )
          await main.getByText(/quem não escolhe não aparece/).waitFor()
          assert.equal(await chave.count(), 1)
          if (largura === 390) {
            await main
              .getByRole('button', { name: 'Marcar como feita: ideia de Telas em casa sem briga' })
              .click()
            await main.getByText('Ideia marcada como feita.').waitFor()
            assert.equal(
              escritas.includes('/api/members/courses/telas-em-casa/next-step/idea'),
              true,
            )
            await page.screenshot({
              path: join(artifacts, 'percurso-ideia-feita-390.png'),
              fullPage: true,
            })
          }
        }
        if (nome === 'percurso-falha') {
          assert.equal((await main.getByText('Não deu para ler agora').count()) >= 4, true)
          assert.equal(await main.getByText(/estudou em/).count(), 0)
        }
        if (largura === 390) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
      }
    }

    // As pranchas abertas no mesmo navegador, para olhar lado a lado (numa aba à parte: os scripts
    // do canvas não rodam fora dele e não contam como erro da tela).
    const prancha = await page.context().newPage()
    for (const nome of ['Bibliotecas', 'Oficinas', 'Certificados', 'Percurso']) {
      await prancha.setViewportSize({ width: 1440, height: 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-aprender: ok')
