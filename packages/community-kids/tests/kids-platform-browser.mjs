import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

const bands = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const starts = [
  'Vamos criar alguma coisa?',
  'Escolha uma experiência para começar',
  'Comece um projeto do seu jeito',
  'Construa sua primeira versão',
  'Escolha uma ideia para desenvolver',
  'O que você quer criar ou aprender?',
  'O que você quer desenvolver agora?',
]
const widths = [375, 768, 1280]
const records = []
let failPreference = false
const navigations = []
let sharedUnreadReads = 0
let holdLeague = false
let releaseLeague = () => {}
let leagueArrived = () => {}
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/kids-platform-browser.tsx',
    artifacts: 'kids-platform',
    sessionId: '33333333-3333-4333-8333-333333333333',
    async api(req, url, send) {
      if (url.pathname === '/api/members/gamification/league') {
        assert.equal(req.headers['x-sz-session'], '33333333-3333-4333-8333-333333333333')
        if (holdLeague)
          await new Promise((resolve) => {
            releaseLeague = resolve
            leagueArrived()
          })
        return send({ league: { tier: 'ouro', position: 4 } })
      }
      if (url.pathname === '/api/members/lessons/faisca-navigation/navigation') {
        assert.equal(req.method, 'POST')
        assert.equal(req.headers['x-sz-viewer'], '11111111-1111-4111-8111-111111111111')
        assert.equal(req.headers['x-sz-session'], '33333333-3333-4333-8333-333333333333')
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const command = JSON.parse(Buffer.concat(chunks).toString())
        if (command.opening) return send({ ok: true })
        assert.deepEqual(command, { sectionId: 'second' })
        navigations.push(command)
        // Uma falha de rede tem uma repetição automática. Faça as duas falharem
        // para testar a volta à parte anterior e, depois, o novo pedido pelo teclado.
        return navigations.length % 3 !== 0
          ? send({ error: { code: 'UNAVAILABLE' } }, 503)
          : send({ ok: true })
      }
      if (url.pathname === '/api/members/teacher-threads/unread-count') {
        if (
          new URL(req.headers.referer ?? '/', 'http://fixture').searchParams.get('prova') ===
          'recados'
        ) {
          sharedUnreadReads++
          return send({ count: 2 + sharedUnreadReads })
        }
        return send({ count: 0 })
      }
      if (url.pathname === '/api/members/preferences') {
        assert.equal(req.method, 'PUT')
        assert.equal(req.headers['x-sz-viewer'], '11111111-1111-4111-8111-111111111111')
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const command = JSON.parse(Buffer.concat(chunks).toString())
        assert.equal(command.platform.version, 1)
        assert.equal('band' in command, false)
        return failPreference ? send({ error: { code: 'UNAVAILABLE' } }, 503) : send({})
      }
      return send({ error: { code: 'UNSUPPORTED_VISUAL_FIXTURE_ROUTE' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const tentarFaisca = page
      .locator('main')
      .getByRole('status')
      .filter({ hasText: 'Uma parte não veio agora.' })
      .getByRole('button', { name: 'Tentar de novo', exact: true })
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 })
      for (const [index, band] of bands.entries()) {
        for (const state of ['start', 'resume', 'review', 'unavailable']) {
          const before = performance.now()
          await page.goto(`${origin}/?band=${band}&state=${state}`)
          await page.locator('main[data-ready]').waitFor()
          await assertFonts()
          const main = page.locator('main')
          if (band === 'faisca') {
            // A Faísca tem o Início próprio (proposta visual de 11/12/2026): herói, blocos de cor.
            await main.getByRole('heading', { name: 'Oi, Lia!', exact: true }).waitFor()
            if (state === 'start') {
              assert.equal(
                await main.getByRole('link', { name: 'Começar', exact: true }).getAttribute('href'),
                '/pinta',
              )
              await main.getByRole('link', { name: 'Quero desenhar', exact: true }).waitFor()
            }
            if (state === 'resume')
              assert.equal(
                await main
                  .getByRole('link', { name: 'Continuar', exact: true })
                  .getAttribute('href'),
                '/pinta?desenho=existente',
              )
            if (state === 'resume' && width === 375) {
              const prateleira = main.locator('ul.snap-x')
              assert.equal(await prateleira.locator('li').count(), 3)
              assert.equal(
                await prateleira.evaluate((lista) => lista.scrollWidth > lista.clientWidth),
                true,
              )
            }
            // Rever: o curso concluído não é a proposta principal; o herói oferece a próxima (a ferramenta).
            if (state === 'review')
              assert.equal(
                await main.getByRole('link', { name: 'Abrir', exact: true }).getAttribute('href'),
                '/pinta',
              )
            if (state === 'unavailable') {
              await tentarFaisca.waitFor()
            }
            for (const parte of ['Aprender', 'Criar', 'Meu espaço'])
              await main
                .getByRole('navigation', { name: 'Escolha o que fazer' })
                .getByRole('link', { name: new RegExp(parte) })
                .waitFor()
          } else if (band === 'explorador') {
            // O Explorador tem o Início próprio (proposta de 24/12/2026): o herói e "Seu dia" em cartões.
            await main.getByRole('heading', { name: 'Oi, Lia!', exact: true }).waitFor()
            if (state === 'start') {
              await main
                .getByRole('heading', { name: 'Por onde você quer começar?', exact: true })
                .waitFor()
              await main.getByRole('navigation', { name: 'Escolha como começar' }).waitFor()
              await main.getByRole('button', { name: 'Já montei', exact: true }).waitFor()
            }
            if (state === 'resume') {
              assert.equal(
                await main
                  .getByRole('link', { name: 'Continuar', exact: true })
                  .getAttribute('href'),
                '/pinta?desenho=existente',
              )
              await main.getByRole('heading', { name: 'Seu dia', exact: true }).waitFor()
              await main.getByText('Você está em 5º lugar.').waitFor()
            }
            if (state === 'unavailable') {
              await main
                .getByRole('status')
                .filter({ hasText: 'Uma parte não veio agora.' })
                .waitFor()
              await main.getByRole('button', { name: 'Tentar de novo' }).waitFor()
            }
          } else if (band === 'construtor') {
            // O Construtor usa o Início do Explorador um passo menor: o plano da aula, três propostas.
            await main.getByRole('heading', { name: 'Olá, Lia!', exact: true }).waitFor()
            if (state === 'start') {
              await main.getByText(`${starts[index]}.`, { exact: true }).waitFor()
              const escolhas = main.getByRole('navigation', { name: 'Escolha como começar' })
              assert.equal(await escolhas.getByRole('link').count(), 3)
              await main.getByRole('button', { name: 'Já fiz', exact: true }).waitFor()
            }
            if (state === 'resume') {
              assert.equal(
                await main
                  .getByRole('link', { name: 'Continuar', exact: true })
                  .getAttribute('href'),
                '/pinta?desenho=existente',
              )
              await main.getByRole('complementary', { name: 'Seu dia' }).waitFor()
              await main.getByText(/Os 2 últimos descem/).waitFor()
            }
            if (state === 'review')
              await main.getByRole('list', { name: 'Seu plano nesta aula' }).waitFor()
            if (state === 'unavailable') {
              await main.getByRole('status').filter({ hasText: 'não carregaram' }).waitFor()
              await main.getByRole('button', { name: 'Tentar de novo' }).waitFor()
            }
          } else if (band === 'arquiteto') {
            // O Arquiteto tem o Início próprio (proposta visual de 11/12/2026, pranchas P1 e P2).
            await main.getByRole('heading', { name: 'Olá, Bia!', exact: true }).waitFor()
            if (state === 'start') {
              await main.getByRole('heading', { name: starts[index], exact: true }).waitFor()
              await main.getByRole('button', { name: /Já montei jogos com blocos/ }).waitFor()
            } else {
              assert.equal(
                await main
                  .getByRole('link', { name: 'Continuar', exact: true })
                  .getAttribute('href'),
                '/cursos/meu-jogo/aulas/aula-4',
              )
              await main.getByRole('complementary', { name: 'Sua semana' }).waitFor()
            }
          } else if (state === 'start') {
            await main.getByRole('heading', { name: starts[index], exact: true }).waitFor()
            assert.equal(
              await main
                .getByRole('link', { name: 'Começar a criar', exact: true })
                .getAttribute('href'),
              '/pinta',
            )
            assert.equal(await main.getByText(/0%|crie seu avatar/i).count(), 0)
          }
          if (
            !['faisca', 'explorador', 'construtor', 'arquiteto'].includes(band) &&
            state === 'resume'
          ) {
            assert.equal(
              await main.getByRole('link', { name: 'Continuar', exact: true }).getAttribute('href'),
              '/pinta?desenho=existente',
            )
            await main.getByText('Relembrar por onde continuar').click()
            await main.getByText(/Reabra Meu desenho/).waitFor()
          }
          if (
            !['faisca', 'explorador', 'construtor', 'arquiteto'].includes(band) &&
            state === 'review'
          )
            await main
              .getByRole('heading', { name: 'O que você quer experimentar agora?' })
              .waitFor()
          if (
            !['faisca', 'explorador', 'construtor', 'arquiteto'].includes(band) &&
            state === 'unavailable'
          ) {
            await main
              .getByRole('status')
              .filter({ hasText: 'Não conseguimos consultar' })
              .waitFor()
            await main.getByRole('button', { name: 'Tentar de novo' }).waitFor()
          }
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          )
          assert.equal(overflow, false, `${band}/${state}/${width}: horizontal overflow`)
          const navigation = page
            .getByRole('navigation', { name: 'Navegação principal', exact: true })
            .filter({ visible: true })
          assert.equal(await navigation.count(), 1)
          if (band === 'faisca')
            assert.equal(await navigation.getByText('Comunidade', { exact: true }).count(), 0)
          if (band === 'explorador') await navigation.getByText('Mural', { exact: true }).waitFor()
          if (width === 375) {
            const targets = await navigation.locator('a,button').evaluateAll((nodes) =>
              nodes.map((n) => ({
                name: n.textContent,
                width: n.getBoundingClientRect().width,
                height: n.getBoundingClientRect().height,
              })),
            )
            assert(
              targets.every((t) => t.width >= 44 && t.height >= 44),
              JSON.stringify(targets),
            )
          }
          const file = `${band}-${state}-${width}.png`
          await page.screenshot({ path: join(artifacts, file), fullPage: true })
          records.push({
            band,
            state,
            width,
            msToUIAndFonts: Math.round(performance.now() - before),
            screenshot: file,
            verdict: 'PASS',
          })
          if (band === 'faisca' && state === 'unavailable' && width === 375) {
            // O refresh recarrega a página na prova. Meça a primeira abertura antes do clique.
            const url = page.url()
            await Promise.all([
              page.waitForEvent('framenavigated', (frame) => frame === page.mainFrame()),
              tentarFaisca.click(),
            ])
            await tentarFaisca.waitFor()
            assert.equal(page.url(), url)
          }
        }
        {
          // Marco C (C1): o Aprender numa coluna só, nas 7 faixas: as trilhas em lista, o desafio
          // por último (nenhum no Realizador) e "Para relembrar" no fim, exceto na Faísca. Sem liga, missões, mapa
          // ou o "Caminho/Lista" (ficam no Início e na página da trilha). Curso só aparece dentro de
          // trilha: nem "Para todas as idades" nem "Seus outros cursos", mesmo com `allAges`.
          await page.goto(`${origin}/aprender-mais?band=${band}`)
          const faisca = band === 'faisca'
          // No Explorador (24/12/2026), "Para relembrar" é uma linha que abre, depois do desafio.
          const explorador = band === 'explorador'
          const ultimo = faisca || explorador ? 'Quer um desafio?' : 'Para relembrar'
          await page.getByRole('heading', { name: ultimo, exact: true }).waitFor()
          for (const fora of ['Para todas as idades', 'Seus outros cursos'])
            assert.equal(
              await page.getByRole('heading', { name: fora, exact: true }).count(),
              0,
              `${band}: ${fora}`,
            )
          assert.equal(await page.getByText('Jogo da memória', { exact: true }).count(), 0)
          const titulos = await page.locator('main h2').allTextContents()
          assert.equal(titulos.at(-1), ultimo, `${band}: ${titulos.join(' | ')}`)
          if (explorador)
            await page.locator('main summary').filter({ hasText: 'Para relembrar' }).waitFor()
          if (faisca) {
            assert.equal(titulos.includes('Para relembrar'), false)
            assert.equal(titulos.includes('Mais trilhas'), true)
            const heroi = page.locator('section[aria-labelledby="faisca-sua-trilha"]')
            assert.equal(await heroi.locator('a[href^="/cursos/"]').count(), 1)
            assert.equal(await heroi.locator('a[href^="/trilhas/"]').count(), 1)
            for (const id of ['mat', 'arte'])
              assert.equal(await page.locator(`main a[href="/trilhas/${id}"]`).count(), 1)
            if (width === widths[0]) {
              const viewport = page.viewportSize()
              await page.setViewportSize({ ...viewport, width: 320 })
              await assertFonts()
              await page.evaluate(
                () =>
                  new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve)),
                  ),
              )
              const linhas = await page
                .locator('main a[href="/trilhas/mat"] .sz-display')
                .evaluate((titulo) =>
                  Math.round(titulo.offsetHeight / parseFloat(getComputedStyle(titulo).lineHeight)),
                )
              assert.equal(linhas, 1, 'Matemática deve caber sem partir a palavra em 320px')
              await page.setViewportSize(viewport)
            }
          }
          const desafio = faisca
            ? page.locator('main a[href^="/trilhas/desafio?trilha="]')
            : explorador
              ? page.locator('main a[href="/trilhas/desafio"]')
              : page.getByText(/^Desafio · faixa /)
          assert.equal(await desafio.count(), band === 'realizador' ? 0 : 1)
          assert.equal(await page.getByRole('button', { name: 'Lista', exact: true }).count(), 0)
          assert.equal(await page.getByText('Missões do dia').count(), 0)
          assert.equal(await page.locator('main a[href="/bibliotecas"]').count(), 0)
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
            false,
            `${band}/aprender-mais/${width}: horizontal overflow`,
          )
          await page.screenshot({
            path: join(artifacts, `${band}-aprender-mais-${width}.png`),
            fullPage: true,
          })
        }
        if (band === 'arquiteto') {
          // A trilha do Arquiteto começa na lista (prancha P4) e tem o mapa a um clique (P4b).
          await page.goto(`${origin}/trilha?band=arquiteto`)
          await page.getByRole('region', { name: 'Etapas do percurso' }).waitFor()
          assert.equal(await page.locator('main ol > li').count(), 9)
          await page.getByRole('button', { name: 'Caminho', exact: true }).click()
          assert.equal(
            await page.getByRole('region', { name: 'Mapa da trilha' }).locator('li').count(),
            9,
          )
          await page.screenshot({
            path: join(artifacts, `${band}-trilha-${width}.png`),
            fullPage: true,
          })
          continue
        }
        await page.goto(`${origin}/trilhas?band=${band}`)
        if (
          band === 'faisca' ||
          band === 'explorador' ||
          band === 'construtor' ||
          band === 'inventor'
        ) {
          // A trilha da Faísca, a do Explorador e a do Construtor são o caminho em curva, com todas
          // as etapas abertas e sem cadeado (nas duas últimas, compacto e com o nome ao lado).
          if (band === 'construtor')
            await page.getByRole('list', { name: 'Como aprender nesta trilha' }).waitFor()
          const etapas = page.getByRole('list', { name: 'Etapas da trilha' })
          assert.equal(await etapas.getByRole('listitem').count(), 7)
          assert.equal(await etapas.getByRole('link').count(), 7)
          // A última etapa continua acessível sem concluir a primeira.
          const anel = etapas.locator('[data-anel-atual]')
          const medidas = await anel.evaluate((el) => {
            const estilo = getComputedStyle(el)
            const selo = el.parentElement.getBoundingClientRect()
            const borda = el.getBoundingClientRect()
            return [
              estilo.borderTopWidth,
              estilo.borderStyle,
              estilo.backgroundColor,
              Math.round(selo.left - borda.left),
              Math.round(selo.top - borda.top),
              Math.round(borda.right - selo.right),
              Math.round(borda.bottom - selo.bottom),
            ]
          })
          const folga = band === 'faisca' ? 15 : 12
          assert.deepEqual(medidas, [
            '4px',
            'solid',
            'rgba(0, 0, 0, 0)',
            folga,
            folga,
            folga,
            folga + 8,
          ])
          const etapa = etapas.getByRole('link').last()
          const destino = await etapa.getAttribute('href')
          await etapa.focus()
          await page.keyboard.press('Enter')
          const modal = page.getByRole('dialog')
          const entrar = modal.getByRole('link', { name: 'Entrar no curso' })
          await entrar.waitFor()
          assert.equal(await entrar.getAttribute('href'), destino)
          assert.equal(await entrar.getAttribute('target'), null)
          await page.keyboard.press('Escape')
          await modal.waitFor({ state: 'hidden' })
          assert.equal(await etapa.evaluate((node) => node === document.activeElement), true)
          await page.getByRole('button', { name: 'Lista', exact: true }).click()
          assert.equal(await etapas.getByRole('listitem').count(), 7)
          await page.getByRole('button', { name: 'Caminho', exact: true }).click()
          await page.screenshot({
            path: join(artifacts, `${band}-trilha-${width}.png`),
            fullPage: true,
          })
          continue
        }
        await page.getByRole('region', { name: 'Etapas da trilha' }).waitFor()
        await page.getByRole('button', { name: 'Lista', exact: true }).click()
        assert.equal(await page.locator('main ol > li').count(), 7)
        // Every published stage remains available, including the last, without invented locks.
        assert.equal(await page.locator('main ol > li').last().getByRole('link').count(), 1)
        await page.getByRole('button', { name: 'Caminho', exact: true }).click()
        const more = page.getByRole('button', { name: /Ver mais etapas/ })
        while (await more.count()) await more.click()
        assert.equal(await page.locator('main ol > li').count(), 7)
        await page.screenshot({
          path: join(artifacts, `${band}-trilha-${width}.png`),
          fullPage: true,
        })
      }
    }
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`${origin}/?band=realizador&game=1`)
    await page
      .getByRole('navigation', { name: 'Navegação principal' })
      .filter({ visible: true })
      .getByRole('link', { name: 'Arquipélago' })
      .waitFor()
    await page.goto(`${origin}/?band=construtor`)
    await page.getByRole('button', { name: 'Criar', exact: true }).click()
    await page.getByRole('dialog', { name: 'Criar', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await page.getByRole('dialog').count(), 0)
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement === document.body), false)
    await page
      .getByRole('navigation', { name: 'Navegação principal' })
      .filter({ visible: true })
      .getByRole('link', { name: 'Aprender', exact: true })
      .click()
    await page.waitForURL((url) => url.pathname === '/trilhas')
    await page.goBack()
    await page.locator('main[data-ready]').waitFor()
    await page.goto(`${origin}/perfil?band=faisca`)
    await page.locator('#platform-preferences').waitFor()
    await assertFonts()
    const anterior = page.viewportSize()
    for (const width of [320, 360, 768, 1024]) {
      await page.setViewportSize({ ...anterior, width })
      const linhas = await page.locator('.kids-preferencias .sz-op-linha').evaluateAll((itens) =>
        itens.map((item) => {
          const caixa = item.getBoundingClientRect()
          const trilho = item.querySelector('.sz-int__trilho').getBoundingClientRect()
          return (
            caixa.right <= innerWidth &&
            item.scrollWidth <= item.clientWidth + 1 &&
            trilho.width > 0 &&
            trilho.left >= caixa.left &&
            trilho.right <= caixa.right
          )
        }),
      )
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        true,
        `Faísca: perfil e topo com sequência em ${width}px`,
      )
      assert.deepEqual(linhas, [true, true], `Faísca: interruptores do perfil em ${width}px`)
    }
    await page.setViewportSize(anterior)
    await page.goto(`${origin}/perfil?band=realizador`)
    // O interruptor é a linha inteira (o campo fica escondido para os olhos).
    await page
      .locator('label', { has: page.getByRole('switch', { name: 'Botões maiores' }) })
      .click()
    await page.getByRole('status').filter({ hasText: 'Preferência guardada.' }).waitFor()
    assert.equal(await page.getByRole('switch', { name: 'Botões maiores' }).isChecked(), true)
    assert.equal(await page.locator('html').getAttribute('data-sz-large-controls'), 'true')
    failPreference = true
    // O interruptor é a linha inteira (o campo fica escondido para os olhos).
    await page
      .locator('label', { has: page.getByRole('switch', { name: 'Menos movimento' }) })
      .click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Sua preferência anterior foi mantida' })
      .waitFor()
    assert.equal(await page.getByRole('switch', { name: 'Menos movimento' }).isChecked(), false)
    failPreference = false
    // O interruptor é a linha inteira (o campo fica escondido para os olhos).
    await page
      .locator('label', { has: page.getByRole('switch', { name: 'Menos movimento' }) })
      .click()
    await page.getByRole('status').filter({ hasText: 'Preferência guardada.' }).waitFor()
    assert.equal(await page.locator('html').getAttribute('data-sz-reduced-motion'), 'true')
    await page.screenshot({ path: join(artifacts, 'realizador-apoios-mobile.png'), fullPage: true })
    await page.goto(`${origin}/?band=faisca`)
    await page.locator('main[data-ready]').waitFor()
    await assertFonts()
    await page.waitForFunction(() => document.documentElement.dataset.szLargeControls === 'false')
    assert.equal(await page.locator('html').getAttribute('data-sz-large-controls'), 'false')
    // Chromium speech availability depends on host voices; verify actual control when offered.
    const ouvir = page.getByRole('button', { name: 'Ouvir', exact: true }).first()
    const speechOffered = (await ouvir.count()) > 0
    if (speechOffered) {
      await ouvir.click()
      await page.screenshot({ path: join(artifacts, 'faisca-ouvir.png'), fullPage: true })
    }
    await page.setViewportSize({ width: 320, height: 1000 })
    await page.goto(`${origin}/?band=faisca&state=start&prova=recados`)
    await page.getByRole('link', { name: '3 recados novos da equipe', exact: true }).waitFor()
    assert.equal(await page.locator('a[href="/recados"]').filter({ hasText: '3 novos' }).count(), 1)
    assert.equal(sharedUnreadReads, 1)
    const refreshedUnread = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/members/teacher-threads/unread-count',
    )
    await page.evaluate(() => window.dispatchEvent(new Event('sz:teacher-unread')))
    await refreshedUnread
    await page.getByRole('link', { name: '4 recados novos da equipe', exact: true }).waitFor()
    assert.equal(await page.locator('a[href="/recados"]').filter({ hasText: '4 novos' }).count(), 1)
    assert.equal(sharedUnreadReads, 2)
    await page.getByRole('button', { name: 'Apoios', exact: true }).click()
    const supports = page.getByRole('dialog', { name: 'Apoios', exact: true })
    await supports.waitFor()
    const supportsWidth = await supports.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }))
    assert.ok(
      supportsWidth.scroll <= supportsWidth.client,
      `Apoios320: ${JSON.stringify(supportsWidth)}`,
    )
    await page.screenshot({ path: join(artifacts, 'faisca-apoios-320.png'), fullPage: true })
    await page.keyboard.press('Escape')
    await supports.waitFor({ state: 'hidden' })
    await page.goto(`${origin}/aula-arquiteto-concluida?band=arquiteto`)
    const arqCelebrate = page.getByRole('button', {
      name: 'Comemorar conclusão Arquiteto',
      exact: true,
    })
    await arqCelebrate.click()
    await page.getByText('na liga', { exact: true }).waitFor()
    const arqDialog = page.getByRole('dialog', { name: 'Aula concluída', exact: true })
    for (let tab = 0; tab < 4; tab++) {
      await page.keyboard.press('Tab')
      assert.equal(
        await arqDialog.evaluate((element) => element.contains(document.activeElement)),
        true,
      )
    }
    await page.keyboard.press('Escape')
    await arqDialog.waitFor({ state: 'hidden' })
    assert.equal(await arqCelebrate.evaluate((element) => element === document.activeElement), true)
    holdLeague = true
    const reachedLeague = new Promise((resolve) => {
      leagueArrived = resolve
    })
    const leagueRequest = page.waitForRequest(
      (request) => new URL(request.url()).pathname === '/api/members/gamification/league',
    )
    await arqCelebrate.click()
    await leagueRequest
    await reachedLeague
    const leagueCancelled = page.waitForEvent('requestfailed', {
      predicate: (request) =>
        new URL(request.url()).pathname === '/api/members/gamification/league',
    })
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    await leagueCancelled
    releaseLeague()
    holdLeague = false
    assert.equal(await page.getByText('na liga', { exact: true }).count(), 0)
    await page.screenshot({
      path: join(artifacts, 'arquiteto-celebracao-sessao-320.png'),
      fullPage: true,
    })
    for (const band of ['faisca', 'explorador', 'construtor']) {
      const beforeNavigation = navigations.length
      await page.goto(`${origin}/aula-player?band=${band}`)
      // O título imersivo é sr-only; a ação visível e o HTTP abaixo provam a interação.
      await page
        .getByRole('heading', { name: 'Preparar', exact: true })
        .waitFor({ state: 'attached' })
      await page.getByRole('button', { name: 'Mostrar resultado', exact: true }).click()
      const feedback = page.getByTestId('resposta-faixa')
      const next = feedback.getByRole('button', { name: 'Próxima parte', exact: true })
      await next.click()
      await page.getByRole('alert').waitFor()
      await page
        .getByRole('heading', { name: 'Preparar', exact: true })
        .waitFor({ state: 'attached' })
      assert.equal(navigations.length, beforeNavigation + 2)
      // O resultado anterior é desmontado na troca otimista. Use a ação da
      // própria mensagem e espere o registro no servidor, não só a troca local.
      const retry = page.getByRole('alert').getByRole('button', { name: 'Tentar novamente' })
      const registered = page.waitForResponse(
        (r) => r.url().endsWith('/faisca-navigation/navigation') && r.ok(),
      )
      await retry.focus()
      await page.keyboard.press('Enter')
      await registered
      await page
        .getByRole('heading', { name: 'Melhorar', exact: true })
        .waitFor({ state: 'attached' })
      await feedback.waitFor({ state: 'hidden' })
      assert.equal(navigations.length, beforeNavigation + 3)
      await page.getByRole('button', { name: 'Mostrar resultado', exact: true }).click()
      const complete = feedback.getByRole('button', { name: 'Concluir aula', exact: true })
      assert.equal(await complete.isDisabled(), true)
      await page.getByRole('checkbox', { name: 'Permitir concluir na prova' }).check()
      await complete.click()
      await feedback.waitFor({ state: 'hidden' })
      await page.getByText('Aula concluída pela ação real', { exact: true }).waitFor()
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({
        path: join(artifacts, `${band}-aula-navegacao-320.png`),
        fullPage: true,
      })
    }
    await page.goto(`${origin}/aula-fim?band=faisca`)
    const celebrate = page.getByRole('button', { name: 'Comemorar conclusão', exact: true })
    await celebrate.click()
    const celebration = page.getByRole('dialog', { name: 'Você conseguiu!', exact: true })
    await celebration.waitFor()
    await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'dialog')
    await assertFonts()
    await celebration
      .locator('img')
      .first()
      .evaluate((image) => image.decode())
    const mascotBounds = await celebration.locator('img').first().boundingBox()
    assert.ok(mascotBounds && mascotBounds.y >= 0, 'Topo da celebração deve ser alcançável')
    await page.screenshot({
      path: join(artifacts, 'faisca-aula-concluida-topo-320.png'),
      fullPage: true,
    })
    for (let index = 0; index < 6; index++) {
      await page.keyboard.press('Tab')
      assert.equal(
        await celebration.evaluate((element) => element.contains(document.activeElement)),
        true,
      )
    }
    const continueCelebration = celebration.getByRole('link', { name: 'Continuar', exact: true })
    await continueCelebration.scrollIntoViewIfNeeded()
    const continueBounds = await continueCelebration.boundingBox()
    assert.ok(
      continueBounds && continueBounds.y >= 0 && continueBounds.y + continueBounds.height <= 1000,
    )
    await page.screenshot({
      path: join(artifacts, 'faisca-aula-concluida-320.png'),
      fullPage: true,
    })
    await page.keyboard.press('Escape')
    await celebration.waitFor({ state: 'hidden' })
    assert.equal(await celebrate.evaluate((element) => element === document.activeElement), true)
    writeFileSync(
      join(artifacts, 'matrix.json'),
      JSON.stringify(
        {
          boundary:
            'real components/CSS/fonts; controlled transport; not authenticated deployed E2E',
          speechOffered,
          bandNavigation: {
            bands: ['faisca', 'explorador', 'construtor'],
            requests: navigations.length,
            failurePreservedSection: true,
            keyboardRecovery: true,
            completionGuard: true,
          },
          faiscaCompletion: {
            focusContained: true,
            escapeRestoresFocus: true,
            scrollAccessible: true,
          },
          sharedUnread: { requests: sharedUnreadReads, presentations: 2, explicitRefreshes: 1 },
          records,
        },
        null,
        2,
      ),
    )
    console.log(
      `Kids platform: ${records.length} home combinations + 21 track combinations, keyboard, navigation and preference recovery passed`,
    )
  },
)
