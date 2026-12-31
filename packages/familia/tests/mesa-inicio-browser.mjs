import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// O Início da Mesa da família (lote 2), com o CSS e as fontes reais, nas nove variações das
// pranchas, a 1440 e a 390 px: com decisões, tudo em dia, uma criança, sem curso, a semana que não
// carregou, sem criança, só pela escola e as duas do celular. Confere o bloco "Precisa de você"
// ausente sem decisões e a linha verde, o cabeçalho de cada criança na cor da faixa, "Não deu
// para ler agora" na falha e a página sem rolagem para o lado a 390. As fotos ficam em
// `.cache/familia-mesa/inicio/`, ao lado das fotos das pranchas abertas no mesmo navegador.
const VARIACOES = [
  ['decisoes', 'Inicio'],
  ['em-dia', 'InicioEmDia'],
  ['uma-crianca', 'InicioUmaCrianca'],
  ['sem-curso', 'InicioSemCurso'],
  ['falha', 'InicioIncompleto'],
  ['sem-crianca', 'InicioSemCrianca'],
  ['escola', 'InicioEscola'],
  ['celular', 'InicioCelular'],
  ['celular-em-dia', 'InicioCelularEmDia'],
]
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
        // Quem está dentro de uma faixa que rola (as crianças, "Para você") pode passar, menos o
        // que é posicionado fora dela (o texto só para o leitor de tela escapa da faixa).
        let pai = el.parentElement
        let rola = false
        while (pai) {
          const style = getComputedStyle(pai)
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') rola = true
          pai = pai.parentElement
        }
        if (getComputedStyle(el).position === 'absolute' && el.offsetParent === document.body)
          rola = false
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

/** O cabeçalho do cartão é a cor da faixa a 13% sobre o cartão (a mesma da bolinha da criança). */
async function cabecalhoNaCorDaFaixa(page, nome) {
  const cartao = page.getByRole('article', { name: nome, exact: true })
  const [cabecalho, esperado, bolinha] = await cartao.evaluate((article) => {
    const header = article.firstElementChild
    const avatar = article.querySelector('.sz-av')
    const cor = getComputedStyle(avatar).backgroundColor
    const probe = document.createElement('div')
    probe.style.background = `color-mix(in oklab, ${cor} 13%, var(--card))`
    article.append(probe)
    const mistura = getComputedStyle(probe).backgroundColor
    probe.remove()
    return [getComputedStyle(header).backgroundColor, mistura, cor]
  })
  assert.equal(cabecalho, esperado, `o cabeçalho de ${nome} está na cor da faixa (${bolinha})`)
  return bolinha
}

const ehVisivel = (locator) => locator.isVisible()

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-inicio-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'inicio',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, url, send) {
      // O Início chega pronto do servidor; a moldura lê o número de decisões e os recados.
      if (url.pathname === '/api/familia/pendencias') return send({ count: 0, items: [] })
      if (url.pathname === '/api/familia/experimentar') {
        const nome = new URL(_request.headers.referer ?? 'http://local').searchParams.get(
          'variacao',
        )
        if (nome !== 'compra-concluida') return send({ state: 'hidden' })
        if (_request.method === 'POST') {
          let body = ''
          for await (const chunk of _request) body += chunk
          assert.equal(JSON.parse(body).action, 'show')
        }
        return send({
          state: 'available',
          publico: 'just_me',
          invite: true,
          marco: true,
          ideia: 'rotina',
        })
      }
      if (url.pathname.includes('unread')) {
        const cenario = new URL(_request.headers.referer ?? 'http://local').searchParams.get(
          'variacao',
        )
        return send({
          count:
            cenario &&
            [
              'avulso',
              'compra',
              'compra-dupla',
              'compra-concluida',
              'formacao',
              'estudar',
              'projeto',
              'cadastro',
              'acompanhamento',
              'pedidos',
            ].includes(cenario)
              ? 0
              : 1,
        })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    for (const [variacao] of VARIACOES) {
      for (const largura of [1440, 390]) {
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}/?variacao=${variacao}`)
        await page.getByRole('heading', { level: 1 }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${variacao} a ${largura}`
        const precisa = page.getByRole('heading', { name: 'Precisa de você' })
        const linhaVerde = page.getByText('Nenhuma decisão esperando por você.')

        if (variacao === 'decisoes' || variacao === 'celular') {
          await precisa.waitFor()
          assert.equal(await linhaVerde.count(), 0, `${onde}: sem a linha verde com decisões`)
          if (largura === 390) {
            // No celular, a linha inteira é o toque; o botão de cada decisão some.
            assert.equal(await ehVisivel(page.getByRole('link', { name: 'Ver o pedido' })), false)
            await page.getByRole('link', { name: /Sofia pediu para mostrar/ }).waitFor()
          } else {
            await page.getByRole('link', { name: 'Ver o pedido' }).waitFor()
          }
        }
        if (['em-dia', 'celular-em-dia', 'uma-crianca', 'sem-curso', 'falha'].includes(variacao)) {
          assert.equal(await precisa.count(), 0, `${onde}: sem decisões, o bloco não existe`)
          await linhaVerde.waitFor()
          const [cor, ok] = await linhaVerde.evaluate((el) => {
            const probe = document.createElement('span')
            probe.style.color = 'var(--ok)'
            el.append(probe)
            const esperado = getComputedStyle(probe).color
            probe.remove()
            return [getComputedStyle(el).color, esperado]
          })
          assert.equal(cor, ok, `${onde}: a linha verde`)
        }
        if (
          ['decisoes', 'em-dia', 'falha', 'sem-curso', 'celular', 'celular-em-dia'].includes(
            variacao,
          )
        ) {
          const theo = await cabecalhoNaCorDaFaixa(page, 'Theo')
          const sofia = await cabecalhoNaCorDaFaixa(page, 'Sofia')
          assert.notEqual(theo, sofia, `${onde}: cada faixa tem a sua cor`)
        }
        if (variacao === 'uma-crianca') {
          await page.getByRole('heading', { name: 'A semana de Theo' }).waitFor()
          await page.getByRole('heading', { name: 'Jogo publicado' }).waitFor()
          await cabecalhoNaCorDaFaixa(page, 'Theo')
        }
        if (variacao === 'sem-curso') {
          await page.getByRole('heading', { name: 'Escolha o seu próximo curso' }).waitFor()
          await page.getByText('Hora de escolher o próximo desafio.').waitFor()
          // Sem "Para você", o Mural entra no rodapé ao lado de Recados e da comunidade.
          await page.getByRole('heading', { name: 'No Mural' }).waitFor()
        }
        if (variacao === 'falha') {
          const sofia = page.getByRole('article', { name: 'Sofia', exact: true })
          await sofia.getByText('Não deu para ler agora').waitFor()
          await sofia.getByText('A semana de Sofia não carregou.').waitFor()
          await sofia.getByRole('button', { name: 'Tentar de novo' }).waitFor()
          assert.equal(await sofia.getByText(/em andamento|Praticou/).count(), 0)
          await page.getByText(/A semana de Sofia não carregou, tente de novo/).waitFor()
        }
        if (variacao === 'sem-crianca') {
          assert.equal(await precisa.count(), 0)
          await page.getByRole('heading', { name: 'Continue de onde parou' }).waitFor()
          await page.getByRole('link', { name: 'Mudar minhas escolhas' }).waitFor()
          await page.getByRole('heading', { name: 'Seu jogo em andamento' }).waitFor()
          await page.getByText('Estúdio · salvo ontem às 21h10').waitFor()
          await page.getByRole('heading', { name: 'Por onde seguir' }).waitFor()
          await page.getByRole('heading', { name: 'Minha lista' }).waitFor()
          await page.getByRole('heading', { name: 'No Mural' }).waitFor()
          await page.getByText(/3 jogos novos/).waitFor()
          assert.equal(await page.locator('#vaga-para-crianca').count(), 0)
          await page.getByText('Seu ritmo: você estudou em 1 dia nesta semana.').waitFor()
          assert.equal(await page.getByRole('navigation', { name: 'Crianças' }).count(), 0)
          // Os três caminhos no tom de cada parte: três chãos diferentes.
          const tons = await page
            .getByRole('region', { name: 'Por onde seguir' })
            .locator('li > a')
            .evaluateAll((links) => links.map((link) => getComputedStyle(link).backgroundColor))
          assert.equal(new Set(tons).size, 3, `${onde}: um tom por parte`)
        }
        if (variacao === 'escola') {
          await page.getByRole('heading', { name: 'Que bom te ver, Mariana' }).waitFor()
          await page.getByText('Acesso pela escola').waitFor()
          await page.getByRole('heading', { name: 'Atividades da escola nesta semana' }).waitFor()
          await page.getByText('Recado da professora').waitFor()
          await page.getByRole('link', { name: 'Decidir o que a escola pode saber' }).waitFor()
          const pacote = await page
            .locator('section', { has: page.getByRole('heading', { name: 'O pacote da família' }) })
            .innerText()
          assert.ok(pacote.includes('R$ 297') && pacote.includes('R$ 3.190 por 12 meses'))
          assert.ok(pacote.includes('Cancele pela Conta quando quiser, sem telefonema.'))
          await cabecalhoNaCorDaFaixa(page, 'Theo')
        }
        if (largura === 390) {
          await semRolagemLateral(page, onde)
          if (
            ['decisoes', 'em-dia', 'celular', 'celular-em-dia', 'falha', 'sem-curso'].includes(
              variacao,
            )
          ) {
            // As crianças passam para o lado, com "1 de 2" no título.
            const semana = page.getByRole('region', { name: 'A semana das crianças' })
            await semana.getByText('1 de 2').waitFor()
            const faixa = semana.locator('article').first().locator('..')
            assert.equal(
              await faixa.evaluate((el) => getComputedStyle(el).scrollSnapType),
              'x mandatory',
            )
            await faixa.evaluate((el) => el.scrollTo({ left: el.scrollWidth }))
            await semana.getByText('2 de 2').waitFor()
            await faixa.evaluate((el) => el.scrollTo({ left: 0 }))
            await semana.getByText('1 de 2').waitFor()
          }
          if (variacao === 'celular-em-dia') {
            // No celular, "Nos próximos dias" vem depois das crianças.
            const [dias, semana] = await Promise.all([
              page.getByRole('region', { name: 'Nos próximos dias' }).boundingBox(),
              page.getByRole('region', { name: 'A semana das crianças' }).boundingBox(),
            ])
            assert.ok(dias && semana && dias.y > semana.y, 'próximos dias depois das crianças')
            // "Para você" é uma faixa que rola, sem empurrar a página.
            const capas = page.getByRole('region', { name: 'Para você' }).locator('ul')
            assert.equal(await capas.evaluate((el) => getComputedStyle(el).overflowX), 'auto')
          }
        }
        await page.screenshot({
          path: join(artifacts, `${variacao}-${largura}.png`),
          fullPage: true,
        })
      }
    }

    for (const largura of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width: largura, height: 844 })
      await page.goto(`${origin}/?variacao=avulso`)
      const abrir = page.getByRole('link', { name: 'Começar o curso' })
      await abrir.waitFor()
      assert.equal(await abrir.getAttribute('href'), '/cursos/transformando-o-vilao-em-aliado')
      assert.equal(
        await page.getByRole('link', { name: 'Conhecer outros cursos' }).getAttribute('href'),
        '/aprender#todos-os-cursos',
      )
      assert.equal(await page.getByText('Cadastrar uma criança', { exact: true }).count(), 0)
      assert.equal(await page.locator('#mais-familia, #por-onde-seguir').count(), 0)
      await semRolagemLateral(page, 'avulso')
      await page.screenshot({ path: join(artifacts, `avulso-${largura}.png`), fullPage: true })
      await page.goto(`${origin}/?variacao=agora`)
      const cadastro = page.getByRole('link', { name: 'Adicionar uma criança' })
      await cadastro.waitFor()
      assert.equal(await cadastro.getAttribute('href'), '/minha-familia/criancas/nova')
      assert.equal(await page.getByText('Preparar minha família').count(), 0)
      assert.equal(await page.getByText('Cadastrar uma criança', { exact: true }).count(), 0)
      await semRolagemLateral(page, 'agora')
      await page.screenshot({ path: join(artifacts, `agora-${largura}.png`), fullPage: true })
      await page.goto(`${origin}/?variacao=adiar`)
      await page.getByRole('heading', { name: 'Que tal desenhar uma rotina?' }).waitFor()
      assert.equal(await page.getByText('Seu plano tem vaga para crianças').count(), 0)
      assert.ok(await page.locator('a[href="/minha-familia"]').count())
      await semRolagemLateral(page, 'adiar')
      await page.screenshot({ path: join(artifacts, `adiar-${largura}.png`), fullPage: true })
    }
    for (const nome of [
      'compra',
      'compra-dupla',
      'compra-concluida',
      'formacao',
      'estudar',
      'projeto',
      'cadastro',
      'acompanhamento',
      'pedidos',
    ]) {
      for (const largura of [1440, 390, 320]) {
        await page.setViewportSize({ width: largura, height: 850 })
        await page.goto(`${origin}/?variacao=${nome}`)
        await page.getByRole('heading', { level: 1 }).waitFor()
        const main = page.locator('main')
        await main.locator('h2').first().waitFor({ state: 'attached' })
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(
            Array.from(document.querySelectorAll('main img[src^="/entrada/"]'), (img) =>
              img.decode(),
            ),
          )
        })
        await semRolagemLateral(page, nome)
        const antes = async (a, b) =>
          assert(
            await page.evaluate(
              ([x, y]) =>
                Boolean(
                  document.querySelector(x)?.compareDocumentPosition(document.querySelector(y)) &
                    Node.DOCUMENT_POSITION_FOLLOWING,
                ),
              [a, b],
            ),
            nome,
          )
        if (nome === 'pedidos' || nome === 'acompanhamento') {
          const atalhos = main.getByRole('navigation', { name: 'Minhas escolhas' })
          const links = await atalhos
            .getByRole('link')
            .evaluateAll((items) => items.map((a) => a.getAttribute('href')))
          assert.equal(links.length, 4)
          assert.equal(links[nome === 'pedidos' ? 0 : 2], '/minha-familia')
          assert.equal(links[nome === 'pedidos' ? 2 : 1], '/criar')
          assert.equal(links.at(-1), '/boas-vindas')
        }
        if (nome === 'pedidos') {
          const pedidos = await page.getByRole('heading', { name: 'Precisa de você' }).boundingBox()
          const semana = await page.locator('#semana-das-criancas').boundingBox()
          const curso = await page.locator('#continue').boundingBox()
          assert(
            pedidos &&
              semana &&
              curso &&
              pedidos.y < semana.y &&
              (largura > 768 || semana.y < curso.y),
          )
        }
        if (nome === 'acompanhamento') await antes('#semana-das-criancas', '#continue')
        if (nome === 'projeto') await antes('#primeira-ideia', '#proximo-curso')
        if (nome === 'cadastro') await antes('#adicionar-agora', '#proximo-curso')
        if (nome === 'formacao')
          assert.equal(await main.getByRole('link', { name: 'Começar o curso' }).count(), 2)
        if (nome === 'compra-concluida')
          assert.equal(await main.getByRole('link', { name: 'Rever o curso' }).count(), 1)
        if (nome === 'compra')
          assert.equal(
            await main.getByRole('link', { name: 'Continuar a aula 3' }).getAttribute('href'),
            '/cursos/como-ajudar-seu-filho-autista-nas-frustracoes/aulas/aula-3',
          )
        if (nome === 'compra-dupla')
          assert.equal(await main.getByRole('link', { name: 'Começar o curso' }).count(), 1)
        const compra = nome.startsWith('compra')
        // A compra sozinha não cria uma oferta. O convite só aparece no marco confirmado.
        const convite = main.getByRole('button', { name: 'Ver como funcionam os 7 dias' })
        if (nome === 'compra-concluida') await convite.waitFor()
        assert.equal(await convite.count(), nome === 'compra-concluida' ? 1 : 0)
        assert.equal(await main.locator('#mais-familia').count(), 0)
        assert.equal(
          await main.getByText(/Acesso até/).count(),
          nome === 'compra-dupla' ? 2 : compra ? 1 : 0,
        )
        if (compra) assert.equal(await main.locator('a[href="/pacote"]').count(), 0)
        if (nome === 'projeto' || nome === 'estudar' || nome === 'formacao' || compra)
          assert.equal(await main.locator('a[href="/minha-familia/criancas/nova"]').count(), 0)
        if (largura < 768)
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
      }
    }
    // As pranchas abertas no mesmo navegador (com a folha da proposta), para olhar lado a lado.
    // Numa aba à parte: os scripts do canvas não rodam fora dele e não contam como erro da tela.
    if (process.env.QA_COMPARAR_PRANCHA === '0') return
    const prancha = await page.context().newPage()
    for (const [variacao, nome] of VARIACOES) {
      const largura = variacao.startsWith('celular') ? 390 : 1440
      await prancha.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-inicio: ok')
