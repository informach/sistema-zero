import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Criar e o Tema do mês da Mesa da família (lote 5), com o CSS e as fontes reais, a 1440 e a
// 390 px. Confere os blocos de cada prancha (as seis ferramentas com a contagem e o último item,
// o cadeado com o motivo, o aviso do computador, "Recentes" com os filtros e só "Abrir", "Meus
// experimentos", o convite da trilha, o Mural da família com o selo Adulto/Criança; no Tema do mês,
// as abas da Comunidade, o estado do mês, os três passos com o passo 2 verdadeiro, a prateleira com
// "N jogos até agora" e o ranking desligado de saída) e as variações vazia, com falha e fechada, a
// letra de no mínimo 15 px, os alvos de 44 px e a página sem rolagem para o lado. As fotos ficam em
// `.cache/familia-mesa/criar/`, ao lado das fotos das pranchas abertas no mesmo navegador.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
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
      for (const largura of nome.startsWith('criar') ? [1440, 390, 320] : [1440, 390]) {
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: titulo }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')

        if (nome.startsWith('criar')) {
          for (const nomeFerramenta of [
            'Pensa',
            'Pinta',
            'Molda',
            'Estúdio',
            'Sonora',
            'Meu Computador',
          ]) {
            const botao = main.getByRole('button', { name: `Ampliar exemplo do ${nomeFerramenta}` })
            await botao.waitFor()
            await botao.locator('img').evaluate((img) => img.decode())
          }
          await main.getByText('Para desenhar, modelar e montar jogos, use o computador.').waitFor()
          // O Sonora e o Meu Computador abrem em qualquer conta, até com a leitura falha.
          for (const [ferramenta, href] of [
            ['Sonora', '/sonora'],
            ['Meu Computador', '/meu-computador'],
          ])
            assert.equal(
              await main
                .locator('article')
                .filter({ has: page.getByRole('heading', { level: 3, name: ferramenta }) })
                .getByRole('link', { name: `Abrir o ${ferramenta}` })
                .getAttribute('href'),
              href,
              `${onde}: o ${ferramenta} abre`,
            )
          assert.equal(await main.getByText('Situação').count(), 0)
          if (nome === 'criar-avulso' || nome === 'criar-helena') {
            assert.equal(
              await main
                .getByRole('link', { name: /Abrir o (Pinta|Pensa|Molda|Estúdio)|Começar no/ })
                .count(),
              0,
            )
            assert.equal(
              await main.getByRole('link', { name: 'Conhecer a assinatura' }).getAttribute('href'),
              '/pacote',
            )
            await main.getByText('Músicas neste aparelho', { exact: true }).waitFor()
            await main
              .getByRole('link', {
                name:
                  nome === 'criar-avulso' ? 'Voltar ao curso da Vivi' : 'Voltar ao curso da Helena',
              })
              .waitFor()
          }
          if (nome === 'criar-rotina')
            await main.getByRole('link', { name: 'Começar no Pinta' }).waitFor()
          if (nome === 'criar-familia')
            await main.getByText('Uma pista para você, outra para mim').waitFor()
          if (nome === 'criar-salvo')
            assert.equal(
              await main.getByRole('link', { name: 'Continuar no Pinta' }).getAttribute('href'),
              '/pinta?desenho=pinta-1',
            )
          if (nome === 'criar-chave')
            await main.getByRole('link', { name: 'Começar no Estúdio' }).waitFor()
          if (nome === 'criar-blocos') {
            assert.equal(await main.getByRole('link', { name: 'Começar no Estúdio' }).count(), 0)
            assert.equal(await main.getByRole('link', { name: 'Conhecer a assinatura' }).count(), 0)
          }
        }
        if (nome === 'criar') {
          await main.getByRole('link', { name: 'Trilha Criação de Jogos' }).waitFor()
          assert.equal(
            await main.getByRole('link', { name: 'Continuar no Estúdio' }).getAttribute('href'),
            '/estudio?projeto=estudio-1',
          )
          await main.getByText('3 planos', { exact: true }).waitFor()
          await main.getByText('mais de 24 desenhos', { exact: true }).waitFor()
          await main.getByText('1 modelo', { exact: true }).waitFor()
          await main.getByText('2 jogos, 1 publicado', { exact: true }).waitFor()
          await main.getByText('2 músicas', { exact: true }).waitFor()
          await main.getByText('Arquivos neste aparelho', { exact: true }).waitFor()
          await main.getByText('Último: “Jogo da hora de dormir”, ontem').waitFor()
          // Recentes: a mais nova primeiro, só "Abrir", e o filtro de uma ferramenta.
          const tabela = main.getByRole('table')
          assert.equal(
            await tabela
              .getByRole('link', { name: 'Abrir Noite de estrelas' })
              .getAttribute('href'),
            '/estudio?projeto=estudio-1',
          )
          assert.equal(await tabela.locator('tbody tr').count(), 6)
          await main.getByRole('button', { name: 'Pinta', exact: true }).click()
          await tabela.getByRole('link', { name: 'Abrir Coruja da floresta' }).waitFor()
          assert.equal(await tabela.getByRole('link', { name: /Noite de estrelas/ }).count(), 0)
          assert.equal(
            await main
              .getByRole('button', { name: 'Pinta', exact: true })
              .getAttribute('aria-pressed'),
            'true',
          )
          await main.getByRole('button', { name: 'Todas', exact: true }).click()
          // Meus experimentos, o convite e o Mural da família.
          await main.getByRole('heading', { name: 'Meus experimentos' }).waitFor()
          await main.getByText('Biblioteca de lógica · ', { exact: false }).waitFor()
          await main.getByRole('link', { name: 'Abrir o experimento Contar até três' }).waitFor()
          await main.getByRole('link', { name: 'Ver minhas anotações' }).waitFor()
          await main.getByRole('heading', { name: 'Mural da família' }).waitFor()
          await main.getByText('Adulto · Mariana').waitFor()
          await main.getByText('Criança · Sofia').waitFor()
          assert.equal(
            await main
              .locator('#mural-da-familia ~ * li, section[aria-labelledby="mural-da-familia"] li')
              .count(),
            4,
          )
          assert.equal(
            await main.getByRole('link', { name: 'Abrir o Mural' }).getAttribute('href'),
            '/comunidade/mural?aba=familia',
          )
          if (largura === 1440) {
            // O selo da criança na cor da faixa (não o marinho do adulto).
            const cores = await page.evaluate(() =>
              [...document.querySelectorAll('main .sz-tag')]
                .filter((el) => /^(Adulto|Criança) ·/.test(el.textContent ?? ''))
                .map((el) => getComputedStyle(el).color),
            )
            assert.equal(new Set(cores).size >= 3, true, `${onde}: selos na cor de cada um`)
          }
        }
        if (nome === 'criar-vazio') {
          assert.equal(await main.getByRole('heading', { name: 'Recentes' }).count(), 0)
          assert.equal(await main.getByRole('heading', { name: 'Meus experimentos' }).count(), 0)
          assert.equal(await main.getByRole('heading', { name: 'Mural da família' }).count(), 0)
          await main.getByRole('button', { name: 'O desafio da chave' }).click()
          assert.equal(
            await main
              .getByRole('link', { name: 'Explorar o assunto na Comunidade' })
              .getAttribute('href'),
            '/comunidade?canal=criando-jogos&de=criar-helena',
          )
          assert.equal(
            await main.getByRole('link', { name: 'Começar no Estúdio' }).getAttribute('href'),
            '/estudio',
          )
          await main.getByRole('button', { name: 'Ampliar exemplo do Estúdio' }).click()
          await main.getByRole('dialog').waitFor()
          await page.keyboard.press('Escape')
          await main.getByRole('button', { name: 'Minha ideia' }).click()
        }
        if (nome === 'criar-falha') {
          await main.getByText(/Não foi possível carregar seus projetos/).waitFor()
          // Falha nunca vira zero nem "nada criado".
          assert.equal(await main.getByRole('button', { name: 'Tentar de novo' }).count(), 1)
          assert.equal(await main.getByText(/^Nenhum /).count(), 0)
          assert.equal(await main.getByText(/Nada criado/).count(), 0)
          assert.equal(await main.getByRole('link', { name: 'Nova criação' }).count(), 0)
          assert.equal(await main.getByRole('link', { name: 'Trilha Criação de Jogos' }).count(), 0)
        }
        if (nome === 'criar-fechado') {
          assert.equal(await main.getByText('O uso livre faz parte da assinatura.').count(), 3)
          await main
            .getByText('Você ainda precisa liberar blocos de programação para criar jogos.')
            .waitFor()
          assert.equal(await main.getByRole('link', { name: 'Nova criação' }).count(), 0)
          await main.getByRole('link', { name: 'Abrir o Mural do meu curso' }).waitFor()
          await main.getByText('Falta o que você criou no Molda.').waitFor()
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
        if (largura <= 390) await semRolagemLateral(page, onde)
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
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-criar: ok')
