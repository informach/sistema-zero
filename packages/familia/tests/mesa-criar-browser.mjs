import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const MARIANA = '66666666-aaaa-4666-8666-666666666666'
// Testa as ferramentas, ideias e galerias com a moldura e os estilos do Família.
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)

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
  ['criar', '/criar', 'Criar'],
  ['criar-vazio', '/criar?variacao=vazio', 'Criar'],
  ['criar-falha', '/criar?variacao=falha', 'Criar'],
  ['criar-fechado', '/criar?variacao=fechado', 'Criar'],
  ...['avulso', 'helena', 'rotina', 'familia', 'vivi', 'salvo', 'casa', 'blocos', 'chave'].map(
    (v) => [`criar-${v}`, `/criar?variacao=${v}`, 'Criar'],
  ),
  ['tema', '/comunidade/tema-do-mes', 'Luz no escuro'],
  ['tema-vazio', '/comunidade/tema-do-mes?variacao=vazio', 'Luz no escuro'],
  ['tema-falha', '/comunidade/tema-do-mes?variacao=falha', 'Tema do mês'],
  ['tema-fechado', '/comunidade/tema-do-mes?variacao=fechado', 'Luz no escuro'],
]

const escritas = []
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-criar-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'criar',
    sessionId: MARIANA,
    async api(request, url, send) {
      const caminho = url.pathname
      if (
        caminho === '/api/familia/criar/projetos' &&
        url.searchParams.get('cursor') === 'dois' &&
        request.headers['x-sz-viewer'] === MARIANA
      )
        return send({
          total: 1,
          mais: false,
          itens: [
            {
              id: '25',
              nome: 'Depois',
              ferramenta: 'pinta',
              mudouEm: '2026-01-01',
              href: '/pinta?desenho=25',
            },
          ],
        })
      if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
      if (caminho.includes('unread')) return send({ count: 1 })
      if (caminho === '/api/members/preferences') {
        if (request.method === 'PUT') {
          escritas.push(caminho)
          return send({ ok: true })
        }
        return send({ platform: null, leagueVisibility: { selfOnly: true, chosen: false } })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    for (const [nome, caminho, titulo] of TELAS_DA_PROVA) {
      for (const largura of nome.startsWith('criar')
        ? ['criar', 'criar-vazio', 'criar-avulso'].includes(nome)
          ? [1440, 1024, 768, 390, 320]
          : [1440, 390, 320]
        : [1440, 390]) {
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page
          .getByRole('heading', {
            level: 1,
            name: nome.startsWith('criar') ? /O que você quer criar|Que tal experimentar/ : titulo,
          })
          .waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')

        if (nome.startsWith('criar')) {
          const button = (name) => main.getByRole('button', { name })
          const dialog = main.getByRole('dialog')
          const close = async () => {
            await page.keyboard.press('Escape')
            await dialog.waitFor({ state: 'hidden' })
          }
          const avulso = ['criar-avulso', 'criar-helena'].includes(nome)
          const ferramentas = main.getByRole('region', { name: 'Ferramentas' })
          assert.equal(await ferramentas.getByRole('button').count(), avulso ? 2 : 6)
          for (const img of await ferramentas.locator('img:visible').all())
            await img.evaluate((img) => img.decode())
          for (const [app, href] of [
            ['Sonora', '/sonora'],
            ['Meu Computador', '/meu-computador'],
          ]) {
            await button(new RegExp(`· ${app}$`)).click()
            await dialog.locator('img').evaluate((img) => img.decode())
            assert.equal(
              await dialog.getByRole('link', { name: `Abrir o ${app}` }).getAttribute('href'),
              href,
            )
            await close()
          }
          if (avulso) {
            await main.getByText(/ficam só neste aparelho/).waitFor()
            await button('Ver passo a passo').click()
            assert.equal(await dialog.getByRole('link', { name: /Começar no/ }).count(), 0)
            const link = await dialog
              .getByRole('link', { name: 'Voltar ao curso' })
              .getAttribute('href')
            assert.match(link, nome === 'criar-avulso' ? /frustracoes/ : /aliado/)
            await close()
            await button('Conhecer as ferramentas').click()
            assert.equal(
              await dialog
                .getByRole('link', { name: 'Conhecer a assinatura' })
                .getAttribute('href'),
              '/pacote',
            )
            await dialog.getByRole('button', { name: /· Pinta/ }).click()
            const exemplo = page.getByRole('dialog', { name: 'Pinta', exact: true })
            await exemplo.waitFor()
            assert.equal(await exemplo.getByRole('link').count(), 0)
            await page.keyboard.press('Escape')
            await close()
          }
          if (
            ['criar-rotina', 'criar-chave', 'criar-vivi', 'criar-casa', 'criar-blocos'].includes(
              nome,
            )
          ) {
            await button('Ver passo a passo').click()
            const link = dialog.getByRole('link', { name: /Começar no/ })
            if (nome === 'criar-blocos') assert.equal(await link.count(), 0)
            else
              assert.equal(
                await link.getAttribute('href'),
                nome === 'criar-chave' ? '/estudio' : nome === 'criar-casa' ? '/molda' : '/pinta',
              )
            await close()
            assert.equal(await button('Conhecer as ferramentas').count(), 0)
          }
          if (nome === 'criar-familia')
            await main
              .getByRole('heading', { name: 'Uma pista para você, outra para mim' })
              .waitFor()
          if (nome === 'criar-salvo')
            assert.equal(
              await main.getByRole('link', { name: /Nossa manhã/ }).getAttribute('href'),
              '/pinta?desenho=pinta-1',
            )
          if (nome === 'criar') {
            const recentes = main.getByRole('region', { name: 'Minhas criações' })
            assert.equal(await recentes.getByRole('link').count(), 3)
            assert.equal(
              await recentes.getByRole('link').first().getAttribute('href'),
              '/estudio?projeto=estudio-1',
            )
            await button('Ver todas').click()
            await dialog.getByRole('combobox').selectOption('pinta')
            await dialog.getByRole('searchbox').fill('arvore')
            await dialog.getByRole('link', { name: /Árvore/ }).waitFor()
            assert.equal(await dialog.getByRole('link').count(), 1)
            await dialog.getByRole('searchbox').fill('depois')
            await dialog.getByRole('button', { name: /Buscar também/ }).click()
            await dialog.getByRole('link', { name: /Depois/ }).waitFor()
            await semRolagemLateral(page, onde)
            await close()
            await button(/Meus experimentos/).click()
            await dialog.getByText('Sequência de passos').waitFor()
            await close()
            await button(/Mural da família/).click()
            await dialog.getByText('Criança · Sofia').waitFor()
            await dialog.getByText('Adulto · Mariana').waitFor()
            await close()
            for (const ferramenta of ['Pinta', 'Estúdio', 'Pensa', 'Molda']) {
              await button(new RegExp(`· ${ferramenta}$`)).click()
              await dialog.locator('img').evaluate((img) => img.decode())
              await dialog.getByRole('link', { name: `Abrir o ${ferramenta}` }).waitFor()
              await close()
            }
          }
          if (nome === 'criar-vazio') {
            assert.equal(await button(/Meus experimentos|Mural da família|Ver todas/).count(), 0)
            await button('Outra ideia').click()
            await button('Ver passo a passo').click()
            assert.equal(
              await dialog.getByRole('link', { name: 'Começar no Sonora' }).getAttribute('href'),
              '/sonora',
            )
            await close()
            await button('Para fazer juntos').click()
            await button('Outra ideia').click()
            await button('Ver passo a passo').click()
            assert.equal(
              await dialog
                .getByRole('link', { name: 'Explorar o assunto na Comunidade' })
                .getAttribute('href'),
              '/comunidade?canal=criando-jogos&de=criar-helena',
            )
            await close()
            await button('Para mim').click()
          }
          if (nome === 'criar-falha') {
            await main.getByText(/Não foi possível carregar seus projetos/).waitFor()
            assert.equal(await button('Tentar de novo').count(), 1)
            assert.equal(await main.getByText(/^Nenhum |Nada criado/).count(), 0)
          }
          if (nome === 'criar-fechado') {
            assert.equal(
              await main
                .getByText('O uso livre faz parte da assinatura.')
                .filter({ visible: true })
                .count(),
              3,
            )
            await main
              .getByText(/precisa liberar blocos/)
              .filter({ visible: true })
              .waitFor()
            await main.getByRole('link', { name: 'Abrir o Mural do meu curso' }).waitFor()
            await main
              .getByText('Falta o que você criou no Molda.')
              .filter({ visible: true })
              .waitFor()
          }
        }

        if (nome.startsWith('tema')) {
          const abas = main.getByRole('navigation', { name: 'Partes da comunidade' })
          assert.equal(
            await abas.getByRole('link', { name: 'Tema do mês' }).getAttribute('aria-current'),
            'page',
            `${onde}: a aba do Tema marcada`,
          )
          await abas.getByRole('link', { name: 'Ranking, se quiser participar' }).waitFor()
        }
        if (nome === 'tema' || nome === 'tema-vazio' || nome === 'tema-fechado') {
          await main.getByText(/^Tema do mês · /).waitFor()
          await main.getByText(/Participar é opcional/).waitFor()
          await main.getByRole('heading', { name: 'Como participar' }).waitFor()
          await main
            .getByText('Atualizar um jogo já publicado não muda o mês dele.', { exact: false })
            .waitFor()
          assert.equal(await main.getByText(/já tem/).count(), 0, `${onde}: o passo 2 é verdadeiro`)
          await main.getByRole('heading', { name: 'Ranking e liga' }).waitFor()
          await main.getByText('Opcional', { exact: true }).waitFor()
          await page.waitForFunction(
            () =>
              document.querySelector('main [role="switch"]')?.getAttribute('aria-checked') ===
              'false',
          )
          assert.equal(
            await main
              .getByRole('link', { name: 'Ver o ranking sem participar' })
              .getAttribute('href'),
            '/ranking',
          )
        }
        if (nome === 'tema') {
          await main.getByText('Ainda não participou neste mês').waitFor()
          await main.getByRole('link', { name: 'Abrir o Estúdio' }).waitFor()
          await main.getByRole('link', { name: 'Aprender a criar jogos' }).waitFor()
          await main.getByText('9 jogos até agora').waitFor()
          await main.getByText('Rafa Inventa · 22 jogadas').waitFor()
          await main.getByText('Mar Calmo · 9 jogadas').waitFor()
          assert.equal(
            await main.getByRole('link', { name: 'Ver todos' }).getAttribute('href'),
            '/comunidade/mural?desafio=1',
          )
          if (largura === 390) {
            await main.getByRole('switch').click()
            await page.waitForFunction(
              () =>
                document.querySelector('main [role="switch"]')?.getAttribute('aria-checked') ===
                'true',
            )
            assert.equal(escritas.includes('/api/members/preferences'), true)
          }
        }
        if (nome === 'tema-vazio') {
          await main.getByText('Participou neste mês').waitFor()
          await main.getByText('Nenhum jogo ainda').waitFor()
          await main.getByText(/Ainda não há jogos no tema deste mês/).waitFor()
        }
        if (nome === 'tema-falha') {
          await main.getByText('Não deu para ler agora').waitFor()
          assert.equal(await main.getByRole('heading', { name: 'Como participar' }).count(), 0)
        }
        if (nome === 'tema-fechado') {
          await main.getByText(/O Tema do mês faz parte da assinatura/).waitFor()
          await main.getByRole('link', { name: 'Conhecer a assinatura' }).waitFor()
          assert.equal(await main.getByRole('link', { name: 'Abrir o Estúdio' }).count(), 0)
          assert.equal(
            await main.getByRole('heading', { name: 'Prateleira do tema', exact: true }).count(),
            0,
          )
        }
        await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        if (nome.startsWith('criar')) {
          await page.evaluate(() =>
            Promise.all(
              Array.from(document.images)
                .filter((img) => !img.loading || img.loading !== 'lazy')
                .map((img) => img.decode()),
            ),
          )
        }
        if (largura < 768)
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
      }
    }

    // As pranchas abertas no mesmo navegador, para olhar lado a lado (numa aba à parte: os scripts
    // do canvas não rodam fora dele e não contam como erro da tela).
    const prancha = await page.context().newPage()
    for (const nome of ['Criar', 'TemaDoMes']) {
      await prancha.setViewportSize({ width: 1440, height: 1000 })
      await prancha.setContent(await readFile(join(TELAS, `${nome}.dc.html`), 'utf8'), {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-criar: ok')
