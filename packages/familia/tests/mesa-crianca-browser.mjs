import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// A página da criança da Mesa da família (lote 3), com o CSS e as fontes reais, a 1440 e a 390 px:
// as quatro abas (Semana, Criações, Permissões, Perfil) e os três diálogos
// (entregar o aparelho, o pedido do Mural e autorizar um aparelho). Confere o cabeçalho na cor da faixa, a
// aba aberta marcada, o número de autorizações esperando, que nada da aba fechada é lido no
// navegador e a página sem rolagem para o lado a 390. As fotos ficam em
// `.cache/familia-mesa/crianca/`, ao lado das fotos das pranchas abertas no mesmo navegador.
const THEO = '44444444-aaaa-4444-8444-444444444444'
const PEDIDO = '88888888-aaaa-4888-8888-888888888888'
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const PRANCHAS = [
  ['CriancaSemana', 1440],
  ['CriancaLimites', 1440],
  ['CriancaAparelhos', 1440],
  ['CriancaAutorizacoes', 1440],
  ['CriancaPerfil', 1440],
  ['EntregarAparelho', 1440],
  ['PedidoMural', 1440],
  ['FamiliaCelular', 390],
]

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

/**
 * Nenhum texto da página abaixo de 15 px (a raiz é 18 px: 0,85rem). As etiquetas e os sobretítulos
 * (`sz-tag`, `sz-chip`, `sz-kicker` e o título das colunas da `sz-tabela`) são as peças da moldura do lote 1, com a medida da prancha.
 */
async function letraMinima(page, onde) {
  const pequenos = await page.evaluate(() => {
    const achados = []
    const main = document.querySelector('main') ?? document.body
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const el = node.parentElement
      if (!el || !node.textContent?.trim()) continue
      if (
        el.closest(
          '.sr-only, [aria-hidden="true"], svg, .sz-tag, .sz-chip, .sz-kicker, .sz-tabela th',
        )
      )
        continue
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const size = Number.parseFloat(style.fontSize)
      if (size < 14.9 && achados.length < 5)
        achados.push(`${size}px "${node.textContent.trim().slice(0, 40)}"`)
    }
    return achados
  })
  assert.deepEqual(pequenos, [], `${onde}: letra abaixo de 15 px`)
}

/** O cabeçalho da criança no tom da faixa (o suave da parte), com a bolinha na cor da faixa. */
async function cabecalhoNaCorDaFaixa(page, onde) {
  const [fundo, suave, bolinha, faixa] = await page
    .locator('.sz-page.sz-crianca')
    .evaluate((pagina) => {
      const cabecalho = pagina.querySelector('h1')?.closest('.rounded-\\[20px\\]')
      const probe = document.createElement('div')
      probe.style.background = 'var(--parte-suave)'
      probe.style.color = 'var(--parte)'
      pagina.append(probe)
      const valores = [getComputedStyle(probe).backgroundColor, getComputedStyle(probe).color]
      probe.remove()
      const avatar = pagina.querySelector('.sz-av')
      return [
        cabecalho ? getComputedStyle(cabecalho).backgroundColor : null,
        valores[0],
        avatar ? getComputedStyle(avatar).backgroundColor : null,
        valores[1],
      ]
    })
  assert.equal(fundo, suave, `${onde}: o cabeçalho no tom suave da faixa`)
  assert.equal(bolinha, faixa, `${onde}: a bolinha na cor da faixa`)
}

async function conferirEspaco(page, texto, onde) {
  const caixa = page.locator('.sz-flat').filter({ hasText: texto })
  assert.equal(await caixa.count(), 1, onde)
  const lados = await caixa.evaluate((el) => {
    const estilo = getComputedStyle(el)
    return [estilo.paddingTop, estilo.paddingRight, estilo.paddingBottom, estilo.paddingLeft].map(
      (v) => Number.parseFloat(v),
    )
  })
  assert.ok(
    lados.every((v) => v >= 12),
    `${onde}: caixa sem espaço interno (${lados})`,
  )
}

let guarda = false
const pedidos = []
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-crianca-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'crianca',
    css: 'generated',
    sessionId: '77777777-aaaa-4777-8777-777777777777',
    async api(request, url, send) {
      pedidos.push(`${request.method} ${url.pathname}`)
      // A moldura lê o número de decisões e os recados.
      if (url.pathname === '/api/familia/pendencias') return send({ count: 3, items: [] })
      if (url.pathname.includes('unread')) return send({ count: 1 })
      // A mesma origem que a página recebeu para a criança escolhida.
      if (guarda && url.pathname === `/api/familia/children/${THEO}/cadastro`)
        return send({
          profileId: THEO,
          detailsVersion: 3,
          guardianAuthorizationVersion: 1,
          fullName: 'Theo Lima',
          publicNickname: 'Theo',
          birthDate: '2018-05-20',
          avatarUrl: null,
          whatsapp: null,
          identityConfirmed: true,
        })
      if (guarda && url.pathname === `/api/familia/children/${THEO}/declaracao-etaria`)
        return send({
          profileId: THEO,
          label: 'Theo',
          birthDate: '2018-05-20',
          profileAgeVersion: 3,
          guardianAuthorizationVersion: 1,
          status: { state: 'not_required', basis: 'restricted_education' },
        })
      if (guarda && url.pathname === `/api/familia/children/${THEO}/exclusao`)
        return send({ removal: null })
      if (url.pathname === `/api/familia/children/${THEO}/cadastro`)
        return send({ kind: 'legacy_profile', profileId: THEO })
      // Autorizar um aparelho: o código e a lista de novo.
      if (url.pathname === '/api/study/grants' && request.method === 'POST')
        return send({
          code: 'R4K7P2',
          codeExpiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
      if (url.pathname === '/api/study/grants') return send({ grants: [], pinRequired: false })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const base = `${origin}/minha-familia/crianca/${THEO}`
    let fontes = false
    for (const largura of [1440, 390, 320]) {
      await page.setViewportSize({ width: largura, height: largura < 768 ? 844 : 1000 })
      const abrir = async (consulta, onde) => {
        guarda = consulta.includes('guarda=1')
        pedidos.length = 0
        await page.goto(`${base}${consulta}`)
        await page.getByRole('heading', { level: 1, name: 'Theo' }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        await cabecalhoNaCorDaFaixa(page, onde)
        const abas = page.getByRole('navigation', { name: 'Partes da página de Theo' })
        assert.equal(await abas.getByRole('link').count(), 4, `${onde}: quatro abas`)
        // O número da aba Autorizações, com o texto para o leitor de tela.
        await abas.getByRole('link', { name: /Permissões 1 esperando sua decisão/ }).waitFor()
        return abas
      }
      const foto = async (nome, onde) => {
        if (largura < 768) await semRolagemLateral(page, onde)
        await letraMinima(page, onde)
        const tamanho = page.viewportSize()
        if (largura < 768 && !(await page.getByRole('dialog').count())) {
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
          await page.evaluate(() => window.scrollTo(0, 0))
        }
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
        await page.setViewportSize(tamanho)
      }

      // Semana.
      let onde = `semana a ${largura}`
      let abas = await abrir('', onde)
      assert.equal(
        await abas.getByRole('link', { name: 'Semana' }).getAttribute('aria-current'),
        'page',
      )
      for (const titulo of ['O que contou nas aulas', 'Praticou nesta semana', 'Para conversar'])
        await page.getByRole('heading', { name: titulo }).waitFor()
      await page.getByText(/Veja as habilidades que Theo praticou/).waitFor()
      await page
        .getByText(/54 min de 1 h 30/)
        .first()
        .waitFor()
      // A Semana chega lida do servidor: o navegador não pede as leituras da criança.
      assert.deepEqual(
        pedidos.filter((p) => p.includes(`/children/${THEO}/`)),
        [],
        `${onde}: nada da criança lido no navegador`,
      )
      await foto('semana', onde)

      // Entregar o aparelho (o diálogo antes de qualquer pedido).
      onde = `entregar a ${largura}`
      await page.getByRole('button', { name: 'Abrir o Kids de Theo' }).click()
      const entregar = page.getByRole('dialog', { name: 'Entregar este aparelho para Theo?' })
      await entregar.waitFor()
      await entregar.getByText(/hoje ainda tem 36 min/).waitFor()
      const confirmar = entregar.getByRole('button', { name: 'Entregar e abrir o Kids' })
      await confirmar.waitFor()
      assert.equal(await confirmar.isDisabled(), true)
      assert.equal(
        await confirmar.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().left >= 0 &&
            el.getBoundingClientRect().right <= window.innerWidth,
        ),
        true,
      )
      assert.equal(
        pedidos.some((p) => p.includes('entregar-aparelho')),
        false,
      )
      await foto('entregar', onde)
      await page.keyboard.press('Escape')

      // O pedido do Mural.
      onde = `pedido a ${largura}`
      await abrir(`?pedido=${PEDIDO}`, onde)
      const pedido = page.getByRole('dialog', {
        name: 'Theo quer mostrar um jogo no Mural dos Criadores',
      })
      await pedido.waitFor()
      await pedido
        .getByText(/Theo Veloz/)
        .first()
        .waitFor()
      await pedido.getByRole('button', { name: 'Aprovar' }).waitFor()
      await pedido.getByRole('button', { name: 'Agora não' }).waitFor()
      // Fora por decisão: não há como jogar antes de publicar.
      assert.equal(await pedido.getByText('Jogar antes de decidir').count(), 0)
      await foto('pedido', onde)

      // Limites e aparelhos.
      onde = `limites a ${largura}`
      abas = await abrir('?aba=limites', onde)
      assert.equal(
        await abas.getByRole('link', { name: /Permissões/ }).getAttribute('aria-current'),
        'page',
      )
      for (const titulo of ['Tempo por dia', 'No Arquipélago'])
        await page.getByRole('heading', { name: titulo }).waitFor()
      await page.getByText('Notebook da sala').first().waitFor()
      await page.getByRole('switch').first().waitFor()
      assert.deepEqual(
        pedidos.filter((p) => p.includes('/controls') || p.includes('/api/study/grants')),
        [],
        `${onde}: as chaves e os aparelhos chegam lidos`,
      )
      await foto('limites', onde)

      // Autorizar um aparelho: o nome, o código e o prazo.
      onde = `aparelhos a ${largura}`
      await page.getByRole('button', { name: 'Autorizar aparelho' }).click()
      const autorizar = page.getByRole('dialog', { name: 'Autorizar um aparelho para Theo' })
      await autorizar.waitFor()
      await autorizar.getByLabel('Nome do aparelho').fill('Tablet da sala')
      await autorizar.getByRole('button', { name: 'Gerar código' }).click()
      await autorizar.getByRole('button', { name: 'Pronto, já digitei' }).waitFor()
      await autorizar
        .getByText(/R4K7P2|R 4 K 7 P 2/)
        .first()
        .waitFor()
      await foto('aparelhos', onde)
      await page.keyboard.press('Escape')

      // Autorizações.
      onde = `autorizacoes a ${largura}`
      abas = await abrir('?aba=autorizacoes', onde)
      assert.equal(
        await abas.getByRole('link', { name: /Permissões/ }).getAttribute('aria-current'),
        'page',
      )
      await page.getByRole('heading', { name: /mudou$/ }).waitFor()
      await page.getByRole('heading', { name: 'Tudo o que Theo pode fazer' }).waitFor()
      await page.getByText('Aguardando sua decisão').first().waitFor()
      await page.getByText('Rafael').first().waitFor()
      await conferirEspaco(page, /Mudou de ideia/, onde)
      await foto('autorizacoes', onde)
      const voz = page.getByRole('button', { name: 'Voz e Zappy', exact: true })
      await voz.click()
      const escolhas = page.getByRole('dialog', { name: 'Voz e Zappy de Theo' })
      await escolhas.waitFor()
      assert.equal(await escolhas.getByRole('checkbox').count(), 3)
      assert.equal(await escolhas.evaluate((el) => el.scrollWidth <= el.clientWidth), true)
      await escolhas.getByRole('button', { name: 'Fechar', exact: true }).click()
      await escolhas.waitFor({ state: 'hidden' })
      assert.equal(await voz.evaluate((el) => document.activeElement === el), true)

      // Criações.
      onde = `criações a ${largura}`
      abas = await abrir('?aba=criacoes', onde)
      assert.equal(
        await abas.getByRole('link', { name: 'Criações' }).getAttribute('aria-current'),
        'page',
      )
      for (const nome of [
        'Desenhos do Pinta',
        'Criações do Molda',
        'Trazer arquivo para a criança',
        'Tamanho da folha nova',
      ])
        await page.getByRole('heading', { name: nome }).waitFor()
      assert.equal(await page.locator('input[type=file]').count(), 2)
      assert.deepEqual(
        pedidos.filter((p) => p.includes(`/children/${THEO}/`)),
        [],
      )
      await foto('criacoes', onde)

      // Perfil.
      onde = `perfil a ${largura}`
      abas = await abrir('?aba=perfil', onde)
      assert.equal(
        await abas.getByRole('link', { name: 'Perfil' }).getAttribute('aria-current'),
        'page',
      )
      await page.getByRole('heading', { name: 'Dados de Theo' }).waitFor()
      await page.getByRole('heading', { name: /^Por que Theo está na faixa/ }).waitFor()
      await foto('perfil', onde)
      onde = `perfil com guarda a ${largura}`
      await abrir('?aba=perfil&guarda=1', onde)
      await page.waitForFunction(() =>
        [...document.querySelectorAll('input')].some((e) => e.value === 'Theo Lima'),
      )
      await page.getByRole('button', { name: 'Excluir o perfil', exact: true }).first().waitFor()
      const faixas = page.getByRole('list', { name: 'Faixas' })
      const partes = await faixas.locator('li > span:first-child').evaluateAll((nomes) =>
        nomes.map((el) => {
          const range = document.createRange()
          // O complemento " · agora" pode ocupar uma linha só dele.
          range.selectNodeContents(el.firstChild)
          return range.getClientRects().length
        }),
      )
      assert.deepEqual(partes, [1, 1, 1], `${onde}: nome de faixa quebrado`)
      const colunas = await faixas.evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length,
      )
      assert.equal(colunas, largura < 768 ? 1 : 3, onde)
      await conferirEspaco(page, /Quer só parar/, onde)
      await foto('perfil-guarda', onde)
    }

    // As pranchas abertas no mesmo navegador (com a folha da proposta), para olhar lado a lado.
    // Numa aba à parte: os scripts do canvas não rodam fora dele e não contam como erro da tela.
    const prancha = await page.context().newPage()
    for (const [nome, largura] of PRANCHAS) {
      await prancha.setViewportSize({ width: largura, height: largura < 768 ? 844 : 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-crianca: ok')
